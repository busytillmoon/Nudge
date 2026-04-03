/**
 * Onboarding Types
 *
 * Defines the structure for config-driven onboarding flow
 * Supports two distinct paths: Brand and Individual
 */

export type StepType =
  | "single-select"
  | "multi-select"
  | "input"
  | "ai-chat"
  | "social-links"
  | "analyzing"
  | "token"
  | "score-generated"
  | "brand-stage"
  | "affiliation"
  | "trading"
  | "landing";

export type FlowType = "brand" | "individual";

export type IndividualRole =
  | "creator"
  | "builder"
  | "investor"
  | "trader"
  | "team-member"
  | "other";

export type BrandType =
  | "brand-project"
  | "community"
  | "dao"
  | "asset"
  | "marketing-agency";

export type BrandStage = "pre-launch" | "recently-launched" | "growing" | "established";

export type AffiliationType = "founder-core" | "contributor" | "investor-advisor" | "no-affiliation";

export interface StepOption {
  id: string;
  label: string;
  icon?: React.ReactNode;
  description?: string;
}

export interface SocialLink {
  id: string;
  label: string;
  icon: React.ReactNode;
}

export interface AnalysisStepConfig {
  id: string;
  label: string | React.ReactNode;
}

export interface OnboardingStep {
  id: string;
  type: StepType;
  title: string;
  subtitle?: string;
  description?: string;
  options?: StepOption[];
  links?: SocialLink[]; // For social-links step type
  analysisSteps?: AnalysisStepConfig[]; // For analyzing step type
  headerTitle?: string; // Header title to show on top (typically the next step's title)
  placeholder?: string;
  required?: boolean;
  showGreeting?: boolean; // Whether to show the onboarding greeting
  microcopy?: string; // Small helper text below the step
  // Conditional branching: determines next step based on current state
  getNextStep?: (state: OnboardingState) => string | null;
  // Validation function
  validate?: (value: unknown, state: OnboardingState) => boolean;
}

export interface OnboardingState {
  // Flow type selection
  flowType?: FlowType;

  // === Individual Flow Fields ===
  individualRole?: IndividualRole;
  affiliation?: AffiliationType;
  affiliationProject?: string; // Project name if affiliated
  tradingStatus?: "yes" | "no";
  walletAddress?: string; // Optional wallet address

  // === Brand Flow Fields ===
  brandType?: BrandType;
  brandStage?: BrandStage;
  brandStageDetails?: {
    cashtag?: string;
    chain?: string;
    marketCapBand?: string;
    launchStatus?: string;
    fundingStage?: string;
    websiteOrAppLink?: string;
  };

  // === Shared Fields ===
  goals?: string[];

  // === Legacy Fields (backward compat) ===
  roles?: ("project" | "founder" | "creator" | "agency" | "marketeer" | "kol")[];
  role?: "project" | "founder" | "creator" | "agency" | "marketeer" | "kol";
  narratives?: string[];
  narrative?: string;
  startupStage?: string[];
  teamSize?: string;
  contentType?: string[];
  platform?: string[];
  interests?: string[];
  socialLinks?: Record<string, string>;
  token?: {
    ticker?: string;
    tokenStatus?: string;
    blockchain?: string;
    contractAddress?: string;
    cashtag?: string;
    marketCapBand?: string;
  };
  tokenDetected?: boolean;
  chatResponses?: Record<string, string>;

  // === Flow State ===
  currentStepId?: string;
  completedSteps?: string[];
  onboardingCompleted?: boolean;
}

export interface EngagementSummary {
  followers_count?: number;
  smart_followers_count?: number;
  posting_frequency_7d?: number;
  engagement_ratio_7d?: number;
  average_views_7d?: number;
}

export interface ProfileAnalysisResult {
  engagementSummary?: EngagementSummary;
  inferredRole?: "project" | "founder" | "creator" | "agency";
  inferredInterests?: string[];
  inferredCategories?: string[];
  confidence?: number;
}
