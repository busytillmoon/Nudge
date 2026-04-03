import { tool } from "ai";
import { z } from "zod";
import { normalizeXHandle } from "@/lib/x-handle";
import {
  buildConversationSummaries,
  loadXdmIntelligenceSnapshot,
  withinLookback,
  type XdmConversation,
} from "./xdm-intelligence";

function formatClassificationLabel(
  value: XdmConversation["latestReplyClassification"]
): string {
  switch (value) {
    case "interested":
      return "Interested";
    case "needs_info":
      return "Asked for more info";
    case "not_interested":
      return "Not interested";
    default:
      return "Neutral";
  }
}

function pickRecentReplies(
  conversations: XdmConversation[],
  lookbackDays: number,
  maxItems: number
) {
  return conversations
    .filter((conversation) => withinLookback(conversation.lastInboundAt, lookbackDays))
    .slice(0, maxItems);
}

function buildReplyBreakdown(conversations: XdmConversation[]) {
  const totals = {
    interested: 0,
    needs_info: 0,
    not_interested: 0,
    neutral: 0,
  };

  for (const conversation of conversations) {
    totals[conversation.latestReplyClassification] += 1;
  }

  return totals;
}

function formatConversationLabel(conversation: XdmConversation) {
  return conversation.handle
    ? `@${conversation.handle}`
    : conversation.name || conversation.otherPartyId || conversation.conversationId;
}

export function createAnalyzeDmHistoryTool(authHeader: string | null) {
  return tool({
    description:
      "Inspect synced DM jobs, DM history, and DM conversation replies. " +
      "Use this when the user asks about scheduled DMs, pending jobs, reply summaries, who responded, what a specific account said, or which conversations need follow-up. " +
      "This tool is read-only and works from currently synced XDM data.",
    inputSchema: z.object({
      mode: z
        .enum(["overview", "recent_replies", "thread"])
        .default("overview")
        .describe(
          "Use overview for scheduled/pending status, recent_replies for reply summaries and triage, and thread for one specific recipient conversation."
        ),
      lookbackDays: z
        .number()
        .int()
        .positive()
        .max(90)
        .default(7)
        .describe("How far back to inspect synced DM activity."),
      recipientHandle: z
        .string()
        .nullish()
        .describe("Required for thread mode. The X handle whose DM thread should be inspected."),
      jobId: z
        .string()
        .nullish()
        .describe(
          "Optional job id to narrow reply analysis to recipients that were part of a specific DM job."
        ),
      maxItems: z
        .number()
        .int()
        .positive()
        .max(25)
        .default(8)
        .describe("Maximum number of rows or replies to return."),
    }),
    execute: async ({ mode, lookbackDays, recipientHandle, jobId, maxItems }) => {
      if (!authHeader) {
        return {
          success: false,
          error: "Not authenticated.",
        };
      }

      const snapshotRes = await loadXdmIntelligenceSnapshot({ authHeader });
      if (!snapshotRes.ok) {
        return {
          success: false,
          error: `Couldn't load synced DM activity: ${snapshotRes.error}`,
        };
      }

      const { snapshot } = snapshotRes;
      const hasAnySyncedDmData =
        snapshot.history.length > 0 ||
        snapshot.jobs.length > 0 ||
        snapshot.events.length > 0;

      if (!snapshot.hasDmAccess && !hasAnySyncedDmData) {
        return {
          success: true,
          summary:
            "No connected X account with DM access is currently available, so there isn't any synced DM history to inspect yet.",
          overview:
            "Connect or reconnect an X account with DM access to load scheduled jobs, reply history, and DM threads.",
          cta: {
            label: "Connect X for DMs",
            href: "/studio/integrations/xdm",
            description:
              "Open XDM integrations to connect or reconnect an X account with DM access.",
          },
          metrics: {
            pendingJobs: 0,
            inProgressJobs: 0,
            pendingMessages: 0,
            sentMessages: 0,
            recentReplies: 0,
            awaitingYourReply: 0,
          },
          activeJobs: [],
          recentReplies: [],
        };
      }

      const conversations = buildConversationSummaries(snapshot);
      const normalizedRecipientHandle = recipientHandle
        ? normalizeXHandle(recipientHandle)
        : null;

      const recentHistory = snapshot.history.filter((entry) =>
        withinLookback(entry.sentAt ?? entry.scheduledTime ?? entry.createdAt, lookbackDays)
      );
      const recentJobs = snapshot.jobs.filter((job) =>
        withinLookback(job.scheduledAt ?? job.createdAt, lookbackDays)
      );

      if (mode === "thread") {
        if (!normalizedRecipientHandle) {
          return {
            success: false,
            error: "recipientHandle is required for thread mode.",
          };
        }

        const thread = conversations.find(
          (conversation) => conversation.handle === normalizedRecipientHandle
        );

        if (!thread) {
          return {
            success: false,
            error: `No synced DM thread was found for @${normalizedRecipientHandle}.`,
          };
        }

        const messages = thread.messages.slice(-maxItems).map((message) => ({
          direction: message.direction,
          createdAt: message.createdAt,
          text: message.text,
        }));

        return {
          success: true,
          summary: `Loaded the synced DM thread for @${normalizedRecipientHandle}.`,
          overview:
            thread.awaitingReplyFrom === "me"
              ? `@${normalizedRecipientHandle} replied most recently, so this thread is waiting on you.`
              : thread.awaitingReplyFrom === "them"
                ? `Your last synced DM was the latest message in this thread, so you're waiting on @${normalizedRecipientHandle}.`
                : `Loaded the latest synced conversation with @${normalizedRecipientHandle}.`,
          thread: {
            recipient: `@${normalizedRecipientHandle}`,
            classification: formatClassificationLabel(
              thread.latestReplyClassification
            ),
            awaitingReplyFrom: thread.awaitingReplyFrom,
            lastInboundAt: thread.lastInboundAt,
            lastOutboundAt: thread.lastOutboundAt,
            lastReplyPreview: thread.latestReplyPreview,
          },
          recentMessages: messages,
        };
      }

      let candidateConversations = conversations;
      if (jobId?.trim()) {
        const jobHandles = new Set(
          snapshot.history
            .filter((entry) => entry.jobId === jobId.trim())
            .map((entry) => entry.recipientHandle)
            .filter((handle): handle is string => Boolean(handle))
        );
        candidateConversations = conversations.filter(
          (conversation) => conversation.handle && jobHandles.has(conversation.handle)
        );
      }

      const recentReplies = pickRecentReplies(candidateConversations, lookbackDays, maxItems);

      if (mode === "recent_replies") {
        const replyBreakdown = buildReplyBreakdown(recentReplies);
        return {
          success: true,
          summary:
            recentReplies.length > 0
              ? `Found ${recentReplies.length} synced DM conversations with replies in the last ${lookbackDays} days.`
              : `No synced DM replies were found in the last ${lookbackDays} days.`,
          overview:
            recentReplies.length > 0
              ? `${replyBreakdown.interested} interested, ${replyBreakdown.needs_info} asking for more info, and ${replyBreakdown.not_interested} not interested.`
              : "No recent replies to summarize.",
          replyBreakdown,
          recentReplies: recentReplies.map((conversation) => ({
            recipient: formatConversationLabel(conversation),
            lastReplyAt: conversation.lastInboundAt,
            classification: formatClassificationLabel(
              conversation.latestReplyClassification
            ),
            preview: conversation.latestReplyPreview,
            awaitingReplyFrom: conversation.awaitingReplyFrom,
          })),
        };
      }

      const pendingJobs = snapshot.jobs.filter((job) => job.status === "pending").length;
      const inProgressJobs = snapshot.jobs.filter(
        (job) => job.status === "in_progress"
      ).length;
      const pendingMessages = snapshot.history.filter(
        (entry) => entry.status === "pending"
      ).length;
      const sentMessages = recentHistory.filter((entry) => entry.status === "sent").length;
      const awaitingYouCount = conversations.filter(
        (conversation) => conversation.awaitingReplyFrom === "me"
      ).length;

      return {
        success: true,
        summary: `Loaded synced DM job, history, and reply activity for the last ${lookbackDays} days.`,
        overview: `${pendingJobs} pending jobs, ${inProgressJobs} jobs in progress, ${pendingMessages} pending messages, ${sentMessages} sent messages, and ${recentReplies.length} conversations with recent replies.`,
        metrics: {
          pendingJobs,
          inProgressJobs,
          pendingMessages,
          sentMessages,
          recentReplies: recentReplies.length,
          awaitingYourReply: awaitingYouCount,
        },
        activeJobs: recentJobs.slice(0, maxItems).map((job) => ({
          jobId: job.jobId,
          status: job.status,
          scheduledAt: job.scheduledAt,
          totalRecipients: job.totalRecipients,
          sentCount: job.sentCount,
          failedCount: job.failedCount,
        })),
        recentReplies: recentReplies.map((conversation) => ({
          recipient: formatConversationLabel(conversation),
          lastReplyAt: conversation.lastInboundAt,
          classification: formatClassificationLabel(
            conversation.latestReplyClassification
          ),
          preview: conversation.latestReplyPreview,
        })),
      };
    },
  });
}
