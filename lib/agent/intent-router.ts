import { gateway } from "@ai-sdk/gateway";
import { generateObject, type ModelMessage, type UIMessage } from "ai";
import { z } from "zod";

const AGENT_INTENT_MODEL =
  process.env.AGENT_INTENT_MODEL?.trim() ||
  process.env.AGENT_MODEL?.trim() ||
  process.env.AI_MODEL?.trim() ||
  "openai/gpt-oss-20b";

export const agentIntentSchema = z.object({
  workflow: z.enum([
    "dm_draft",
    "directory_search",
    "content_generation",
    "audience_management",
    "analysis",
    "watchlist_lookup",
    "project_research",
    "general",
  ]),
  suggestedTool: z.enum([
    "prepareSmartFollowerDmDrafts",
    "searchDirectory",
    "searchCommonFollowers",
    "searchAudience",
    "searchWatchlist",
    "generateContent",
    "createAudience",
    "analyzeMyAccount",
    "analyzeMyPosts",
    "analyzeTweets",
    "analyzeMindshare",
    "analyzeCompetitors",
    "analyzeCampaignPerformance",
    "analyzeFollowerQuality",
    "getMatchingInfluencers",
    "getProjectOverview",
    "getProjectTeam",
    "getProjectTechnology",
    "getProjectCompetitive",
    "getProjectMarket",
    "getProjectPartnerships",
    "getProjectToken",
    "getProjectSwot",
    "getProjectInvestors",
    "getProjectFunding",
    "getProjectListings",
    "getProjectContentVoice",
    "getProjectCredibility",
    "getProjectTokenLaunch",
    "analyzeDmHistory",
    "none",
  ]),
  shouldForceTool: z.boolean(),
  continueExistingWorkflow: z.boolean(),
  needsClarification: z.boolean(),
  confidence: z.enum(["low", "medium", "high"]),
  reason: z.string().min(1),
});

export type ResolvedAgentIntent = z.infer<typeof agentIntentSchema>;

type IntentRouterMessage = ModelMessage | UIMessage;

function getTextFromMessage(message: IntentRouterMessage): string {
  if ("parts" in message && Array.isArray(message.parts)) {
    return message.parts
      .map((part) =>
        part.type === "text" && typeof part.text === "string" ? part.text : ""
      )
      .join(" ")
      .trim();
  }

  return getTextFromMessageContent(message.content);
}

function getTextFromMessageContent(content: ModelMessage["content"]): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";

  return content
    .map((part) => {
      if (typeof part === "string") return part;
      if (part && typeof part === "object" && "type" in part) {
        if (part.type === "text" && "text" in part) {
          return typeof part.text === "string" ? part.text : "";
        }
      }
      return "";
    })
    .join(" ")
    .trim();
}

function summarizeConversation(messages: IntentRouterMessage[], maxMessages = 6) {
  return messages
    .slice(-maxMessages)
    .map((message) => {
      const text = getTextFromMessage(message);
      return `${message.role.toUpperCase()}: ${text || "[no text]"}`;
    })
    .join("\n");
}

function getLastUserText(messages: IntentRouterMessage[]) {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index]?.role === "user") {
      return getTextFromMessage(messages[index]);
    }
  }

  return "";
}

function fallbackResolveAgentIntent(
  messages?: IntentRouterMessage[],
  prompt?: string
): ResolvedAgentIntent {
  const latestText = (messages ? getLastUserText(messages) : prompt ?? "")
    .trim()
    .toLowerCase();

  const mentionsDmIntent =
    (
      /\b(send|sending|draft|prepare|reach out|outreach)\b/.test(latestText) ||
      /\bdm them\b/.test(latestText) ||
      /\bmessage them\b/.test(latestText)
    ) &&
    /\b(dm|dms|direct message|direct messages|message|messages)\b/.test(
      latestText
    );
  const mentionsAudienceSelection =
    /\b(vcs?|investors?|kols?|traders?|founders?|creators?|accounts|people|users|followers?|audience|watchlist|list)\b/.test(
      latestText
    ) || /(^|\s)@[a-z0-9_]{1,15}\b/i.test(latestText);
  const mentionsDmAnalysisIntent =
    /\b(scheduled|pending|failed|history|repl(?:y|ies)|respond(?:ed|ing|s)?|thread|conversation|chat|follow[\s-]?up|summar(?:y|ize)|status)\b/.test(
      latestText
    ) &&
    /\b(dm|dms|message|messages|conversation|chat|thread|reply|replies)\b/.test(
      latestText
    );
  const mentionsTopTweetAnalysisIntent =
    (
      /\b(top tweets?|best tweets?|top posts?|best posts?|recent tweets?|recent posts?)\b/.test(
        latestText
      ) ||
      /\bwhat does\b.+\btalk about\b/.test(latestText) ||
      /\bwrite like\b/.test(latestText) ||
      /\bmatch\b.+\btone\b/.test(latestText)
    ) &&
    (
      /(^|\s)@[a-z0-9_]{1,15}\b/i.test(latestText) ||
      /\b(account|handle|profile|tweets?|posts?)\b/.test(latestText) ||
      /\b(reply|dm|outreach|style|voice|tone|context)\b/.test(latestText)
    );

  if (mentionsTopTweetAnalysisIntent) {
    return {
      workflow: "analysis",
      suggestedTool: "analyzeTweets",
      shouldForceTool: true,
      continueExistingWorkflow: Boolean(messages && messages.length > 1),
      needsClarification: false,
      confidence: "medium",
      reason:
        "Fallback routing matched a request for tweet context, style analysis, reply context, or DM personalization research.",
    };
  }

  if (mentionsDmIntent && mentionsAudienceSelection) {
    return {
      workflow: "dm_draft",
      suggestedTool: "prepareSmartFollowerDmDrafts",
      shouldForceTool: true,
      continueExistingWorkflow: Boolean(messages && messages.length > 1),
      needsClarification: !/\b\d+\b/.test(latestText),
      confidence: "high",
      reason:
        "Fallback routing matched an outreach request that combines audience targeting with DM intent.",
    };
  }

  if (mentionsDmAnalysisIntent) {
    return {
      workflow: "analysis",
      suggestedTool: "analyzeDmHistory",
      shouldForceTool: true,
      continueExistingWorkflow: Boolean(messages && messages.length > 1),
      needsClarification: false,
      confidence: "high",
      reason:
        "Fallback routing matched a DM analysis request about scheduled messages, replies, or synced conversations.",
    };
  }

  return {
    workflow: "general",
    suggestedTool: "none",
    shouldForceTool: false,
    continueExistingWorkflow: false,
    needsClarification: false,
    confidence: "low",
    reason: "Fallback routing did not find a single specific tool to force.",
  };
}

export async function resolveAgentIntent({
  messages,
  prompt,
}: {
  messages?: IntentRouterMessage[];
  prompt?: string;
}): Promise<ResolvedAgentIntent> {
  const latestUserText = (messages ? getLastUserText(messages) : prompt ?? "").trim();
  const conversationText =
    messages && messages.length > 0
      ? summarizeConversation(messages)
      : `USER: ${prompt?.trim() || "[no text]"}`;

  if (!latestUserText) {
    return fallbackResolveAgentIntent(messages, prompt);
  }

  const promptText = [
    "You route Dopamyn agent requests to the single best tool workflow.",
    "Return a structured object only.",
    "Prioritize workflow continuity across clarification turns.",
    "If the assistant previously asked clarifying questions for a workflow and the user is now answering them, keep the same workflow.",
    "CRITICAL DM RULES:",
    "- If the user wants to find accounts and draft, prepare, or send DMs to that audience, choose workflow dm_draft and suggestedTool prepareSmartFollowerDmDrafts.",
    "- If the user asks about scheduled DMs, pending jobs, replies, DM history, or a specific DM thread, choose workflow analysis and suggestedTool analyzeDmHistory.",
    "- If the user asks to analyze an account's tweets, latest tweets, understand what they talk about, get reply angles, get DM context, or write in their style, choose workflow analysis and suggestedTool analyzeTweets.",
    "- If the user asks for a standalone DM template without recipient discovery or outreach batching, choose generateContent.",
    "- Choose searchDirectory only for pure discovery or research without DM drafting/sending intent.",
    "- Phrases like 'dm them', 'draft first DM wave', 'prepare DMs', 'send DMs', or 'reach out to these accounts' belong to dm_draft.",
    "- If the user is refining outreach criteria after an earlier DM-draft request, stay on dm_draft.",
    "PROJECT RESEARCH RULES:",
    "- Choose workflow project_research and the most specific suggestedTool whenever project intelligence data would help — this includes: direct questions about a project, generating content about a project, comparing two projects, due diligence, investment research, or any task where knowing a project's team/token/funding/tech/market would improve the answer.",
    "- You do NOT need an explicit @handle mention — if a project name or token symbol is clear from context, use project_research.",
    "- Map intent to tool: overview/what-is→getProjectOverview, team/founders→getProjectTeam, tech/product→getProjectTechnology, competitive/news→getProjectCompetitive, market/TVL→getProjectMarket, partners/ecosystem→getProjectPartnerships, token/tokenomics→getProjectToken, SWOT/risks→getProjectSwot, investors/backers→getProjectInvestors, funding/raised→getProjectFunding, listings/exchanges→getProjectListings, content/voice/style→getProjectContentVoice, credibility/trust→getProjectCredibility, launch/TGE/airdrop→getProjectTokenLaunch.",
    "- Strip @ from handles before routing.",
    "Set shouldForceTool to true only when one tool is clearly the right next action.",
    "",
    `Conversation:\n${conversationText}`,
    "",
    `Latest user message: ${latestUserText}`,
  ].join("\n");

  try {
    const { object } = await generateObject({
      model: gateway(AGENT_INTENT_MODEL),
      schema: agentIntentSchema,
      temperature: 0,
      prompt: promptText,
    });

    return object;
  } catch (error) {
    console.error("Agent intent resolution error:", error);
    return fallbackResolveAgentIntent(messages, prompt);
  }
}
