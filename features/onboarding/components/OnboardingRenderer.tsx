"use client";

import { OnboardingState } from "../types";
import { SingleSelectStep } from "./steps/SingleSelectStep";
import { MultiSelectStep } from "./steps/MultiSelectStep";
import { InputStep } from "./steps/InputStep";
import { AIChatStep } from "./steps/AIChatStep";
import { SocialLinksStep } from "./steps/SocialLinksStep";
import { TokenStep } from "./steps/TokenStep";
import { AnalyzingStep } from "./steps/AnalyzingStep";
import { ScoreGeneratedStep } from "./steps/ScoreGeneratedStep";
import { BrandStageStep, BrandStageData } from "./steps/BrandStageStep";
import { AffiliationStep, AffiliationData } from "./steps/AffiliationStep";
import { TradingStep, TradingData } from "./steps/TradingStep";
import { getStepById, getNextStep, getAllStepsInFlow } from "../config";
import { useMemo } from "react";
import { upsertUserInfo } from "../api";

interface OnboardingRendererProps {
  currentStepId: string;
  state: OnboardingState;
  onStateChange: (updates: Partial<OnboardingState>) => void;
  onStepComplete: () => void;
  onComplete: () => void;
  onBack?: () => void;
  canGoBack?: boolean;
  animateIn?: boolean;
  onStepNavigate?: (stepId: string) => void;
  persistProgress?: boolean;
  completeOnSave?: boolean;
  persistedProgress?: Pick<
    OnboardingState,
    "currentStepId" | "completedSteps" | "onboardingCompleted"
  >;
}

export function OnboardingRenderer({
  currentStepId,
  state,
  onStateChange,
  onStepComplete,
  onComplete,
  onBack,
  canGoBack = false,
  animateIn = true,
  onStepNavigate,
  persistProgress = true,
  completeOnSave = false,
  persistedProgress,
}: OnboardingRendererProps) {
  const isPending = false;
  const currentStep = getStepById(currentStepId);

  // Get all steps in the user's flow
  const allSteps = useMemo(() => getAllStepsInFlow(state), [state]);

  // Handle step navigation from step indicator
  const handleStepClick = (stepId: string) => {
    const completedSteps = state.completedSteps || [];
    if (completedSteps.includes(stepId) || stepId === currentStepId) {
      if (onStepNavigate) {
        onStepNavigate(stepId);
      } else {
        onStateChange({ currentStepId: stepId });
      }
    }
  };

  if (!currentStep) {
    return (
      <div className="text-center text-red">
        <p>Step not found</p>
      </div>
    );
  }

  const toStringArray = (input: unknown): string[] => {
    if (Array.isArray(input)) {
      return input.filter((item): item is string => typeof item === "string");
    }
    return typeof input === "string" ? [input] : [];
  };

  const withPersistedProgress = (input: OnboardingState): OnboardingState => ({
    ...input,
    ...(persistedProgress?.currentStepId !== undefined
      ? { currentStepId: persistedProgress.currentStepId }
      : {}),
    ...(persistedProgress?.completedSteps !== undefined
      ? { completedSteps: persistedProgress.completedSteps }
      : {}),
    ...(persistedProgress?.onboardingCompleted !== undefined
      ? { onboardingCompleted: persistedProgress.onboardingCompleted }
      : {}),
  });

  const handleContinue = () => {
    // Landing steps — redirect immediately to for-you page
    if (
      currentStepId === "brand-landing" ||
      currentStepId === "individual-landing"
    ) {
      // Mark onboarding as completed and fire API update
      const updatedState: OnboardingState = {
        ...state,
        completedSteps: [...(state.completedSteps || []), currentStepId],
        onboardingCompleted: true,
      };
      onStateChange({ completedSteps: updatedState.completedSteps, onboardingCompleted: true });
      if (persistProgress) {
        upsertUserInfo(updatedState).catch((error) => {
          console.error("Failed to update user info:", error);
        });
      }
      onComplete();
      return;
    }

    if (completeOnSave) {
      if (persistProgress) {
        upsertUserInfo(withPersistedProgress(state)).catch((error) => {
          console.error("Failed to update user info:", error);
        });
      }
      onComplete();
      return;
    }

    const completedSteps = state.completedSteps || [];
    const updatedCompletedSteps = completedSteps.includes(currentStepId)
      ? completedSteps
      : [...completedSteps, currentStepId];

    const nextStep = getNextStep(currentStepId, state);
    const isLastStep = !nextStep;

    const updatedState: OnboardingState = {
      ...state,
      completedSteps: updatedCompletedSteps,
      currentStepId: nextStep?.id || currentStepId,
      onboardingCompleted: isLastStep ? true : state.onboardingCompleted,
    };

    const stateUpdates: Partial<OnboardingState> = {
      completedSteps: updatedCompletedSteps,
    };

    if (nextStep) {
      stateUpdates.currentStepId = nextStep.id;
    } else {
      stateUpdates.onboardingCompleted = true;
    }

    onStateChange(stateUpdates);

    // Fire-and-forget API update
    if (persistProgress) {
      upsertUserInfo(updatedState).catch((error) => {
        console.error("Failed to update user info:", error);
      });
    }

    if (nextStep) {
      onStepComplete();
    } else {
      onComplete();
    }
  };

  const handleValueChange = (value: unknown) => {
    const updates: Partial<OnboardingState> = {};

    switch (currentStepId) {
      // Brand flow
      case "brand-type":
        updates.brandType = toStringArray(value).at(-1) as OnboardingState["brandType"];
        break;
      case "brand-stage": {
        const stageData = value as BrandStageData;
        updates.brandStage = stageData.stage;
        updates.brandStageDetails = {
          ...(state.brandStageDetails || {}),
          fundingStage: stageData.fundingStage,
          websiteOrAppLink: stageData.websiteOrAppLink,
        };
        break;
      }
      case "brand-goals":
        updates.goals = toStringArray(value);
        break;
      case "brand-token":
        updates.token = value as OnboardingState["token"];
        updates.brandStageDetails = {
          ...(state.brandStageDetails || {}),
          launchStatus: (value as OnboardingState["token"])?.tokenStatus,
          chain: (value as OnboardingState["token"])?.blockchain,
          cashtag: (value as OnboardingState["token"])?.cashtag,
          marketCapBand: (value as OnboardingState["token"])?.marketCapBand,
        };
        break;

      // Individual flow
      case "individual-role":
        updates.individualRole = toStringArray(value).at(-1) as OnboardingState["individualRole"];
        break;
      case "individual-affiliation": {
        const affData = value as AffiliationData;
        updates.affiliation = affData.affiliation;
        updates.affiliationProject = affData.projectName;
        break;
      }
      case "individual-trading": {
        const tradData = value as TradingData;
        updates.tradingStatus = tradData.tradingStatus;
        updates.walletAddress = tradData.walletAddress;
        break;
      }
      case "individual-goals":
        updates.goals = toStringArray(value);
        break;

      // Legacy step handlers (backward compat)
      case "role-selection":
        updates.roles = toStringArray(value) as OnboardingState["roles"];
        updates.role = toStringArray(value)[0] as OnboardingState["role"];
        break;
      case "narrative-selection":
        updates.narratives = toStringArray(value);
        updates.narrative = toStringArray(value)[0];
        break;
      case "social-links":
        updates.socialLinks = (value || {}) as Record<string, string>;
        break;
      case "token":
        updates.token = value as OnboardingState["token"];
        break;
      default:
        updates.chatResponses = {
          ...state.chatResponses,
          [currentStepId]: typeof value === "string" ? value : JSON.stringify(value ?? ""),
        };
    }

    onStateChange(updates);
  };

  const getCurrentValue = () => {
    switch (currentStepId) {
      case "brand-type":
        return state.brandType ? [state.brandType] : [];
      case "brand-stage":
        return {
          stage: state.brandStage,
          ...state.brandStageDetails,
        } as BrandStageData;
      case "brand-goals":
      case "individual-goals":
        return state.goals || [];
      case "brand-token":
        return {
          ...(state.token || {}),
          tokenStatus: state.token?.tokenStatus || state.brandStageDetails?.launchStatus,
          blockchain: state.token?.blockchain || state.brandStageDetails?.chain,
          cashtag: state.token?.cashtag || state.brandStageDetails?.cashtag,
          marketCapBand: state.token?.marketCapBand || state.brandStageDetails?.marketCapBand,
        };
      case "individual-role":
        return state.individualRole ? [state.individualRole] : [];
      case "individual-affiliation":
        return {
          affiliation: state.affiliation,
          projectName: state.affiliationProject,
        } as AffiliationData;
      case "individual-trading":
        return {
          tradingStatus: state.tradingStatus,
          walletAddress: state.walletAddress,
        } as TradingData;
      // Legacy
      case "role-selection":
        return state.roles || (state.role ? [state.role] : []);
      case "narrative-selection":
        return state.narratives || (state.narrative ? [state.narrative] : []);
      case "social-links":
        return state.socialLinks || {};
      case "token":
        return state.token || {};
      default:
        return state.chatResponses?.[currentStepId];
    }
  };

  const renderStep = () => {
    switch (currentStep.type) {
      case "single-select":
        return (
          <SingleSelectStep
            title={currentStep.title}
            subtitle={currentStep.subtitle}
            description={currentStep.description}
            options={currentStep.options || []}
            value={getCurrentValue() as string}
            onChange={handleValueChange}
            onContinue={handleContinue}
            disabled={isPending}
            steps={allSteps}
            currentStepId={currentStepId}
            completedSteps={state.completedSteps}
            onStepClick={handleStepClick}
          />
        );

      case "multi-select":
        return (
          <MultiSelectStep
            title={currentStep.title}
            subtitle={currentStep.subtitle}
            description={currentStep.description}
            microcopy={currentStep.microcopy}
            showCross={
              currentStepId !== "brand-type" &&
              currentStepId !== "individual-role" &&
              currentStepId !== "role-selection"
            }
            options={currentStep.options || []}
            value={(getCurrentValue() as unknown as string[]) || []}
            onChange={handleValueChange}
            onContinue={handleContinue}
            onBack={onBack}
            canGoBack={canGoBack}
            disabled={isPending}
            animateIn={animateIn}
            steps={allSteps}
            currentStepId={currentStepId}
            completedSteps={state.completedSteps}
            onStepClick={handleStepClick}
          />
        );

      case "input":
        return (
          <InputStep
            title={currentStep.title}
            subtitle={currentStep.subtitle}
            description={currentStep.description}
            placeholder={currentStep.placeholder}
            value={getCurrentValue() as string}
            onChange={handleValueChange}
            onContinue={handleContinue}
            disabled={isPending}
            required={currentStep.required}
            steps={allSteps}
            currentStepId={currentStepId}
            completedSteps={state.completedSteps}
            onStepClick={handleStepClick}
          />
        );

      case "ai-chat":
        return (
          <AIChatStep
            title={currentStep.title}
            subtitle={currentStep.subtitle}
            description={currentStep.description}
            value={getCurrentValue() as string}
            onChange={handleValueChange}
            onContinue={handleContinue}
            disabled={isPending}
            steps={allSteps}
            currentStepId={currentStepId}
            completedSteps={state.completedSteps}
            onStepClick={handleStepClick}
          />
        );

      case "social-links":
        return (
          <SocialLinksStep
            title={currentStep.title}
            subtitle={currentStep.subtitle}
            description={currentStep.description}
            links={currentStep.links || []}
            value={getCurrentValue() as Record<string, string>}
            onChange={handleValueChange}
            onContinue={handleContinue}
            onBack={onBack}
            canGoBack={canGoBack}
            disabled={isPending}
            animateIn={animateIn}
            steps={allSteps}
            currentStepId={currentStepId}
            completedSteps={state.completedSteps}
            onStepClick={handleStepClick}
          />
        );

      case "token":
        return (
          <TokenStep
            title={currentStep.title}
            subtitle={currentStep.subtitle}
            description={currentStep.description}
            microcopy={currentStep.microcopy}
            tokenDetected={state.tokenDetected}
            detectedToken={state.tokenDetected ? state.token : undefined}
            value={getCurrentValue() as OnboardingState["token"]}
            onChange={handleValueChange}
            onContinue={handleContinue}
            onBack={onBack}
            canGoBack={canGoBack}
            disabled={isPending}
            animateIn={animateIn}
            steps={allSteps}
            currentStepId={currentStepId}
            completedSteps={state.completedSteps}
            onStepClick={handleStepClick}
          />
        );

      case "analyzing":
        return (
          <AnalyzingStep
            title={currentStep.title}
            headerTitle={currentStep.headerTitle}
            steps={currentStep.analysisSteps || []}
            onComplete={handleContinue}
            duration={800}
          />
        );

      case "brand-stage":
        return (
          <BrandStageStep
            title={currentStep.title}
            subtitle={currentStep.subtitle}
            description={currentStep.description}
            microcopy={currentStep.microcopy}
            options={currentStep.options || []}
            value={getCurrentValue() as BrandStageData}
            onChange={handleValueChange}
            onContinue={handleContinue}
            onBack={onBack}
            canGoBack={canGoBack}
            disabled={isPending}
            animateIn={animateIn}
            steps={allSteps}
            currentStepId={currentStepId}
            completedSteps={state.completedSteps}
            onStepClick={handleStepClick}
          />
        );

      case "affiliation":
        return (
          <AffiliationStep
            title={currentStep.title}
            subtitle={currentStep.subtitle}
            description={currentStep.description}
            microcopy={currentStep.microcopy}
            options={currentStep.options || []}
            value={getCurrentValue() as AffiliationData}
            onChange={handleValueChange}
            onContinue={handleContinue}
            onBack={onBack}
            canGoBack={canGoBack}
            disabled={isPending}
            animateIn={animateIn}
            steps={allSteps}
            currentStepId={currentStepId}
            completedSteps={state.completedSteps}
            onStepClick={handleStepClick}
          />
        );

      case "trading":
        return (
          <TradingStep
            title={currentStep.title}
            subtitle={currentStep.subtitle}
            description={currentStep.description}
            microcopy={currentStep.microcopy}
            options={currentStep.options || []}
            value={getCurrentValue() as TradingData}
            onChange={handleValueChange}
            onContinue={handleContinue}
            onBack={onBack}
            canGoBack={canGoBack}
            disabled={isPending}
            animateIn={animateIn}
            steps={allSteps}
            currentStepId={currentStepId}
            completedSteps={state.completedSteps}
            onStepClick={handleStepClick}
          />
        );

      case "landing":
        return (
          <ScoreGeneratedStep
            title={currentStep.title}
            subtitle={currentStep.subtitle}
            description={currentStep.description}
            onContinue={handleContinue}
            disabled={isPending}
            steps={allSteps}
            currentStepId={currentStepId}
            completedSteps={state.completedSteps}
            onStepClick={handleStepClick}
          />
        );

      // Legacy support
      case "score-generated":
        return (
          <ScoreGeneratedStep
            title={currentStep.title}
            subtitle={currentStep.subtitle}
            description={currentStep.description}
            onContinue={handleContinue}
            disabled={isPending}
            steps={allSteps}
            currentStepId={currentStepId}
            completedSteps={state.completedSteps}
            onStepClick={handleStepClick}
          />
        );

      default:
        return (
          <div className="text-center text-red">
            <p>Unknown step type: {currentStep.type}</p>
          </div>
        );
    }
  };

  return <div className="w-full flex-1 flex flex-col">{renderStep()}</div>;
}
