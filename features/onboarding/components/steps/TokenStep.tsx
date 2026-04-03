"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { OnboardingHeader } from "../OnboardingHeader";
import { OnboardingStep } from "../../types";
import { ChevronDown, CircleDot, Globe, Network } from "@/components/icons";
import Image from "next/image";
import { chainIcon } from "@/lib/helper";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

export interface TokenData {
    ticker?: string;
    tokenStatus?: string;
    blockchain?: string;
    contractAddress?: string;
    cashtag?: string;
    marketCapBand?: string;
}

interface TokenStepProps {
    title: string;
    subtitle?: string;
    description?: string;
    microcopy?: string;
    tokenDetected?: boolean; // Whether token was detected from API
    detectedToken?: TokenData; // Token data if detected
    value?: TokenData;
    onChange: (value: TokenData) => void;
    onContinue: () => void;
    onBack?: () => void;
    canGoBack?: boolean;
    disabled?: boolean;
    showGreeting?: boolean;
    animateIn?: boolean;
    steps?: OnboardingStep[];
    currentStepId?: string;
    completedSteps?: string[];
    onStepClick?: (stepId: string) => void;
}

const TOKEN_STATUS_OPTIONS = [
    { value: "pre-tge", label: "Pre TGE" },
    { value: "post-tge", label: "Post TGE" },
    { value: "no-token", label: "No token planned" },
];

const BLOCKCHAIN_OPTIONS = [
    { value: "solana", label: "Solana" },
    { value: "ethereum", label: "Ethereum" },
    { value: "base", label: "Base" },
    // { value: "polygon", label: "Polygon" },
];

const MARKET_CAP_OPTIONS = [
    { value: "under-1m", label: "Under $1M" },
    { value: "1m-10m", label: "$1M - $10M" },
    { value: "10m-100m", label: "$10M - $100M" },
    { value: "100m-plus", label: "$100M+" },
];

export function TokenStep({
    title,
    subtitle,
    description,
    microcopy,
    tokenDetected = false,
    detectedToken,
    value = {},
    onChange,
    onContinue,
    onBack,
    canGoBack = false,
    disabled,
    showGreeting = true,
    animateIn = true,
    steps,
    currentStepId,
    completedSteps,
    onStepClick,
}: TokenStepProps) {
    // Use detected token data if available, otherwise use value
    const tokenData: TokenData = tokenDetected && detectedToken
        ? { ...detectedToken, ...value } // Allow overriding detected values
        : value;

    const handleFieldChange = (field: keyof TokenData, newValue: string) => {
        onChange({
            ...tokenData,
            [field]: newValue,
        });
    };

    const handleTokenStatusChange = (val: string) => {
        if (val !== "post-tge") {
            onChange({
                ...tokenData,
                tokenStatus: val,
                blockchain: undefined,
                marketCapBand: undefined,
            });
            return;
        }

        onChange({
            ...tokenData,
            tokenStatus: val,
        });
    };

    const showCashtag =
        tokenData.tokenStatus === "pre-tge" || tokenData.tokenStatus === "post-tge";
    const showChainAndMarketCapAndContract = tokenData.tokenStatus === "post-tge";
    const isPostTgeComplete =
        (tokenData.cashtag || "").trim().length > 0 &&
        !!tokenData.blockchain &&
        !!tokenData.marketCapBand &&
        (tokenData.contractAddress || "").trim().length > 0;
    const canContinue =
        tokenData.tokenStatus === "pre-tge" ||
        tokenData.tokenStatus === "no-token" ||
        (tokenData.tokenStatus === "post-tge" && isPostTgeComplete);

    return (
        <div className="w-full">
            {/* Header */}
            {showGreeting && (
                <OnboardingHeader
                    steps={steps}
                    currentStepId={currentStepId}
                    completedSteps={completedSteps}
                    onStepClick={onStepClick}
                />
            )}

            <div
                className={cn(
                    "mx-auto w-full max-w-[760px] px-2 pb-4 transition-all duration-500 ease-out md:px-4",
                    animateIn
                        ? "translate-y-0 opacity-100"
                        : "translate-y-full opacity-0"
                )}
            >
                {/* Title */}
                <div className="mb-6 text-center">
                    <h1 className="onboarding-question mb-2">
                        {title}
                    </h1>
                    {subtitle && (
                        <p className="onboarding-subtitle">
                            {subtitle}
                        </p>
                    )}
                    {description && (
                        <p className="onboarding-thinking-text mx-auto mt-3 max-w-[620px]">
                            {description}
                        </p>
                    )}
                </div>

                {/* Content */}
                <div className="flex-1 flex flex-col justify-between">
                    <div className="space-y-1.5">

                        {/* Token launch status */}
                        <div className="flex items-center justify-between gap-3 border-b border-subtle-border pb-1.5">
                            <div className="flex items-center gap-2">
                                <Globe className="w-4 h-4 text-secondary-text flex-shrink-0" />
                                <label className="text-sm font-medium text-secondary-text whitespace-nowrap">
                                    Token launch status
                                </label>
                            </div>
                            <Select
                                value={tokenData.tokenStatus || ""}
                                onValueChange={handleTokenStatusChange}
                                disabled={disabled}
                            >
                                <SelectTrigger className="h-8 rounded-full bg-subtle-border border-none hover:bg-primary-border  px-4 w-auto min-w-[120px]">
                                    <SelectValue placeholder="Select status" />
                                    <ChevronDown className="h-4 w-4 ml-2 opacity-50" />
                                </SelectTrigger>
                                <SelectContent>
                                    {TOKEN_STATUS_OPTIONS.map((option) => (
                                        <SelectItem key={option.value} value={option.value}>
                                            {option.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Cashtag */}
                        {showCashtag && (
                            <div className="flex items-center justify-between gap-3 border-b border-subtle-border pb-1.5">
                                <div className="flex items-center gap-2">
                                    <CircleDot className="w-4 h-4 text-secondary-text flex-shrink-0" />
                                    <label className="text-sm font-medium text-secondary-text whitespace-nowrap">
                                        Cashtag
                                    </label>
                                </div>
                                <Input
                                    type="text"
                                    placeholder="$TOKEN"
                                    value={tokenData.cashtag || ""}
                                    onChange={(e) => handleFieldChange("cashtag", e.target.value)}
                                    className="h-8 text-base w-auto min-w-[150px]"
                                    disabled={disabled}
                                />
                            </div>
                        )}

                        {/* Chain + Market cap - ONLY when Post TGE */}
                        {showChainAndMarketCapAndContract && (
                            <>
                                <div className="flex items-center justify-between gap-3 border-b border-subtle-border pb-1.5">
                                    <div className="flex items-center gap-2">
                                        <Network className="w-4 h-4 text-secondary-text flex-shrink-0" />
                                        <label className="text-sm font-medium text-secondary-text whitespace-nowrap">
                                            Blockchain
                                        </label>
                                    </div>
                                    <Select
                                        value={tokenData.blockchain || ""}
                                        onValueChange={(val) => handleFieldChange("blockchain", val)}
                                        disabled={disabled}
                                    >
                                        <SelectTrigger className="h-8 rounded-full bg-subtle-border border-none hover:bg-primary-border px-4 w-auto min-w-[120px]">
                                            <div className="flex items-center gap-2">
                                                <SelectValue placeholder="Select blockchain" />
                                            </div>
                                            <ChevronDown className="h-4 w-4 ml-2 opacity-50" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {BLOCKCHAIN_OPTIONS.map((option) => (
                                                <SelectItem key={option.value} value={option.value}>
                                                    <div className="flex items-center gap-2">
                                                        <Image
                                                            src={chainIcon(option.value)}
                                                            alt={option.label}
                                                            width={16}
                                                            height={16}
                                                            className="rounded-full flex-shrink-0"
                                                        />
                                                        <span>{option.label}</span>
                                                    </div>
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="flex items-center justify-between gap-3 border-b border-subtle-border pb-1.5">
                                    <div className="flex items-center gap-2">
                                        <Globe className="w-4 h-4 text-secondary-text flex-shrink-0" />
                                        <label className="text-sm font-medium text-secondary-text whitespace-nowrap">
                                            Market cap
                                        </label>
                                    </div>
                                    <Select
                                        value={tokenData.marketCapBand || ""}
                                        onValueChange={(val) => handleFieldChange("marketCapBand", val)}
                                        disabled={disabled}
                                    >
                                        <SelectTrigger className="h-8 rounded-full bg-subtle-border border-none hover:bg-primary-border px-4 w-auto min-w-[120px]">
                                            <SelectValue placeholder="Select range" />
                                            <ChevronDown className="h-4 w-4 ml-2 opacity-50" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {MARKET_CAP_OPTIONS.map((option) => (
                                                <SelectItem key={option.value} value={option.value}>
                                                    {option.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* Contract address */}
                                <div className="flex items-center justify-between gap-3 border-b border-subtle-border pb-1.5">
                                    <div className="flex items-center gap-2">
                                        <Globe className="w-4 h-4 text-secondary-text flex-shrink-0" />
                                        <label className="text-sm font-medium text-secondary-text whitespace-nowrap">
                                            Contract address
                                        </label>
                                    </div>
                                    <Input
                                        type="text"
                                        placeholder="Enter contract address"
                                        value={tokenData.contractAddress || ""}
                                        onChange={(e) => handleFieldChange("contractAddress", e.target.value)}
                                        className="h-8 text-base w-auto min-w-[150px]"
                                        disabled={disabled}
                                    />
                                </div>
                            </>
                        )}




                    </div>

                    {microcopy && (
                        <p className="mt-4 text-center text-xs text-tertiary-text">{microcopy}</p>
                    )}

                    {/* Continue button */}
                    <div className="flex justify-center gap-3 pt-4">
                        <Button
                            onClick={onBack}
                            disabled={disabled || !canGoBack}
                            variant="primary"
                            className="onboarding-btn onboarding-btn-primary"
                        >
                            Back
                        </Button>
                        <Button
                            onClick={onContinue}
                            disabled={disabled || !canContinue}
                            variant="primary"
                            className="onboarding-btn onboarding-btn-primary"
                        >
                            Continue
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
