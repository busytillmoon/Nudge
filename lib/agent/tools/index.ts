/**
 * Agent tool registry — one file per tool, aggregated here.
 * All tools receive authHeader so they can call backend APIs.
 *
 * Tools are grouped by purpose:
 *   Discovery    — search-directory, search-common-followers, search-audience, search-watchlist
 *   Intelligence — analyze-account, analyze-posts, analyze-mindshare, analyze-competitors,
 *                  analyze-campaign, analyze-followers, get-matching-influencers
 *   Execution    — generate-content, create-audience
 *   Memory       — update-user-profile
 */

import type { DirectoryAssistantCatalog } from "@/features/agent/shared";

// Discovery tools
import { createSearchDirectoryTool } from "./search-directory";
import { createSearchCommonFollowersTool } from "./search-common-followers";
import { createSearchAudienceTool } from "./search-audience";
import { createSearchWatchlistTool } from "./search-watchlist";

// Intelligence tools (The Mirror)
import { createAnalyzeAccountTool } from "./analyze-account";
import { createAnalyzePostsTool } from "./analyze-posts";
import { createAnalyzeMindshareTool } from "./analyze-mindshare";
import { createAnalyzeCompetitorsTool } from "./analyze-competitors";
import { createAnalyzeCampaignTool } from "./analyze-campaign";
import { createAnalyzeFollowersTool } from "./analyze-followers";
import { createGetMatchingInfluencersTool } from "./get-matching-influencers";
import { createAnalyzeDmHistoryTool } from "./analyze-dm-history";
import { createAnalyzeTweetsTool } from "./analyze-tweets";

// Execution tools (The Content Machine + Actions)
import { createGenerateContentTool } from "./generate-content";
import { createCreateAudienceTool } from "./create-audience";
import { createPrepareSmartFollowerDmDraftsTool } from "./prepare-smart-follower-dm-drafts";

// Memory tools
import { createUpdateUserProfileTool } from "./update-user-profile";

// Project DNA research tools
import {
  createGetProjectOverviewTool,
  createGetProjectTeamTool,
  createGetProjectTechnologyTool,
  createGetProjectCompetitiveTool,
  createGetProjectMarketTool,
  createGetProjectPartnershipsTool,
  createGetProjectTokenTool,
  createGetProjectSwotTool,
  createGetProjectInvestorsTool,
  createGetProjectFundingTool,
  createGetProjectListingsTool,
  createGetProjectContentVoiceTool,
  createGetProjectCredibilityTool,
  createGetProjectTokenLaunchTool,
} from "./project-dna";

export const AGENT_DISCOVERY_TOOL_NAMES = [
  "searchDirectory",
  "searchCommonFollowers",
  "searchAudience",
  "searchWatchlist",
] as const;

export const AGENT_INTELLIGENCE_TOOL_NAMES = [
  "analyzeMyAccount",
  "analyzeMyPosts",
  "analyzeMindshare",
  "analyzeCompetitors",
  "analyzeCampaignPerformance",
  "analyzeFollowerQuality",
  "getMatchingInfluencers",
  "analyzeDmHistory",
  "analyzeTweets",
] as const;

export const AGENT_EXECUTION_TOOL_NAMES = [
  "generateContent",
  "createAudience",
  "prepareSmartFollowerDmDrafts",
] as const;

export const AGENT_MEMORY_TOOL_NAMES = ["updateUserProfile"] as const;

export const AGENT_PROJECT_RESEARCH_TOOL_NAMES = [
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
] as const;

export const AGENT_GUARDED_WRITE_TOOL_NAMES = ["createAudience"] as const;

export const AGENT_READ_ONLY_TOOL_NAMES = [
  ...AGENT_DISCOVERY_TOOL_NAMES,
  ...AGENT_INTELLIGENCE_TOOL_NAMES,
  ...AGENT_PROJECT_RESEARCH_TOOL_NAMES,
  "generateContent",
  "prepareSmartFollowerDmDrafts",
] as const;

export const AGENT_DEFAULT_ACTIVE_TOOL_NAMES = [
  ...AGENT_READ_ONLY_TOOL_NAMES,
  ...AGENT_GUARDED_WRITE_TOOL_NAMES,
  ...AGENT_MEMORY_TOOL_NAMES,
] as const;

export function createAgentTools(
  authHeader: string | null,
  availableOptions: DirectoryAssistantCatalog = {}
) {
  return {
    // Discovery
    searchDirectory: createSearchDirectoryTool(authHeader, availableOptions),
    searchCommonFollowers: createSearchCommonFollowersTool(authHeader),
    searchAudience: createSearchAudienceTool(authHeader),
    searchWatchlist: createSearchWatchlistTool(authHeader),

    // Intelligence
    analyzeMyAccount: createAnalyzeAccountTool(authHeader),
    analyzeMyPosts: createAnalyzePostsTool(authHeader),
    analyzeMindshare: createAnalyzeMindshareTool(authHeader),
    analyzeCompetitors: createAnalyzeCompetitorsTool(authHeader),
    analyzeCampaignPerformance: createAnalyzeCampaignTool(authHeader),
    analyzeFollowerQuality: createAnalyzeFollowersTool(authHeader),
    getMatchingInfluencers: createGetMatchingInfluencersTool(authHeader),
    analyzeDmHistory: createAnalyzeDmHistoryTool(authHeader),
    analyzeTweets: createAnalyzeTweetsTool(authHeader),

    // Execution
    generateContent: createGenerateContentTool(authHeader),
    createAudience: createCreateAudienceTool(authHeader),
    prepareSmartFollowerDmDrafts: createPrepareSmartFollowerDmDraftsTool(
      authHeader,
      availableOptions
    ),

    // Memory
    updateUserProfile: createUpdateUserProfileTool(authHeader),

    // Project DNA Research
    getProjectOverview: createGetProjectOverviewTool(),
    getProjectTeam: createGetProjectTeamTool(),
    getProjectTechnology: createGetProjectTechnologyTool(),
    getProjectCompetitive: createGetProjectCompetitiveTool(),
    getProjectMarket: createGetProjectMarketTool(),
    getProjectPartnerships: createGetProjectPartnershipsTool(),
    getProjectToken: createGetProjectTokenTool(),
    getProjectSwot: createGetProjectSwotTool(),
    getProjectInvestors: createGetProjectInvestorsTool(),
    getProjectFunding: createGetProjectFundingTool(),
    getProjectListings: createGetProjectListingsTool(),
    getProjectContentVoice: createGetProjectContentVoiceTool(),
    getProjectCredibility: createGetProjectCredibilityTool(),
    getProjectTokenLaunch: createGetProjectTokenLaunchTool(),
  };
}

export type AgentTools = ReturnType<typeof createAgentTools>;
export type AgentToolName = keyof AgentTools;
