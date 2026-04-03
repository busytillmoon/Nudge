import { tool } from "ai";
import { z } from "zod";
import { fetchBackend } from "./_utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface GenerateResponsePayload {
  result?: {
    text?: string;
    model?: string;
  };
  text?: string;
}

// ---------------------------------------------------------------------------
// System prompt fragments for different content types
// ---------------------------------------------------------------------------

const CONTENT_SYSTEM_PROMPTS: Record<string, string> = {
  tweet: [
    "You are a top-tier crypto Twitter ghostwriter.",
    "Write a single tweet (max 280 chars). Be punchy, opinionated, and authentic.",
    "No hashtags unless specifically asked. No emojis unless the user's style uses them.",
    "Match the user's voice if context is provided.",
  ].join(" "),

  thread: [
    "You are a top-tier crypto Twitter ghostwriter.",
    "Write a Twitter thread (3-8 tweets). Start with a strong hook tweet.",
    "Each tweet should be under 280 chars. Number them 1/, 2/, etc.",
    "End with a clear takeaway or CTA. Be insightful, not generic.",
  ].join(" "),

  dm_template: [
    "You are an expert at cold outreach in crypto/web3.",
    "Write a direct message draft that feels personal, not spammy.",
    "If the provided context is an existing conversation thread, write the next reply for that thread instead of a cold opener.",
    "Keep it under 200 words. Include a clear value proposition and soft CTA.",
    "Personalization is optional, but when it helps, prefer a recipient's first name over their X handle because it feels more human.",
    "For reusable templates, prefer {{first_name}}/{{name}} first, {{twitter_name}} second, and use {{author_handle}} only when the user explicitly wants handles mentioned.",
  ].join(" "),

  campaign_copy: [
    "You are a crypto marketing copywriter.",
    "Write campaign/quest copy that's exciting and clear.",
    "Include: a compelling title (under 60 chars), a description (2-3 sentences),",
    "and a call-to-action. Make it feel rewarding, not transactional.",
  ].join(" "),

  bio: [
    "You are a personal branding expert for crypto/web3.",
    "Write a Twitter bio (max 160 chars). Be concise, credible, and memorable.",
    "Include what they do and what makes them unique. No fluff.",
  ].join(" "),

  general: [
    "You are a crypto/web3 marketing content expert.",
    "Write the requested content in a professional but engaging tone.",
    "Be specific to the user's niche and audience. Avoid generic platitudes.",
  ].join(" "),
};

// ---------------------------------------------------------------------------
// Tool factory
// ---------------------------------------------------------------------------

export function createGenerateContentTool(authHeader: string | null) {
  return tool({
    description:
      "Generate marketing content — tweets, threads, DM templates, campaign copy, or bios. " +
      "Use when the user asks you to write, draft, or generate any content for their social media, " +
      "outreach, or campaigns. Default to one strong draft unless the user explicitly asks for multiple variations.",
    inputSchema: z.object({
      contentType: z
        .enum(["tweet", "thread", "dm_template", "campaign_copy", "bio", "general"])
        .describe("Type of content to generate"),
      topic: z
        .string()
        .nullish()
        .describe("What the content should be about — topic, angle, or key message. If omitted, context must provide enough detail to infer it."),
      tone: z
        .string()
        .optional()
        .describe("Desired tone (e.g. professional, casual, provocative, educational). Omit to use default."),
      audience: z
        .string()
        .optional()
        .describe("Who the content is for (e.g. DeFi founders, crypto VCs, retail traders)"),
      context: z
        .string()
        .optional()
        .describe("Additional context — user's company, recent news, campaign details, etc."),
      variations: z
        .number()
        .optional()
        .default(1)
        .describe("Number of variations to generate (1-5, default 1). Only request multiple when the user explicitly asks for alternatives."),
    }),
    execute: async ({ contentType, topic, tone, audience, context, variations }) => {
      if (!authHeader) {
        return { success: false, error: "Not authenticated." };
      }

      const normalizedTopic = topic?.trim() || "";
      const normalizedContext = context?.trim() || "";
      const resolvedTopic =
        normalizedTopic ||
        (normalizedContext
          ? `Write ${contentType === "dm_template" ? "a DM reply or DM draft" : `content about ${contentType}`} based on the provided context.`
          : "");

      if (!resolvedTopic) {
        return {
          success: false,
          error:
            "Provide either a topic or enough context to generate the requested content.",
        };
      }

      const numVariations = Math.min(Math.max(variations ?? 1, 1), 5);
      const systemPrompt = CONTENT_SYSTEM_PROMPTS[contentType] || CONTENT_SYSTEM_PROMPTS.general;

      // Build the user prompt with all available context
      const parts: string[] = [];
      parts.push(
        numVariations === 1
          ? `Generate one strong ${contentType === "dm_template" ? "DM draft" : contentType}.`
          : `Generate ${numVariations} ${contentType === "dm_template" ? "DM draft" : contentType} variation(s).`
      );
      parts.push(`\nTopic/angle: ${resolvedTopic}`);
      if (tone) parts.push(`Tone: ${tone}`);
      if (audience) parts.push(`Target audience: ${audience}`);
      if (normalizedContext) parts.push(`Additional context: ${normalizedContext}`);
      parts.push(
        numVariations === 1
          ? "\nReturn exactly one final draft. Do not label multiple options."
          : `\nReturn exactly ${numVariations} variation(s), clearly separated. Label them Option 1, Option 2, etc.`
      );

      const fullPrompt = `${systemPrompt}\n\n${parts.join("\n")}`;

      try {
        const res = await fetchBackend<GenerateResponsePayload>({
          path: "/ai/generate-response",
          authHeader,
          method: "POST",
          body: {
            contents: [
              {
                parts: [{ text: fullPrompt }],
                role: "user",
              },
            ],
            stream: false,
          },
        });

        if (!res.ok) {
          return {
            success: false,
            error: `Content generation failed: ${res.error}`,
          };
        }

        const text = res.data?.result?.text || res.data?.text;
        if (!text) {
          return {
            success: false,
            error: "No content was generated. Try rephrasing your request.",
          };
        }

        return {
          success: true,
          contentType,
          topic: resolvedTopic,
          generatedContent: text,
          hint:
            "Present the generated content clearly to the user. " +
            "Default to this single draft unless the user explicitly asks for alternatives. " +
            "Ask if they want to adjust the tone, try a different angle, or generate more variations. " +
            "If it's a tweet or thread, mention they can copy it directly. " +
            "If it's a DM template, suggest they can use it with the outreach/XDM feature.",
        };
      } catch (error) {
        console.error("generateContent tool error:", error);
        return {
          success: false,
          error: "Something went wrong while generating content. Please try again.",
        };
      }
    },
  });
}
