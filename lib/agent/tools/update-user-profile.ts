import { tool } from "ai";
import { z } from "zod";

const CREDBUZZ_API_URL =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL || "http://localhost:8000";

/**
 * Server-side tool that persists user profile updates to the backend.
 * Writes into the curated_data JSON via PUT /user-info, merging agent-learned
 * fields (goals, company info, target market) with existing onboarding data.
 *
 * Agent-specific fields live under curated_data.agent_profile so they
 * don't collide with the onboarding schema.
 */
export function createUpdateUserProfileTool(authHeader: string | null) {
  return tool({
    description:
      "Save or update information about the user's company, role, goals, or target market. Call this whenever the user shares new details about themselves or their business. This persists across sessions so you can remember who they are.",
    inputSchema: z.object({
      companyName: z
        .string()
        .optional()
        .describe("Name of the user's company or project"),
      companyDescription: z
        .string()
        .optional()
        .describe("Brief description of what the company does"),
      role: z
        .string()
        .optional()
        .describe("User's role (e.g., Head of Marketing, Founder)"),
      industry: z
        .string()
        .optional()
        .describe("Industry or sector (e.g., DeFi, NFTs, L1/L2, Gaming)"),
      targetMarket: z
        .string()
        .optional()
        .describe("Who the user is trying to reach"),
      goals: z
        .array(z.string())
        .optional()
        .describe("What the user is trying to achieve"),
      notes: z
        .string()
        .optional()
        .describe("Any other relevant context about the user"),
    }),
    execute: async (input) => {
      if (!authHeader) {
        return {
          success: false,
          message: "Not authenticated — profile update not saved.",
        };
      }

      try {
        // First, fetch existing curated_data so we can merge
        const getRes = await fetch(`${CREDBUZZ_API_URL}/user-info`, {
          headers: {
            Authorization: authHeader,
            Accept: "application/json",
          },
          signal: AbortSignal.timeout(10000),
        });

        let existingCurated: Record<string, unknown> = {};
        if (getRes.ok) {
          const getJson = await getRes.json();
          existingCurated = getJson?.data?.curated_data ?? {};
        }

        // Build the agent_profile sub-object (merge with existing)
        const existingAgentProfile =
          (existingCurated.agent_profile as Record<string, unknown>) ?? {};

        const updatedAgentProfile: Record<string, unknown> = {
          ...existingAgentProfile,
        };

        if (input.companyName !== undefined)
          updatedAgentProfile.companyName = input.companyName;
        if (input.companyDescription !== undefined)
          updatedAgentProfile.companyDescription = input.companyDescription;
        if (input.role !== undefined)
          updatedAgentProfile.role = input.role;
        if (input.industry !== undefined)
          updatedAgentProfile.industry = input.industry;
        if (input.targetMarket !== undefined)
          updatedAgentProfile.targetMarket = input.targetMarket;
        if (input.notes !== undefined)
          updatedAgentProfile.notes = input.notes;

        // Merge goals (deduplicate)
        if (input.goals?.length) {
          const existingGoals = Array.isArray(existingAgentProfile.goals)
            ? (existingAgentProfile.goals as string[])
            : Array.isArray(existingCurated.goals)
              ? (existingCurated.goals as string[])
              : [];
          updatedAgentProfile.goals = [
            ...new Set([...existingGoals, ...input.goals]),
          ];
        }

        // Also write goals to the top-level curated_data.goals for
        // consistency with the onboarding schema
        const topLevelGoals = updatedAgentProfile.goals as
          | string[]
          | undefined;

        const mergedCurated: Record<string, unknown> = {
          ...existingCurated,
          agent_profile: updatedAgentProfile,
          ...(topLevelGoals?.length ? { goals: topLevelGoals } : {}),
        };

        // PUT back to backend
        const putRes = await fetch(`${CREDBUZZ_API_URL}/user-info`, {
          method: "PUT",
          headers: {
            Authorization: authHeader,
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ curated_data: mergedCurated }),
          signal: AbortSignal.timeout(10000),
        });

        if (!putRes.ok) {
          return {
            success: false,
            message: "Failed to save profile update to server.",
          };
        }

        return {
          success: true,
          profileUpdate: input,
          agentProfile: updatedAgentProfile,
        };
      } catch (error) {
        console.error("updateUserProfile tool error:", error);
        return {
          success: false,
          message: "Failed to save profile update.",
        };
      }
    },
  });
}
