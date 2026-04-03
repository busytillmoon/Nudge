"use client";

import { Button } from "@/components/ui/button";
import { useTwitterDatabaseSync } from "@/hooks/useTwitterDatabaseSync";
import Image from "next/image";
import { getScore } from "../../api";
import { useEffect, useState, useCallback } from "react";
import { Zap } from "@/components/icons";
import { OnboardingHeader } from "../OnboardingHeader";
import { formatNumber } from "@/lib/utils";
import { useUser } from "@/lib/auth/context/user-context";
import { APP_URL } from "@/lib/constants";
import { OnboardingStep } from "../../types";

interface ScoreGeneratedStepProps {
    title?: string;
    subtitle?: string;
    description?: string;
    score?: number;
    maxScore?: number;
    onContinue?: () => void;
    onShare?: () => void;
    disabled?: boolean;
    // Legacy props - kept for backward compatibility but not used
    steps?: OnboardingStep[];
    currentStepId?: string;
    completedSteps?: string[];
    onStepClick?: (stepId: string) => void;
}

// Profile Image Component
function ProfileImage() {
    const { getProfileImage, getDisplayName } = useTwitterDatabaseSync();

    return (
        <div className="relative w-32 h-32 rounded-full overflow-hidden mx-auto">
            <Image
                src={getProfileImage()}
                alt={getDisplayName()}
                width={126}
                height={126}
                className="w-full h-full object-cover"
                onError={(e) => {
                    e.currentTarget.src = "/placeholder.svg?height=96&width=96";
                }}
            />
        </div>
    );
}

export function ScoreGeneratedStep({
    title,
    subtitle,
    description,
    score: propScore,
    maxScore = 100,
    onContinue,
    onShare,
    disabled,
    steps,
    currentStepId,
    completedSteps,
    onStepClick,
}: ScoreGeneratedStepProps) {
    const [apiScore, setApiScore] = useState<number | undefined>(undefined);
    const { user } = useUser();

    // Fetch score from API
    useEffect(() => {
        const currentScore = getScore();
        setApiScore(currentScore);
    }, []);

    // Use API score if available, otherwise fall back to prop
    const score = apiScore !== undefined ? apiScore : (propScore ?? 64);

    // Handler for sharing score on 𝕏 with OG image
    const handleShareOnX = useCallback(async () => {
        const referralCode: string | undefined = user?.referral_code || undefined;

        // Use APP_URL to ensure absolute URL for OG image (important for X's crawler)
        const ogImageUrl = referralCode
            ? `${APP_URL}/api/og?referral_code=${encodeURIComponent(referralCode)}`
            : `${APP_URL}/api/og`;

        // Copy OG image to clipboard first
        if (
            typeof window !== "undefined" &&
            "clipboard" in navigator &&
            typeof window.ClipboardItem !== "undefined"
        ) {
            try {
                // Fetch the OG image
                const res = await fetch(ogImageUrl, {
                    method: "GET",
                    headers: {
                        "Accept": "image/png,image/jpeg,image/webp,*/*",
                    },
                });

                if (res.ok) {
                    const blob = await res.blob();
                    const data = new window.ClipboardItem({ [blob.type]: blob });
                    await navigator.clipboard.write([data]);
                } else {
                    throw new Error(`Failed to fetch image: ${res.status}`);
                }
            } catch (err) {
                console.warn("Failed to copy OG image to clipboard", err);
            }
        }

        // Small delay to ensure image is copied before opening X
        await new Promise((resolve) => setTimeout(resolve, 300));

        const referralUrl = referralCode
            ? `${APP_URL}?referral_code=${encodeURIComponent(referralCode)}`
            : undefined;

        const tweetText = referralUrl
            ? `I just got a Dopamyn score of ${formatNumber(score)}/${maxScore}! 🎉\n\nJoin me on @dopamyn_fun and turn your Web3 influence into rewards: ${referralUrl}`
            : `I just got a Dopamyn score of ${formatNumber(score)}/${maxScore}! 🎉\n\nJoin me on @dopamyn_fun and turn your Web3 influence into rewards!`;

        // Open X in a new tab with the tweet text
        const url = `https://x.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
        if (typeof window !== "undefined") {
            window.open(url, "_blank", "noopener,noreferrer");
        }

        // Call the onShare callback if provided
        if (onShare) {
            onShare();
        }
    }, [score, maxScore, user?.referral_code, onShare]);

    return (
        <div className="w-full flex-1 flex flex-col">
            {/* Header */}
            <OnboardingHeader
                steps={steps}
                currentStepId={currentStepId}
                completedSteps={completedSteps}
                onStepClick={onStepClick}
            />

            <div className="flex-1 flex items-center justify-center p-4 pt-0">
                <div className=" rounded-xl w-full">
                    {/* Circular Avatar */}
                    <div className="mb-6">
                        <ProfileImage />
                    </div>

                    {/* Score Text */}
                    <div className="text-center mb-4">
                        <h1 className="onboarding-question mb-1">
                            {title || "Your Dopamine score"}
                        </h1>
                        <p className="text-[48px] leading-none font-heading font-semibold tabular-nums text-red mb-2">
                            {formatNumber(score)}/{maxScore}
                        </p>
                        {subtitle && (
                            <p className="onboarding-subtitle mb-2">
                                {subtitle}
                            </p>
                        )}
                        <p className="onboarding-thinking-text">
                            {description || "This score reflects your visibility, engagement quality, and growth readiness on 𝕏."}
                        </p>
                    </div>

                    {/* Buttons */}
                    <div className="flex w-full max-w-[420px] mx-auto flex-col justify-center items-center gap-3 mt-8">
                        <Button
                            onClick={onContinue}
                            disabled={disabled}
                            variant="primary"
                            className="onboarding-btn onboarding-btn-primary w-full"
                        >
                            Enter my dashboard
                        </Button>
                        <Button
                            onClick={handleShareOnX}
                            disabled={disabled}
                            variant="secondary"
                            className="onboarding-btn onboarding-btn-secondary w-full"
                        >
                            Share on 𝕏 and earn <Zap className="w-4 h-4" /> 100
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
