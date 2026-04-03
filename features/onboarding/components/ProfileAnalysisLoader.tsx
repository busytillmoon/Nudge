"use client";

import {
  Task,
  TaskContent,
  TaskItem,
  TaskTrigger,
} from "@/components/ai-elements/task";
import { useEffect, useState, useRef, ReactNode } from "react";
import { ProfileAnalysisResult } from "../types";
import { getUserInfo } from "../api";
import { Loader2, CheckCircle2, Circle, FileText, Link2, Users, File, Sparkles } from "@/components/icons";
import { cn } from "@/lib/utils";
import { XIcon } from "@/public/icons/XIcon";
import { Button } from "@/components/ui/button";
import { useTwitterDatabaseSync } from "@/hooks/useTwitterDatabaseSync";
import Image from "next/image";
import { OnboardingGreeting } from "./OnboardingHeader";
import { useTheme } from "next-themes";
import dynamic from "next/dynamic";
const GridDistortion = dynamic(() => import("@/components/GridDistortion"), { ssr: false });

interface ProfileAnalysisLoaderProps {
  onComplete: (result: ProfileAnalysisResult) => void;
}

type StepStatus = "pending" | "loading" | "completed";

interface AnalysisStep {
  id: string;
  label: string | ReactNode;
  status: StepStatus;
}

const analysisSteps: AnalysisStep[] = [
  {
    id: "bio",
    label: (
      <>
        <span className="text-secondary-text text-sm font-medium">Fetching data</span>
        <FileText className="w-4 h-4" /> bio
        <XIcon className="w-4 h-4" /> social links

      </>
    ),
    status: "pending"
  },
  {
    id: "followers",
    label: (
      <>
        <span className="text-secondary-text text-sm font-medium">Running scans</span>
        <Users className="w-4 h-4" /> followers
        <File className="w-4 h-4" /> recent posts

      </>
    ),
    status: "pending"
  },

  {
    id: "proposing",
    label: (
      <>
        <span className="text-secondary-text text-sm font-medium">Final review</span>
        <Sparkles className="w-4 h-4" /> Proposing options...
      </>
    ),
    status: "pending"
  },
];

export function ProfileAnalysisLoader({
  onComplete,
}: ProfileAnalysisLoaderProps) {
  const [steps, setSteps] = useState<AnalysisStep[]>(analysisSteps);
  const [isComplete, setIsComplete] = useState(false);
  const [apiResult, setApiResult] = useState<ProfileAnalysisResult | null>(null);
  const apiCallStartedRef = useRef(false);
  const { getProfileImage, getDisplayName } = useTwitterDatabaseSync();
  const { theme, resolvedTheme } = useTheme();

  // Progressively update step statuses
  useEffect(() => {
    if (isComplete) return;

    // Start first step immediately
    setSteps((prev) => {
      const updated = [...prev];
      if (updated[0]?.status === "pending") {
        updated[0] = { ...updated[0], status: "loading" };
      }
      return updated;
    });

    const stepInterval = setInterval(() => {
      setSteps((prev) => {
        const updated = [...prev];
        const currentIndex = updated.findIndex(
          (step) => step.status === "loading"
        );

        if (currentIndex >= 0) {
          // Mark current step as completed
          updated[currentIndex] = {
            ...updated[currentIndex],
            status: "completed",
          };

          // Start next step if available
          if (currentIndex < updated.length - 1) {
            updated[currentIndex + 1] = {
              ...updated[currentIndex + 1],
              status: "loading",
            };

            // If this is the last step starting, trigger API call immediately
            if (currentIndex + 1 === updated.length - 1 && !apiCallStartedRef.current) {
              apiCallStartedRef.current = true;
              // Start API call in parallel - don't wait for it
              getUserInfo()
                .then((response) => {
                  // Transform getUserInfo response to ProfileAnalysisResult format
                  const stateData = response.data || {};
                  const role = stateData.roles?.[0] || stateData.role;
                  // Filter role to match ProfileAnalysisResult type (exclude "marketeer" and "kol")
                  const inferredRole = role && ["project", "founder", "creator", "agency"].includes(role)
                    ? role as "project" | "founder" | "creator" | "agency"
                    : undefined;
                  const result: ProfileAnalysisResult = {
                    inferredRole,
                    inferredInterests: stateData.interests,
                    inferredCategories: stateData.narratives,
                  };
                  setApiResult(result);
                })
                .catch((error) => {
                  console.error("Profile analysis failed:", error);
                  setApiResult({});
                });
            }
          }
        }

        return updated;
      });
    }, 1000);

    return () => clearInterval(stepInterval);
  }, [isComplete]);

  // Call onComplete when all steps are completed and API result is ready
  useEffect(() => {
    const allCompleted = steps.every((step) => step.status === "completed");
    if (allCompleted && !isComplete && apiResult !== null) {
      setIsComplete(true);
      // Use the cached result from the API call that started earlier
      onComplete(apiResult);
    }
  }, [steps, isComplete, apiResult, onComplete]);

  const getStepStatusIcon = (status: StepStatus) => {
    switch (status) {
      case "loading":
        return (
          <Loader2 className="w-4 h-4 text-red animate-spin flex-shrink-0" />
        );
      case "completed":
        return (
          <CheckCircle2 className="w-4 h-4 text-green flex-shrink-0" />
        );
      case "pending":
      default:
        return (
          <Circle className="w-4 h-4 text-tertiary-text flex-shrink-0" />
        );
    }
  };
  const pixelBlastColor = resolvedTheme === 'dark' ? '#ffffff' : resolvedTheme === 'light' ? '#1a202c' : '#1a202c';

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-56px)] bg-primary-bg ">
      {/* <div className="opacity-60" style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', zIndex: 0, pointerEvents: 'none' }}>
        <GridDistortion
          imageSrc="/gridbg.png"
          grid={15}
          mouse={0.1}
          strength={0.15}
          relaxation={0.9}
        />
      </div> */}
      <div className="bg-secondary-bg border border-card-border rounded-2xl max-w-md w-full mx-4 shadow-lg min-h-[440px] flex flex-col relative">
        {/* User Header */}
        <div className="flex items-center gap-2 p-4 mb-4 border-b border-card-border">
          <div className="relative w-5 h-5 rounded-full overflow-hidden flex-shrink-0">
            <Image
              src={getProfileImage()}
              alt={getDisplayName()}
              width={20}
              height={20}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.src = "/placeholder.svg?height=40&width=40";
              }}
            />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-primary-text truncate">
              {getDisplayName()}
            </p>
          </div>
        </div>

        <OnboardingGreeting />

        <Task className="w-full flex-1 p-4 md:p-6" defaultOpen={true}>
          <TaskTrigger title="Analyzing your account type..." />
          <TaskContent>
            <div className="space-y-3">
              {steps.map((step, index) => (
                <div
                  key={step.id}
                  className={cn(
                    "flex items-center gap-3 transition-all duration-300",
                    step.status === "pending" && "opacity-50"
                  )}
                  style={{
                    animationDelay: `${index * 100}ms`,
                  }}
                >
                  {getStepStatusIcon(step.status)}
                  <TaskItem
                    className={cn(
                      "transition-colors flex items-center gap-2",
                      step.status === "loading" && "text-red font-medium",
                      step.status === "completed" && "text-secondary-text",
                      step.status === "pending" && "text-tertiary-text"
                    )}
                  >
                    {step.label}
                  </TaskItem>
                </div>
              ))}
            </div>
          </TaskContent>
        </Task>
        <div className="flex justify-end mt-auto p-4">
          <Button disabled variant="primary" className="onboarding-btn onboarding-btn-primary">
            Continue
          </Button>
        </div>
      </div>
    </div>
  );
}
