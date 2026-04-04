"use client";

import { useState, useEffect, useRef } from "react";
import { EntryScreen } from "./EntryScreen";
import { OnboardingRenderer } from "./OnboardingRenderer";
import { OnboardingState, FlowType } from "../types";
import { getAllStepsInFlow, getFirstStepForFlow, getNextStep } from "../config";
import { submitOnboardingData, getUserInfo } from "../api";
import { useRouter } from "next/navigation";
import { Check } from "@/components/icons";
import { OnboardingStepLoader } from "./OnboardingStepLoader";

interface OnboardingFlowProps {
  testMode?: boolean;
  editMode?: boolean;
  forcedStepId?: string;
  origin?: string;
  freshFlowType?: FlowType;
}

const getInitialState = (): OnboardingState => ({
  completedSteps: [],
});

const LEGACY_STEP_REDIRECTS: Record<string, string> = {
  "analyzing-brand": "brand-type",
  "analyzing-individual": "individual-role",
};

const PROGRESS_STEP_LABELS: Record<string, string> = {
  "individual-role": "Role",
  "individual-affiliation": "Affiliation",
  "individual-trading": "Trading",
  "individual-goals": "Goals",
  "brand-type": "Type",
  "brand-stage": "Stage",
  "brand-token": "Token",
  "brand-goals": "Goals",
};

export function OnboardingFlow({
  testMode = false,
  editMode = false,
  forcedStepId,
  origin,
  freshFlowType,
}: OnboardingFlowProps) {
  const router = useRouter();
  const [showEntryScreen, setShowEntryScreen] = useState(true);
  const [hasCheckedProgress, setHasCheckedProgress] = useState(false);
  const [state, setState] = useState<OnboardingState>(getInitialState);
  const [showSteps, setShowSteps] = useState(false);
  const hasUserInteractedRef = useRef(false);
  const persistedProgressRef = useRef<
    Pick<OnboardingState, "currentStepId" | "completedSteps" | "onboardingCompleted">
  >({});

  // Fetch existing user info on mount to check onboarding status
  useEffect(() => {
    if (testMode) {
      setHasCheckedProgress(true);
      return;
    }

    if (freshFlowType) {
      const firstStep = getFirstStepForFlow(freshFlowType);
      setState({
        ...getInitialState(),
        flowType: freshFlowType,
        currentStepId: forcedStepId ?? firstStep.id,
      });
      setShowEntryScreen(false);
      setShowSteps(true);
      setHasCheckedProgress(true);
      return;
    }

    let isCancelled = false;

    // Always set up failsafe — even on React Strict Mode second invocation
    // so hasCheckedProgress is always resolved within 5 seconds.
    const failSafeTimeout = window.setTimeout(() => {
      if (!isCancelled) {
        console.warn("Onboarding progress check timed out; continuing with entry flow.");
        setHasCheckedProgress(true);
      }
    }, 5000);

    const finalizeProgressCheck = () => {
      if (!isCancelled) {
        window.clearTimeout(failSafeTimeout);
        setHasCheckedProgress(true);
      }
    };

    const fetchUserInfo = async () => {
      try {
        const result = await getUserInfo();
        if (isCancelled || hasUserInteractedRef.current) {
          return;
        }
        if (result.success && result.data) {
          const userData = result.data;

          // Check if onboarding is already completed
          if (userData.onboardingCompleted && !editMode) {
            router.replace("/data-room/target-users");
            return;
          }

          // If user has saved progress with a flow type, resume
          if (userData.flowType && (userData.currentStepId || editMode)) {
            const normalizedCurrentStepId =
              (userData.currentStepId
                ? LEGACY_STEP_REDIRECTS[userData.currentStepId] ??
                  userData.currentStepId
                : undefined);
            const resolvedStepId =
              (forcedStepId && getAllStepsInFlow(userData).some((step) => step.id === forcedStepId)
                ? forcedStepId
                : normalizedCurrentStepId) ??
              getFirstStepForFlow(userData.flowType).id;

            persistedProgressRef.current = {
              currentStepId: normalizedCurrentStepId,
              completedSteps: userData.completedSteps,
              onboardingCompleted: userData.onboardingCompleted,
            };

            setState((prev) => {
              const updatedState: OnboardingState = {
                ...prev,
                ...userData,
                currentStepId: resolvedStepId || prev.currentStepId,
              };

              if (!editMode) {
                // Advance past completed steps
                const completedSteps = updatedState.completedSteps || [];
                let currentStepId = updatedState.currentStepId!;
                let maxIterations = 20;

                while (completedSteps.includes(currentStepId) && maxIterations > 0) {
                  const nextStep = getNextStep(currentStepId, updatedState);
                  if (nextStep) {
                    currentStepId = nextStep.id;
                    updatedState.currentStepId = nextStep.id;
                  } else {
                    updatedState.onboardingCompleted = true;
                    break;
                  }
                  maxIterations--;
                }
              }

              return updatedState;
            });
            setShowEntryScreen(false);
            setShowSteps(true);
          }
        }
      } catch (error) {
        console.error("Failed to fetch user info:", error);
      } finally {
        finalizeProgressCheck();
      }
    };

    fetchUserInfo();

    return () => {
      isCancelled = true;
      window.clearTimeout(failSafeTimeout);
    };
  }, [editMode, forcedStepId, freshFlowType, router, testMode]);

  // Handle flow type selection from entry screen
  const handleFlowSelect = (flowType: FlowType) => {
    hasUserInteractedRef.current = true;
    const firstStep = getFirstStepForFlow(flowType);

    setState((prev) => ({
      ...prev,
      flowType,
      currentStepId: firstStep.id,
    }));

    setShowEntryScreen(false);
    setTimeout(() => {
      setShowSteps(true);
    }, 50);
  };

  // Handle step completion
  const handleStepComplete = () => {
    // Step transition is handled by OnboardingRenderer
  };

  // Handle onboarding completion
  const handleComplete = () => {
    if (testMode) {
      setState(getInitialState());
      setShowSteps(false);
      setShowEntryScreen(true);
      return;
    }

    if (editMode) {
      router.replace(origin || "/settings?tab=general");
      return;
    }

    router.replace("/data-room/target-users");
    submitOnboardingData(state).catch((error) => {
      console.error("Failed to submit onboarding data:", error);
    });
  };

  // Show loading state while checking progress
  if (!hasCheckedProgress) {
    return <OnboardingStepLoader />;
  }

  // Show entry screen for flow selection
  const isStepFlowReady = !showEntryScreen && !!state.flowType && !!state.currentStepId;
  const flowSteps = state.flowType ? getAllStepsInFlow(state) : [];
  const visibleSteps = flowSteps
    .filter(
      (step) =>
        step.type !== "analyzing" &&
        !step.id.endsWith("-landing") &&
        step.type !== "score-generated" &&
        step.type !== "landing"
    )
    .slice(0, 4);
  const isFinalPhaseStep =
    state.currentStepId === "analyzing-brand-score" ||
    state.currentStepId === "analyzing-individual-score" ||
    state.currentStepId === "brand-landing" ||
    state.currentStepId === "individual-landing";
  const progressSteps = [
    ...visibleSteps.map((step) => ({
      id: step.id,
      label: PROGRESS_STEP_LABELS[step.id] ?? step.title,
    })),
    ...(isFinalPhaseStep
      ? [{ id: "onboarding-complete", label: "Complete" }]
      : []),
  ];
  const currentStepIndex = isStepFlowReady
    ? isFinalPhaseStep
      ? progressSteps.length - 1
      : Math.max(
        0,
        progressSteps.findIndex((step) => step.id === state.currentStepId)
      )
    : 0;
  const completedStepIds = new Set(state.completedSteps || []);
  const canGoBack =
    !editMode && isStepFlowReady && currentStepIndex > 0 && !isFinalPhaseStep;

  const handleBack = () => {
    if (!canGoBack) return;

    const previousStep = progressSteps[currentStepIndex - 1];
    if (!previousStep || previousStep.id === "onboarding-complete") return;

    hasUserInteractedRef.current = true;
    setState((prev) => ({
      ...prev,
      currentStepId: previousStep.id,
    }));
  };

  const handleProgressStepClick = (stepId: string) => {
    if (isFinalPhaseStep) return;
    if (!completedStepIds.has(stepId)) return;
    if (stepId === "onboarding-complete") return;
    if (stepId === state.currentStepId) return;

    hasUserInteractedRef.current = true;
    setState((prev) => ({
      ...prev,
      currentStepId: stepId,
    }));
  };

  const shellContent = isStepFlowReady ? (
    <OnboardingRenderer
      currentStepId={state.currentStepId!}
      state={state}
      onStateChange={(updates) => {
        hasUserInteractedRef.current = true;
        setState((prev) => ({ ...prev, ...updates }));
      }}
      onStepComplete={handleStepComplete}
      onComplete={handleComplete}
      animateIn={showSteps}
      persistProgress={!testMode}
      completeOnSave={editMode}
      persistedProgress={persistedProgressRef.current}
      onBack={handleBack}
      canGoBack={canGoBack}
    />
  ) : (
    <EntryScreen onFlowSelect={handleFlowSelect} />
  );

  return (
    <div className="onboarding-flow min-h-screen bg-primary-bg">
      <div className="mx-auto flex min-h-screen w-full max-w-[1024px] flex-col px-4 py-8 md:px-6 md:py-10">
        {progressSteps.length > 0 && isStepFlowReady && !editMode && (
          <div className="mx-auto mb-10 w-full max-w-[760px]">
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-secondary-text md:text-sm">
              {progressSteps.map((step, index) => {
                const isActive = index === currentStepIndex;
                const isDone = index < currentStepIndex;
                const isClickable =
                  step.id !== "onboarding-complete" &&
                  completedStepIds.has(step.id) &&
                  !isActive &&
                  !isFinalPhaseStep;
                return (
                  <div key={step.id} className="flex items-center gap-2">
                    <span
                      className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full border px-1.5 text-xs font-medium ${isActive
                        ? "border-primary-text bg-primary-text text-inverse-text"
                        : isDone
                          ? "border-green bg-green text-inverse-text"
                          : "border-subtle-border bg-secondary-bg text-secondary-text"
                        }`}
                    >
                      {isDone ? <Check className="h-3.5 w-3.5" /> : index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleProgressStepClick(step.id)}
                      disabled={!isClickable}
                      className={`${isActive ? "text-primary-text" : "text-secondary-text"} max-w-[120px] truncate ${isClickable ? "cursor-pointer hover:text-primary-text underline underline-offset-2" : "cursor-default"}`}
                      title={isClickable ? `Go to ${step.label}` : step.label}
                    >
                      {step.label}
                    </button>
                    {index < progressSteps.length - 1 && (
                      <span className="mx-1 text-tertiary-text">›</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="mx-auto flex w-full max-w-[760px] flex-1 items-center justify-center">
          {shellContent}
        </div>
      </div>
    </div>
  );
}
