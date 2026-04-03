"use client";

import { useCallback, useEffect, useState, useRef } from "react";
import { EngagementSummary, FlowType, ProfileAnalysisResult } from "../types";
import { getUserInfo } from "../api";
import {
  Loader2,
  Users,
  Activity,
  Zap,
  Network,
  Circle,
  CheckCircle2,
  Building2,
  UserRoundIcon,
} from "@/components/icons";
import { cn, formatNumber } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Task, TaskContent, TaskItem, TaskTrigger } from "@/components/ai-elements/task";
import { useTwitterDatabaseSync } from "@/hooks/useTwitterDatabaseSync";
import { getClerkToken } from "@/lib/auth/clerk-token";

type MetricStatus = "pending" | "loading" | "completed" | "not_found";

const STEP_DURATION_MS = 800;
const TIMEOUT_MS = 10000;

interface EntryScreenProps {
  onFlowSelect: (flowType: FlowType) => void;
}

interface MetricConfig {
  id: string;
  label: string;
  icon: React.ReactNode;
  getValue: (engagement?: EngagementSummary) => string;
}

function getEngagementLabel(ratio?: number): string {
  if (ratio === undefined || ratio === null) return "—";
  if (ratio >= 0.05) return "High";
  if (ratio >= 0.02) return "Moderate";
  if (ratio >= 0.01) return "Growing";
  return "Early";
}

function getPostingLabel(frequency?: number): string {
  if (frequency === undefined || frequency === null) return "—";
  if (frequency >= 14) return "Very Active";
  if (frequency >= 7) return "Active";
  if (frequency >= 3) return "Regular";
  return "Occasional";
}

function getNetworkLabel(smartFollowers?: number): string {
  if (smartFollowers === undefined || smartFollowers === null) return "—";
  if (smartFollowers >= 500) return "Deep";
  if (smartFollowers >= 100) return "Strong";
  if (smartFollowers >= 25) return "Growing";
  return "Emerging";
}

const METRIC_CONFIGS: MetricConfig[] = [
  {
    id: "followers",
    label: "Followers",
    icon: <Users className="w-4 h-4 text-secondary-text" />,
    getValue: (e) =>
      e?.followers_count != null ? formatNumber(e.followers_count) : "—",
  },
  {
    id: "posting",
    label: "Posting consistency",
    icon: <Activity className="w-4 h-4 text-secondary-text" />,
    getValue: (e) => getPostingLabel(e?.posting_frequency_7d),
  },
  {
    id: "engagement",
    label: "Engagement level",
    icon: <Zap className="w-4 h-4 text-secondary-text" />,
    getValue: (e) => getEngagementLabel(e?.engagement_ratio_7d),
  },
  {
    id: "network",
    label: "Network depth",
    icon: <Network className="w-4 h-4 text-secondary-text" />,
    getValue: (e) => getNetworkLabel(e?.smart_followers_count),
  },
];

function getStatusIcon(status: MetricStatus) {
  switch (status) {
    case "loading":
      return (
        <Loader2 className="w-4 h-4 text-red animate-spin flex-shrink-0" />
      );
    case "completed":
    case "not_found":
      return (
        <CheckCircle2 className="w-4 h-4 text-green flex-shrink-0" />
      );
    case "pending":
    default:
      return (
        <Circle className="w-4 h-4 text-tertiary-text flex-shrink-0" />
      );
  }
}

function getDisplayValue(
  status: MetricStatus,
  engagement: EngagementSummary | undefined,
  getValue: (e?: EngagementSummary) => string
): string {
  switch (status) {
    case "loading":
      return "Calculating...";
    case "not_found":
      return "Not found";
    case "completed":
    case "pending":
    default:
      return getValue(engagement);
  }
}

export function EntryScreen({ onFlowSelect }: EntryScreenProps) {
  const [engagement, setEngagement] = useState<EngagementSummary | undefined>();
  const [apiResult, setApiResult] = useState<ProfileAnalysisResult>({});
  const [metricStatuses, setMetricStatuses] = useState<MetricStatus[]>(
    () => METRIC_CONFIGS.map(() => "pending" as MetricStatus)
  );
  const [isAnalyzingComplete, setIsAnalyzingComplete] = useState(false);
  const [showFlowSelectionStep, setShowFlowSelectionStep] = useState(false);
  const [selectedFlowType, setSelectedFlowType] = useState<FlowType>("individual");
  const apiCallStartedRef = useRef(false);
  const stepIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { getTwitterHandle } =
    useTwitterDatabaseSync();

  const triggerFollowerAnalysis = useCallback(async () => {
    try {
      const handle = getTwitterHandle();
      if (!handle) return;
      const token = await getClerkToken();
      if (!token) return;

      fetch(`/api/user/analytics/followers/${handle}/analyze`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      }).catch(() => {});
    } catch {
      // Silently fail
    }
  }, [getTwitterHandle]);

  // API fetch on mount
  useEffect(() => {
    if (apiCallStartedRef.current) return;
    apiCallStartedRef.current = true;

    const fetchData = async () => {
      try {
        const response = await getUserInfo();
        const stateData = response.data || {};

        let engagementData: EngagementSummary | undefined;
        if (response.apiResponse?.data?.engagement_summary) {
          engagementData = response.apiResponse.data.engagement_summary;
        } else if (response.apiResponse?.data?.curated_data?.twitter_profile) {
          const tp = response.apiResponse.data.curated_data.twitter_profile;
          engagementData = {
            followers_count: tp.followers_count,
          };
        }
        setEngagement(engagementData);

        const role = stateData.roles?.[0] || stateData.role;
        const inferredRole =
          role && ["project", "founder", "creator", "agency"].includes(role)
            ? (role as "project" | "founder" | "creator" | "agency")
            : undefined;

        setApiResult({
          engagementSummary: engagementData,
          inferredRole,
          inferredInterests: stateData.interests,
          inferredCategories: stateData.narratives,
        });

        if (!response.apiResponse?.data?.engagement_summary) {
          triggerFollowerAnalysis();
        }
      } catch (error) {
        console.error("Entry screen fetch failed:", error);
        setApiResult({});
      }
    };

    fetchData();
  }, [triggerFollowerAnalysis]);

  // Progressive metric flow + timeout
  useEffect(() => {
    const forceCompleteDueToTimeout = () => {
      setMetricStatuses((prev) =>
        prev.map((s) =>
          s === "loading" || s === "pending" ? "not_found" : s
        )
      );
      setIsAnalyzingComplete(true);
      if (stepIntervalRef.current) {
        clearInterval(stepIntervalRef.current);
        stepIntervalRef.current = null;
      }
    };

    // 10-second timeout
    timeoutRef.current = setTimeout(forceCompleteDueToTimeout, TIMEOUT_MS);

    // Start first metric immediately
    setMetricStatuses((prev) => {
      const updated = [...prev];
      if (updated[0] === "pending") updated[0] = "loading";
      return updated;
    });

    const stepInterval = setInterval(() => {
      setMetricStatuses((prev) => {
        const updated = [...prev];
        const loadingIndex = updated.findIndex((s) => s === "loading");

        if (loadingIndex >= 0) {
          updated[loadingIndex] = "completed";

          if (loadingIndex < updated.length - 1) {
            updated[loadingIndex + 1] = "loading";
          }
        }

        return updated;
      });
    }, STEP_DURATION_MS);
    stepIntervalRef.current = stepInterval;

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      if (stepIntervalRef.current) {
        clearInterval(stepIntervalRef.current);
        stepIntervalRef.current = null;
      }
    };
  }, []);

  // Check when all metrics complete and show CTAs
  useEffect(() => {
    const allDone = metricStatuses.every(
      (s) => s === "completed" || s === "not_found"
    );
    if (allDone && !isAnalyzingComplete) {
      setIsAnalyzingComplete(true);
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      if (stepIntervalRef.current) {
        clearInterval(stepIntervalRef.current);
        stepIntervalRef.current = null;
      }
    }
  }, [metricStatuses, isAnalyzingComplete]);

  const handleFlowSelect = (flowType: FlowType) => {
    onFlowSelect(flowType);
  };

  const isBrandRecommended = Boolean(
    apiResult.inferredRole &&
    ["project", "agency"].includes(apiResult.inferredRole)
  );

  useEffect(() => {
    if (showFlowSelectionStep) {
      setSelectedFlowType(isBrandRecommended ? "brand" : "individual");
    }
  }, [showFlowSelectionStep, isBrandRecommended]);

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-56px)] bg-primary-bg px-4">
      <div className="w-full max-w-[760px]">
        {!showFlowSelectionStep ? (
          <div className="mx-auto flex w-full max-w-[640px] flex-col items-center">
            <Task className="w-full" defaultOpen={true}>
              <TaskTrigger title="Scanning your 𝕏 profile..." />
              <TaskContent>
                <p className="onboarding-thinking-text mx-auto mb-4 max-w-[560px] text-center">
                  We use these signals to personalize your experience from the start.
                </p>
                <div className="space-y-3">
                  {METRIC_CONFIGS.map((config, index) => {
                    const status = metricStatuses[index] ?? "pending";
                    const displayValue = getDisplayValue(
                      status,
                      engagement,
                      config.getValue
                    );
                    return (
                      <div
                        key={config.id}
                        className={cn(
                          "flex items-center justify-center gap-3 transition-all duration-300",
                          status === "pending" && "opacity-50"
                        )}
                        style={{ animationDelay: `${index * 100}ms` }}
                      >
                        {getStatusIcon(status)}
                        <TaskItem
                          className={cn(
                            "transition-colors flex items-center gap-2 text-center",
                            status === "loading" && "text-red font-medium",
                            (status === "completed" || status === "not_found") &&
                              "text-secondary-text",
                            status === "pending" && "text-tertiary-text"
                          )}
                        >
                          {config.icon}
                          {config.label}: {displayValue}
                        </TaskItem>
                      </div>
                    );
                  })}
                </div>
              </TaskContent>
            </Task>

            {isAnalyzingComplete && (
              <div className="mt-8 flex flex-col items-center gap-3 animate-in fade-in-0 duration-300">
                <Button
                  onClick={() => setShowFlowSelectionStep(true)}
                  variant="default"
                  className="w-[260px] rounded-full"
                >
                  Continue
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="mx-auto w-full max-w-[640px] animate-in fade-in-0 duration-300">
            <div className="mb-6 text-center">
              <h1 className="onboarding-question mb-2">Tell us about yourself</h1>
              <p className="onboarding-subtitle">
                This takes under a minute and customizes everything you see on Dopamyn.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setSelectedFlowType("individual")}
                aria-pressed={selectedFlowType === "individual"}
                className={cn(
                  "relative overflow-hidden rounded-2xl border bg-secondary-bg text-left transition-all",
                  selectedFlowType === "individual"
                    ? "border-red ring-2 ring-primary-border"
                    : "border-subtle-border hover:border-primary-border"
                )}
              >
                {!isBrandRecommended && (
                  <span className="absolute right-3 top-3 rounded-full bg-red px-2 py-1 text-2xs font-medium text-inverse-text">
                    Recommended
                  </span>
                )}
                <div className="grid h-36 place-items-center border-b border-subtle-border">
                  <UserRoundIcon
                    className={cn(
                      "h-14 w-14 text-primary-text transition-opacity duration-200",
                      selectedFlowType === "individual" ? "opacity-95" : "opacity-35"
                    )}
                  />
                </div>
                <div className="p-4">
                  <p className="text-base font-semibold text-primary-text">Individual</p>
                  <p className="text-sm text-secondary-text mt-0.5">Creator, trader, investor, contributor</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedFlowType("brand")}
                aria-pressed={selectedFlowType === "brand"}
                className={cn(
                  "relative overflow-hidden rounded-2xl border bg-secondary-bg text-left transition-all",
                  selectedFlowType === "brand"
                    ? "border-red ring-2 ring-primary-border"
                    : "border-subtle-border hover:border-primary-border"
                )}
              >
                {isBrandRecommended && (
                  <span className="absolute right-3 top-3 rounded-full bg-red px-2 py-1 text-2xs font-medium text-inverse-text">
                    Recommended
                  </span>
                )}
                <div className="grid h-36 place-items-center border-b border-subtle-border">
                  <Building2
                    className={cn(
                      "h-14 w-14 text-primary-text transition-opacity duration-200",
                      selectedFlowType === "brand" ? "opacity-95" : "opacity-35"
                    )}
                  />
                </div>
                <div className="p-4">
                  <p className="text-base font-semibold text-primary-text">Brand / Project</p>
                  <p className="text-sm text-secondary-text mt-0.5">Team, DAO, community, or agency</p>
                </div>
              </button>
            </div>

            <div className="mt-6 flex justify-center">
              <Button
                onClick={() => handleFlowSelect(selectedFlowType)}
                className="w-full max-w-[320px] rounded-full"
              >
                {selectedFlowType === "individual" ? "Continue as Individual" : "Continue as Brand"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
