"use client";

import {
    Task,
    TaskContent,
    TaskItem,
    TaskTrigger,
} from "@/components/ai-elements/task";
import { useEffect, useState, ReactNode } from "react";
import { Loader2, CheckCircle2, Circle } from "@/components/icons";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { StepIllustration } from "../StepIllustration";

type StepStatus = "pending" | "loading" | "completed";

export interface AnalysisStep {
    id: string;
    label: string | ReactNode;
    status: StepStatus;
}

interface AnalyzingStepProps {
    title?: string;
    headerTitle?: string; // Header title to show on top (typically the next step's title)
    steps: Omit<AnalysisStep, "status">[];
    onComplete: () => void;
    duration?: number; // Duration per step in milliseconds
}

export function AnalyzingStep({
    title = "Analyzing your account type...",
    steps: initialSteps,
    onComplete,
    duration = 1000,
}: AnalyzingStepProps) {
    const [steps, setSteps] = useState<AnalysisStep[]>(
        initialSteps.map((step) => ({ ...step, status: "pending" as StepStatus }))
    );
    const [isComplete, setIsComplete] = useState(false);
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
                    }
                }

                return updated;
            });
        }, duration);

        return () => clearInterval(stepInterval);
    }, [isComplete, duration]);

    // Call onComplete when all steps are completed
    useEffect(() => {
        const allCompleted = steps.every((step) => step.status === "completed");
        if (allCompleted && !isComplete) {
            setIsComplete(true);
            // Call onComplete after a brief delay for smooth transition
            setTimeout(() => {
                onComplete();
            }, 500);
        }
    }, [steps, isComplete, onComplete]);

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

    return (
        <div className="w-full flex-1 flex flex-col">
            {/* User Header */}
            {/* <div className="flex items-center gap-2 p-4 mb-4 border-b border-card-border">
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
            </div> */}
            {/* Title */}
            {/* {headerTitle && <div className="mb-4">
                <h2 className="text-base md:text-lg text-secondary-text px-4 md:px-6">
                    {headerTitle}
                </h2>
            </div>} */}
            <Task className="w-full flex-1 p-4 md:p-6" defaultOpen={true}>
                <StepIllustration stepId="entry" />
                <TaskTrigger title={title} />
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
    );
}
