/**
 * Onboarding Step Configuration
 *
 * Config-driven system with two distinct flows:
 * - Brand: brand-type → brand-stage → brand-token → brand-goals → landing
 * - Individual: individual-role → affiliation → trading → individual-goals → landing
 */

"use client";

import React from "react";
import { OnboardingStep, OnboardingState } from "./types";
import { Users, File, Sparkles, TrendingUp, Target, Globe, Zap } from "@/components/icons";
import { XIcon } from "@/public/icons/XIcon";

// ============================================================
// BRAND FLOW STEPS
// ============================================================

const brandSteps: OnboardingStep[] = [
  // Analyzing loader before brand questions
  {
    id: "analyzing-brand",
    type: "analyzing",
    title: "Reviewing your project footprint...",
    headerTitle: "What describes your brand best?",
    description: "Preparing your onboarding path",
    required: false,
    analysisSteps: [
      {
        id: "scanning-brand",
        label: (
          <>
            <span className="text-secondary-text text-sm font-medium">Scanning</span>
            <Globe className="w-4 h-4" /> brand presence
          </>
        ),
      },
      {
        id: "preparing-brand",
        label: (
          <>
            <span className="text-secondary-text text-sm font-medium">Preparing</span>
            <Sparkles className="w-4 h-4" /> brand profile...
          </>
        ),
      },
    ],
    getNextStep: () => "brand-type",
  },

  // 1B. What are you building?
  {
    id: "brand-type",
    type: "multi-select",
    title: "What kind of entity are you building?",
    description: "Pick the option that fits best right now — we'll tailor your dashboard and benchmarks to match.",
    microcopy: "You can update this anytime in your profile settings.",
    required: true,
    options: [
      {
        id: "brand-project",
        label: "Brand / Project",
        icon: (
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
            <path d="M10 2L2 7L10 12L18 7L10 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M2 13L10 18L18 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M2 10L10 15L18 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ),
      },
      {
        id: "community",
        label: "Community",
        icon: <Users className="w-4 h-4" />,
      },
      {
        id: "dao",
        label: "DAO",
        icon: (
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
            <path d="M10 2L3 6V14L10 18L17 14V6L10 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M10 10V18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M3 6L10 10L17 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ),
      },
      {
        id: "asset",
        label: "Asset",
        icon: <Zap className="w-4 h-4" />,
      },
      {
        id: "marketing-agency",
        label: "Marketing agency",
        icon: <Target className="w-4 h-4" />,
      },
    ],
    getNextStep: () => "brand-stage",
    validate: (value: unknown) => Array.isArray(value) && value.length > 0,
  },

  // 2B. Where are you in your journey?
  {
    id: "brand-stage",
    type: "brand-stage",
    title: "Where are you in your journey?",
    description: "Your stage determines which metrics matter most and sets the right benchmarks for your score.",
    microcopy: "Don't overthink it — pick the closest match.",
    required: true,
    options: [
      // { id: "pre-launch", label: "Pre - TGE" },
      { id: "recently-launched", label: "Early (recently launched)" },
      { id: "growing", label: "Growth" },
      { id: "established", label: "Mature" },
    ],
    getNextStep: () => "brand-token",
  },

  // 3B. Add token information
  {
    id: "brand-token",
    type: "token",
    title: "Tell us about your token",
    description: "This lets us track on-chain signals alongside your social presence for a complete, real-time picture.",
    microcopy: "Pre-TGE? Leave the cashtag blank — you can add it later.",
    required: false,
    getNextStep: () => "brand-goals",
  },

  // 4B. What are you trying to win?
  {
    id: "brand-goals",
    type: "multi-select",
    title: "What are you trying to achieve?",
    description: "These priorities shape which insights we surface first and what actions we recommend each week.",
    required: true,
    options: [
      { id: "user-growth", label: "User growth", icon: <TrendingUp className="w-4 h-4" /> },
      { id: "awareness", label: "Awareness", icon: <Globe className="w-4 h-4" /> },
      { id: "investor-attention", label: "Investor attention", icon: <Target className="w-4 h-4" /> },
      { id: "community-building", label: "Community building", icon: <Users className="w-4 h-4" /> },
      {
        id: "partnerships",
        label: "Partnerships",
        icon: (
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
            <path d="M10 2L2 7L10 12L18 7L10 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M2 7V13L10 18L18 13V7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ),
      },
      { id: "token-launch", label: "Launch token (for pre-TGE)", icon: <Zap className="w-4 h-4" /> },
    ],
    getNextStep: () => "analyzing-brand-score",
    validate: (value: unknown) => Array.isArray(value) && value.length > 0,
  },

  // Analyzing score loader
  {
    id: "analyzing-brand-score",
    type: "analyzing",
    title: "Calculating your Dope Score...",
    headerTitle: "Your growth engine is ready",
    description: "Generating your brand profile score",
    required: false,
    analysisSteps: [
      {
        id: "calculating-brand-metrics",
        label: (
          <>
            <span className="text-secondary-text text-sm font-medium">Calculating</span>
            <File className="w-4 h-4" /> brand metrics
          </>
        ),
      },
      {
        id: "generating-brand-score",
        label: (
          <>
            <span className="text-secondary-text text-sm font-medium">Generating</span>
            <Sparkles className="w-4 h-4" /> Dope Score...
          </>
        ),
      },
    ],
    getNextStep: () => "brand-landing",
  },

  // Brand Landing Screen
  {
    id: "brand-landing",
    type: "landing",
    title: "Your growth engine is ready.",
    description: "Here's your baseline score — and the exact steps to start growing.",
    required: false,
    getNextStep: () => null,
  },
];

// ============================================================
// INDIVIDUAL FLOW STEPS
// ============================================================

const individualSteps: OnboardingStep[] = [
  // Analyzing loader before individual questions
  {
    id: "analyzing-individual",
    type: "analyzing",
    title: "Reviewing your profile...",
    headerTitle: "What describes you the best?",
    description: "Checking signals from your social and on-chain activity",
    required: false,
    analysisSteps: [
      {
        id: "scanning-identity",
        label: (
          <>
            <span className="text-secondary-text text-sm font-medium">Scanning</span>
            <XIcon className="w-4 h-4" /> social identity
          </>
        ),
      },
      {
        id: "preparing-profile",
        label: (
          <>
            <span className="text-secondary-text text-sm font-medium">Preparing</span>
            <Sparkles className="w-4 h-4" /> your profile...
          </>
        ),
      },
    ],
    getNextStep: () => "individual-role",
  },

  // 1. What role do you play?
  {
    id: "individual-role",
    type: "multi-select",
    title: "How do you operate in Web3?",
    description: "This shapes your entire Dopamyn experience — from your dashboard layout to your first recommended actions.",
    microcopy: "You can update this anytime in settings.",
    required: true,
    options: [
      {
        id: "creator",
        label: "Creator",
        description: "I shape narratives",
        icon: (
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
            <path d="M10 2L2 7L10 12L18 7L10 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M10 12V18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M2 7V13L10 18L18 13V7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ),
      },
      {
        id: "builder",
        label: "Builder",
        description: "I ship products",
        icon: (
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
            <rect x="2" y="2" width="16" height="16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2 2" />
          </svg>
        ),
      },
      {
        id: "investor",
        label: "Investor",
        description: "I allocate capital",
        icon: <TrendingUp className="w-4 h-4" />,
      },
      {
        id: "trader",
        label: "Trader",
        description: "I move liquidity",
        icon: <Zap className="w-4 h-4" />,
      },
      {
        id: "team-member",
        label: "Team member",
        description: "I operate inside a project",
        icon: <Users className="w-4 h-4" />,
      },
      {
        id: "other",
        label: "Other",
        description: "Something else",
        icon: <Globe className="w-4 h-4" />,
      },
    ],
    getNextStep: () => "individual-affiliation",
    validate: (value: unknown) => Array.isArray(value) && value.length > 0,
  },

  // 2. Are you building or backing a project?
  {
    id: "individual-affiliation",
    type: "affiliation",
    title: "Are you building or backing a project?",
    description: "This helps us surface the right signals from that ecosystem and compare you to similar accounts.",
    microcopy: "Your answer is private and only used to improve your recommendations.",
    required: false,
    options: [
      { id: "founder-core", label: "Founder / Core team" },
      { id: "contributor", label: "Member / Contributor" },
      { id: "investor-advisor", label: "Investor / Advisor" },
      { id: "no-affiliation", label: "No affiliation." },
    ],
    getNextStep: () => "individual-trading",
  },

  // 3. Do you actively trade?
  {
    id: "individual-trading",
    type: "trading",
    title: "Are you an active on-chain trader?",
    description: "If yes, connecting a wallet unlocks trading insights alongside your social signals for a richer score.",
    microcopy: "Optional — you can skip this and connect a wallet later in settings.",
    required: false,
    options: [
      { id: "yes", label: "Yes" },
      { id: "no", label: "I am not a trader." },
    ],
    getNextStep: () => "individual-goals",
  },

  // 4. What outcome matters most right now?
  {
    id: "individual-goals",
    type: "multi-select",
    title: "What outcome matters most to you right now?",
    description: "Pick up to 3 — these guide which actions Dopamyn pushes first and which reports get priority on your dashboard.",
    microcopy: "You can change your goals anytime as your priorities shift.",
    required: true,
    options: [
      { id: "growth", label: "Growth", icon: <TrendingUp className="w-4 h-4" /> },
      { id: "influence", label: "Influence", icon: <Target className="w-4 h-4" /> },
      {
        id: "community",
        label: "Community",
        icon: <Users className="w-4 h-4" />,
      },
      { id: "conversion", label: "Conversion", icon: <Zap className="w-4 h-4" /> },
      {
        id: "fundraising",
        label: "Fundraising",
        icon: (
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
            <path d="M10 10C12.76 10 15 7.76 15 5C15 2.24 12.76 0 10 0C7.24 0 5 2.24 5 5C5 7.76 7.24 10 10 10Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M2.5 18.3C2.5 14.65 5.65 11.67 9.58 11.67C13.51 11.67 16.67 14.65 16.67 18.3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ),
      },
      { id: "hiring", label: "Hiring", icon: <Sparkles className="w-4 h-4" /> },
    ],
    getNextStep: () => "analyzing-individual-score",
    validate: (value: unknown) => Array.isArray(value) && value.length > 0,
  },

  // Analyzing score loader
  {
    id: "analyzing-individual-score",
    type: "analyzing",
    title: "Calculating your Dope Score...",
    headerTitle: "You're live. Let's level you up.",
    description: "Generating your profile score",
    required: false,
    analysisSteps: [
      {
        id: "calculating-individual-metrics",
        label: (
          <>
            <span className="text-secondary-text text-sm font-medium">Calculating</span>
            <File className="w-4 h-4" /> profile metrics
          </>
        ),
      },
      {
        id: "generating-individual-score",
        label: (
          <>
            <span className="text-secondary-text text-sm font-medium">Generating</span>
            <Sparkles className="w-4 h-4" /> Dope Score...
          </>
        ),
      },
    ],
    getNextStep: () => "individual-landing",
  },

  // Individual Landing Screen
  {
    id: "individual-landing",
    type: "landing",
    title: "You're live.",
    description: "Here's your starting score — and the exact steps to grow it.",
    required: false,
    getNextStep: () => null,
  },
];

// ============================================================
// EXPORTS
// ============================================================

export const onboardingSteps: OnboardingStep[] = [
  ...brandSteps,
  ...individualSteps,
];

/**
 * Get step by ID
 */
export function getStepById(stepId: string): OnboardingStep | undefined {
  return onboardingSteps.find((step) => step.id === stepId);
}

/**
 * Get the first step for a given flow type
 */
export function getFirstStepForFlow(flowType: "brand" | "individual"): OnboardingStep {
  if (flowType === "brand") {
    return brandSteps.find((step) => step.id === "brand-type") ?? brandSteps[0];
  }
  return (
    individualSteps.find((step) => step.id === "individual-role") ??
    individualSteps[0]
  );
}

/**
 * Get first step (defaults to brand flow for backward compat)
 */
export function getFirstStep(): OnboardingStep {
  return brandSteps.find((step) => step.id === "brand-type") ?? brandSteps[0];
}

/**
 * Get next step based on current state
 */
export function getNextStep(
  currentStepId: string,
  state: OnboardingState
): OnboardingStep | null {
  const currentStep = getStepById(currentStepId);
  if (!currentStep) return null;

  if (currentStep.getNextStep) {
    const nextStepId = currentStep.getNextStep(state);
    if (!nextStepId) return null;
    return getStepById(nextStepId) || null;
  }

  return null;
}

/**
 * Get all steps in the user's onboarding flow based on their state
 */
export function getAllStepsInFlow(state: OnboardingState): OnboardingStep[] {
  const steps: OnboardingStep[] = [];
  const flowType = state.flowType;

  if (!flowType) return steps;

  const flowSteps = flowType === "brand" ? brandSteps : individualSteps;
  const firstStepId = flowType === "brand" ? "brand-type" : "individual-role";
  const firstStep = flowSteps.find((step) => step.id === firstStepId) ?? flowSteps[0];

  if (!firstStep) return steps;

  let currentStep: OnboardingStep | null = firstStep;
  const visitedStepIds = new Set<string>();

  while (currentStep && !visitedStepIds.has(currentStep.id)) {
    visitedStepIds.add(currentStep.id);
    steps.push(currentStep);

    if (currentStep.getNextStep) {
      const nextStepId = currentStep.getNextStep(state);
      if (!nextStepId) break;
      currentStep = getStepById(nextStepId) || null;
    } else {
      break;
    }
  }

  return steps;
}
