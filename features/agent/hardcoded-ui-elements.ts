import type { DopamynAgentUIMessage } from "@/lib/agent/dopamyn-agent";

export const HARD_CODED_UI_ELEMENTS_PROMPTS = [
  "gonzo is a legend",
  "gonzo rocks",
  "yuno fucks",
  "buddha rocks",
] as const;
export const HARD_CODED_UI_ELEMENTS_PROMPT = HARD_CODED_UI_ELEMENTS_PROMPTS[0];
export const HARD_CODED_UI_ELEMENTS_USER_MESSAGE_ID = "user-hardcoded-ui";
export const HARD_CODED_UI_ELEMENTS_ASSISTANT_MESSAGE_ID = "assistant-hardcoded-ui";

const HARD_CODED_UI_ELEMENTS_HOSTS = new Set([
  "localhost",
  "127.0.0.1",
  "staging.dopamyn.fun",
]);

function normalizeHardcodedUiElementsPrompt(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isHardcodedUiElementsEnvironment(hostname?: string) {
  const env = (process.env.NEXT_PUBLIC_ENVIRONMENT || "").toLowerCase();
  if (process.env.NODE_ENV !== "production" || env === "development" || env === "staging") {
    return true;
  }

  const resolvedHostname =
    hostname ?? (typeof window !== "undefined" ? window.location.hostname : "");

  return HARD_CODED_UI_ELEMENTS_HOSTS.has(resolvedHostname.toLowerCase());
}

export function isHardcodedUiElementsPrompt(input: string) {
  if (!isHardcodedUiElementsEnvironment()) {
    return false;
  }

  const normalizedInput = normalizeHardcodedUiElementsPrompt(input);
  return HARD_CODED_UI_ELEMENTS_PROMPTS.some(
    (prompt) => normalizedInput === normalizeHardcodedUiElementsPrompt(prompt)
  );
}

export function buildHardcodedUiElementsTranscript(
  prompt: string
): DopamynAgentUIMessage[] {
  return [
    {
      id: HARD_CODED_UI_ELEMENTS_USER_MESSAGE_ID,
      role: "user",
      parts: [{ type: "text", text: prompt }],
    } as DopamynAgentUIMessage,
    {
      id: HARD_CODED_UI_ELEMENTS_ASSISTANT_MESSAGE_ID,
      role: "assistant",
      parts: [
        { type: "step-start" },
        {
          type: "tool-searchDirectory",
          toolCallId: "tool-hardcoded-ui",
          state: "output-available",
          input: { summary: prompt },
          output: {
            success: true,
            search: {
              source: "directory",
              sourceName: null,
              filterLabels: ["VC", "Berlin"],
              assumptions: ["Hardcoded transcript used for agent chat UI coverage."],
              href: "/directory?hardcoded-ui=1",
              preview: {
                totalCount: 2,
                items: [
                  {
                    handle: "dopamynvc",
                    name: "Dopamyn VC",
                    tags: ["vc"],
                    followers: 1200,
                    qualityScore: 92,
                  },
                  {
                    handle: "dopamynops",
                    name: "Dopamyn Ops",
                    tags: ["community"],
                    followers: 860,
                    qualityScore: 88,
                  },
                ],
              },
            },
          },
        },
        { type: "step-start" },
        {
          type: "tool-updateUserProfile",
          toolCallId: "tool-hardcoded-memory",
          state: "output-available",
          input: {
            companyName: "Dopamyn",
            role: "Growth lead",
            goals: ["Improve agent chat UI coverage"],
          },
          output: {
            success: true,
            agentProfile: {
              companyName: "Dopamyn",
              role: "Growth lead",
              goals: ["Improve agent chat UI coverage"],
            },
          },
        },
        {
          type: "text",
          text: [
            "## Hardcoded UI elements showcase",
            "",
            "This response is intentionally hardcoded for local UI validation.",
            "",
            "- Timeline with multiple tracked steps",
            "- Search card with preview rows",
            "- Markdown response block",
            "- Extra AI-elements showcase below",
          ].join("\n"),
        },
      ],
    } as DopamynAgentUIMessage,
  ];
}
