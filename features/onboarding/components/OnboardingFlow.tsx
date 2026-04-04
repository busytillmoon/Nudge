"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  submitOnboardingData,
  getUserInfo,
  upsertUserInfo,
} from "../api";
import { FlowType, OnboardingState } from "../types";
import { OnboardingStepLoader } from "./OnboardingStepLoader";
import { ProjectDetailsStep } from "./steps/ProjectDetailsStep";
import { ProjectDiscoveryChatStep } from "./steps/ProjectDiscoveryChatStep";

interface OnboardingFlowProps {
  testMode?: boolean;
  editMode?: boolean;
  forcedStepId?: string;
  origin?: string;
  freshFlowType?: FlowType;
}

const PROJECT_DETAILS_STEP_ID = "project-details";
const DEFAULT_FLOW_TYPE: FlowType = "brand";
type OnboardingScreen = "form" | "analysis";

const getInitialState = (): OnboardingState => ({
  flowType: DEFAULT_FLOW_TYPE,
  currentStepId: PROJECT_DETAILS_STEP_ID,
  completedSteps: [],
});

function normalizeTwitterHandle(value: string): string {
  return value
    .trim()
    .replace(/^https?:\/\/(www\.)?(x|twitter)\.com\//i, "")
    .replace(/^@+/, "")
    .replace(/\/+$/, "")
    .split("/")[0]
    .trim();
}

function normalizeWebsite(value: string): string {
  const trimmed = value.trim();

  if (!trimmed) {
    return "";
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  return `https://${trimmed}`;
}

function normalizeLoadedState(state: Partial<OnboardingState> | undefined): OnboardingState {
  const socialLinks = state?.socialLinks ?? {};

  return {
    ...getInitialState(),
    ...state,
    flowType: DEFAULT_FLOW_TYPE,
    currentStepId: PROJECT_DETAILS_STEP_ID,
    socialLinks: {
      ...socialLinks,
      website: socialLinks.website ?? state?.brandStageDetails?.websiteOrAppLink ?? "",
      twitter: socialLinks.twitter ?? "",
    },
  };
}

export function OnboardingFlow({
  testMode = false,
  editMode = false,
  forcedStepId,
  origin,
  freshFlowType,
}: OnboardingFlowProps) {
  void forcedStepId;
  void freshFlowType;

  const router = useRouter();
  const [hasCheckedProgress, setHasCheckedProgress] = useState(false);
  const [state, setState] = useState<OnboardingState>(getInitialState);
  const [screen, setScreen] = useState<OnboardingScreen>("form");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (testMode) {
      setState(getInitialState());
      setScreen("form");
      setHasCheckedProgress(true);
      return;
    }

    let isCancelled = false;

    const failSafeTimeout = window.setTimeout(() => {
      if (!isCancelled) {
        console.warn("Onboarding progress check timed out; continuing with the project details form.");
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
        if (isCancelled) {
          return;
        }

        setState(normalizeLoadedState(result.data));
      } catch (error) {
        console.error("Failed to fetch user info:", error);
      } finally {
        finalizeProgressCheck();
      }
    };

    void fetchUserInfo();

    return () => {
      isCancelled = true;
      window.clearTimeout(failSafeTimeout);
    };
  }, [testMode]);

  const handleProjectDetailsChange = (value: { twitter: string; website: string }) => {
    setState((previous) => ({
      ...previous,
      socialLinks: {
        ...previous.socialLinks,
        twitter: value.twitter,
        website: value.website,
      },
    }));
  };

  const buildIcpCoverageHref = (handle: string) => {
    const params = new URLSearchParams({
      source: "hackathon",
      handle,
    });

    return `/data-room/target-users?${params.toString()}`;
  };

  const handleComplete = (submittedState: OnboardingState, resolvedHandle?: string) => {
    if (testMode) {
      setState(getInitialState());
      setScreen("form");
      return;
    }

    if (editMode) {
      router.replace(origin || "/settings?tab=general");
    } else {
      router.replace(
        resolvedHandle ? buildIcpCoverageHref(resolvedHandle) : "/data-room/target-users"
      );
    }
  };

  const finalizeProjectDetails = (updatedState: OnboardingState, resolvedHandle?: string) => {
    handleComplete(updatedState, resolvedHandle);
  };

  const handleProjectDetailsContinue = async () => {
    const twitter = normalizeTwitterHandle(state.socialLinks?.twitter ?? "");
    const website = normalizeWebsite(state.socialLinks?.website ?? "");

    if (!twitter || !website || isSubmitting) {
      return;
    }

    const updatedState: OnboardingState = {
      ...state,
      flowType: DEFAULT_FLOW_TYPE,
      currentStepId: PROJECT_DETAILS_STEP_ID,
      completedSteps: [PROJECT_DETAILS_STEP_ID],
      onboardingCompleted: true,
      socialLinks: {
        ...state.socialLinks,
        twitter,
        website,
      },
    };

    setState(updatedState);
    setScreen("analysis");

    try {
      if (!testMode) {
        const result = await upsertUserInfo(updatedState);
        if (!result.success) {
          console.error("Failed to update onboarding project details.");
        }
      }

      submitOnboardingData(updatedState).catch((error) => {
        console.error("Failed to submit onboarding data:", error);
      });
    } catch (error) {
      console.error("Failed to update onboarding project details:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!hasCheckedProgress) {
    return <OnboardingStepLoader />;
  }

  return (
    <div className="onboarding-flow min-h-screen bg-primary-bg">
      <div className="mx-auto flex min-h-screen w-full max-w-[1024px] flex-col px-4 py-8 md:px-6 md:py-10">
        <div className="mx-auto flex w-full max-w-[760px] flex-1 items-center justify-center">
          {screen === "form" ? (
            <ProjectDetailsStep
              title="Tell us about your project"
              description="Share your project's Twitter handle and website so we can set up your profile."
              value={{
                twitter: state.socialLinks?.twitter ?? "",
                website: state.socialLinks?.website ?? "",
              }}
              onChange={handleProjectDetailsChange}
              onContinue={handleProjectDetailsContinue}
              disabled={isSubmitting}
              animateIn={screen === "form"}
            />
          ) : (
            <ProjectDiscoveryChatStep
              twitterHandle={state.socialLinks?.twitter ?? ""}
              website={state.socialLinks?.website ?? ""}
              onComplete={(payload) => {
                finalizeProjectDetails(state, payload?.handle);
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
