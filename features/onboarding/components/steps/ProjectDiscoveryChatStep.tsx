"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Reasoning, ReasoningContent, ReasoningTrigger } from "@/components/ai-elements/reasoning";
import { useToast } from "@/hooks/use-toast";
import { generateIcp, getIcpDirectoryFilters, getIcpJobStatus } from "../../api";
import { saveHackathonIcpSession, updateHackathonDirectoryFilters } from "../../icp-session";
import { OnboardingHeader } from "../OnboardingHeader";
import { ProjectDiscoveryOutreachFlow } from "./ProjectDiscoveryOutreachFlow";

interface ProjectDiscoveryChatStepProps {
  twitterHandle: string;
  website: string;
  onComplete: (payload?: { handle?: string }) => void;
}

type StepStatus = "pending" | "loading" | "completed";
type IcpJobState = "starting" | "queued" | "running" | "completed" | "failed";
type IcpData = Record<string, any>;
type DirectoryFilters =
  | { status: "idle" }
  | { status: "pending"; message?: string }
  | { status: "ready"; bioSearchQuery: string; accountCount: number; source?: string }
  | { status: "error"; message: string };

const USER_MESSAGE_DELAY_MS = 260;
const ANALYSIS_BLOCK_DELAY_MS = 720;
const STEP_DURATION_MS = 850;
const RESPONSE_DELAY_MS = 500;

function text(value: unknown) {
  return typeof value === "string" && value.trim() && value.trim() !== "..." ? value.trim() : null;
}

function list(value: unknown) {
  return Array.isArray(value)
    ? value.map((item) => text(item)).filter((item): item is string => Boolean(item))
    : [];
}

function isRecord(value: unknown): value is Record<string, any> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function looksLikeIcpPayload(value: unknown) {
  if (!isRecord(value)) {
    return false;
  }

  return [
    "project_overview",
    "personas",
    "anti_icp",
    "primary_channels",
    "keyword_universe",
    "content_themes",
    "confidence",
    "positioning_statement",
    "schema_version",
  ].some((key) => key in value);
}

function normalizeIcpPayload(value: unknown): IcpData {
  const queue: unknown[] = [value];
  const visited = new Set<unknown>();

  while (queue.length > 0) {
    const candidate = queue.shift();
    if (!candidate || visited.has(candidate)) {
      continue;
    }
    visited.add(candidate);

    if (looksLikeIcpPayload(candidate)) {
      return candidate;
    }

    if (!isRecord(candidate)) {
      continue;
    }

    for (const nested of [
      candidate.icp,
      candidate.data,
      candidate.result,
      candidate.payload,
      candidate.output,
      isRecord(candidate.data) ? candidate.data.icp : null,
      isRecord(candidate.result) ? candidate.result.icp : null,
      isRecord(candidate.payload) ? candidate.payload.icp : null,
    ]) {
      if (nested && !visited.has(nested)) {
        queue.push(nested);
      }
    }
  }

  return isRecord(value) ? value : {};
}

function formatChatDate() {
  return new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" }).format(new Date());
}

function formatConfidence(value: unknown) {
  return typeof value === "number" ? `${Math.round(value * 100)}%` : null;
}

function formatCount(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

export function ProjectDiscoveryChatStep({
  twitterHandle,
  website,
  onComplete,
}: ProjectDiscoveryChatStepProps) {
  const { toast } = useToast();
  const [showUserMessage, setShowUserMessage] = useState(false);
  const [showAnalysisBlock, setShowAnalysisBlock] = useState(false);
  const [showIcpResponse, setShowIcpResponse] = useState(false);
  const [stepStatuses, setStepStatuses] = useState<StepStatus[]>(["pending", "pending", "pending", "pending"]);
  const [jobState, setJobState] = useState<IcpJobState>("starting");
  const [jobId, setJobId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [icpResult, setIcpResult] = useState<{
    handle: string;
    icp: IcpData;
    generatedAt?: string;
    modelUsed?: string;
    sourceProvider?: string;
  } | null>(null);
  const [directoryFilters, setDirectoryFilters] = useState<DirectoryFilters>({ status: "idle" });
  const hasStartedRef = useRef(false);
  const hasShownFailureToastRef = useRef(false);
  const hasScheduledResponseRef = useRef(false);

  const analysisSteps = useMemo(
    () => [
      `Checking @${twitterHandle} on X`,
      `Reading ${website}`,
      "Pulling relevant project context and matching likely ICP segments",
      jobState === "completed"
        ? "ICP coverage is ready"
        : jobId
          ? `Waiting for ICP generation job ${jobId.slice(0, 8)} to complete`
          : "Generating ICP coverage",
    ],
    [jobId, jobState, twitterHandle, website]
  );

  const reasoningText = analysisSteps
    .map((step, index) => {
      const status = stepStatuses[index] ?? "pending";
      const prefix = status === "completed" ? "- Done:" : status === "loading" ? "- In progress:" : "- Queued:";
      return `${prefix} ${step}`;
    })
    .join("\n");

  const markCompleted = useCallback((payload: { handle: string; icp: IcpData; generatedAt?: string; modelUsed?: string; sourceProvider?: string }) => {
    setIcpResult(payload);
    setJobState("completed");
    setJobId(null);
    setErrorMessage(null);
    setDirectoryFilters({ status: "pending" });
    setStepStatuses(["completed", "completed", "completed", "completed"]);
    saveHackathonIcpSession({
      handle: payload.handle,
      icp: payload.icp,
      generatedAt: payload.generatedAt ?? null,
      modelUsed: payload.modelUsed ?? null,
      sourceProvider: payload.sourceProvider ?? null,
      websiteUrl: website,
      directoryFilters: { status: "pending", message: "Directory filters are being prepared." },
    });
  }, [website]);

  const failJob = useCallback((message: string) => {
    setJobState("failed");
    setJobId(null);
    setErrorMessage(message);
    setStepStatuses((previous) => [previous[0], previous[1], previous[2], "pending"]);
    if (!hasShownFailureToastRef.current) {
      hasShownFailureToastRef.current = true;
      toast({ title: "ICP generation failed", description: message, variant: "destructive" });
    }
  }, [toast]);

  const startGeneration = useCallback(async () => {
    setJobState("starting");
    setJobId(null);
    setErrorMessage(null);
    setIcpResult(null);
    setDirectoryFilters({ status: "idle" });
    setShowIcpResponse(false);
    setStepStatuses(["pending", "pending", "pending", "pending"]);
    hasShownFailureToastRef.current = false;
    hasScheduledResponseRef.current = false;

    const result = await generateIcp(twitterHandle, website);
    if (!result.success) {
      failJob(result.error ?? "Failed to start ICP generation.");
      return;
    }
    if (result.status === 200) {
      markCompleted({
        handle: result.data.handle,
        icp: result.data.icp as IcpData,
        generatedAt: result.data.generatedAt,
        modelUsed: result.data.modelUsed,
        sourceProvider: result.data.sourceProvider,
      });
      return;
    }
    setJobState("queued");
    setJobId(result.data.jobId);
  }, [failJob, markCompleted, twitterHandle, website]);

  useEffect(() => {
    const userTimer = window.setTimeout(() => setShowUserMessage(true), USER_MESSAGE_DELAY_MS);
    const analysisTimer = window.setTimeout(() => setShowAnalysisBlock(true), ANALYSIS_BLOCK_DELAY_MS);
    return () => {
      window.clearTimeout(userTimer);
      window.clearTimeout(analysisTimer);
    };
  }, []);

  useEffect(() => {
    if (!showAnalysisBlock) {
      return;
    }
    setStepStatuses((previous) => {
      const next = [...previous];
      if (next[0] === "pending") next[0] = "loading";
      return next;
    });
    const intervalId = window.setInterval(() => {
      setStepStatuses((previous) => {
        const next = [...previous];
        const loadingIndex = next.findIndex((status) => status === "loading");
        if (loadingIndex === -1) return previous;
        if (loadingIndex === 3 && jobState !== "completed") return previous;
        next[loadingIndex] = "completed";
        if (loadingIndex < next.length - 1) next[loadingIndex + 1] = "loading";
        return next;
      });
    }, STEP_DURATION_MS);
    return () => window.clearInterval(intervalId);
  }, [jobState, showAnalysisBlock]);

  useEffect(() => {
    if (!showAnalysisBlock || hasStartedRef.current) {
      return;
    }
    hasStartedRef.current = true;
    void startGeneration();
  }, [showAnalysisBlock, startGeneration]);

  useEffect(() => {
    if (!jobId || icpResult || jobState === "failed") {
      return;
    }
    let cancelled = false;
    const pollJob = async () => {
      const result = await getIcpJobStatus(jobId);
      if (cancelled || !result.success) return;
      if (result.data.status === "queued" || result.data.status === "running") {
        setJobState(result.data.status);
        setStepStatuses((previous) => [previous[0], previous[1], previous[2], "loading"]);
        return;
      }
      if (result.data.status === "failed") {
        failJob("ICP generation failed. Please try again.");
        return;
      }
      if (result.data.status === "completed" && result.data.icp) {
        markCompleted({
          handle: result.data.handle,
          icp: result.data.icp,
          generatedAt: result.data.generatedAt,
          modelUsed: result.data.modelUsed,
          sourceProvider: result.data.sourceProvider,
        });
      }
    };
    void pollJob();
    const intervalId = window.setInterval(() => void pollJob(), 4000);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [failJob, icpResult, jobId, jobState, markCompleted]);

  useEffect(() => {
    if (!icpResult || !showAnalysisBlock || hasScheduledResponseRef.current) {
      return;
    }
    hasScheduledResponseRef.current = true;
    const timer = window.setTimeout(() => setShowIcpResponse(true), RESPONSE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [icpResult, showAnalysisBlock]);

  useEffect(() => {
    if (!icpResult || directoryFilters.status === "ready") {
      return;
    }
    let cancelled = false;
    const pollFilters = async () => {
      const result = await getIcpDirectoryFilters(icpResult.handle);
      if (cancelled) return;
      if (!result.success) {
        if (result.status === 404) setDirectoryFilters({ status: "error", message: result.error ?? "No directory filters found yet." });
        return;
      }
      if (result.status === 202) {
        const message = result.data.message ?? "Directory filters are still generating.";
        setDirectoryFilters({ status: "pending", message });
        updateHackathonDirectoryFilters(icpResult.handle, { status: "pending", message });
        return;
      }
      setDirectoryFilters({
        status: "ready",
        bioSearchQuery: result.data.bioSearchQuery,
        accountCount: result.data.accountCount,
        source: result.data.source,
      });
      updateHackathonDirectoryFilters(icpResult.handle, {
        status: "ready",
        bioSearchQuery: result.data.bioSearchQuery,
        accountCount: result.data.accountCount,
        source: result.data.source ?? null,
      });
    };
    void pollFilters();
    const intervalId = window.setInterval(() => void pollFilters(), 5000);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [directoryFilters.status, icpResult]);

  const icp = useMemo(() => normalizeIcpPayload(icpResult?.icp), [icpResult?.icp]);
  const personas = (icp.personas ?? []).slice(0, 2);
  const antiIcp = (icp.anti_icp ?? []).slice(0, 2);
  const channels = (icp.primary_channels ?? []).slice(0, 2);
  const keywords = list(icp.keyword_universe?.primary_keywords).slice(0, 6);
  const confidence = formatConfidence(icp.confidence?.overall_score);

  return (
    <div className="min-h-[calc(100vh-120px)] w-full">
      <OnboardingHeader />
      <div className="mx-auto flex w-full max-w-[980px] flex-1 flex-col px-2 pb-8 pt-3 md:px-4 md:pt-6">
        <div className="flex justify-center">
          <span className="rounded-full border border-subtle-border bg-secondary-bg px-3 py-1 text-xs font-medium text-tertiary-text">{formatChatDate()}</span>
        </div>
        <div className="mt-6 flex flex-1 flex-col gap-5">
          <div className="animate-in fade-in-0 slide-in-from-left-4 duration-500">
            <div className="flex gap-3">
              <Avatar className="mt-0.5 h-10 w-10 border border-subtle-border bg-primary-card"><AvatarFallback className="bg-primary-card p-0"><img src="/icons/nudge/nudge-mark.svg" alt="Nudge" width={24} height={24} className="h-6 w-6" /></AvatarFallback></Avatar>
              <div><p className="text-sm font-semibold text-primary-text">Nudge</p><p className="mt-1 text-[15px] leading-7 text-primary-text">Tell us about your Twitter handle and website.</p></div>
            </div>
          </div>

          {showUserMessage ? <div className="animate-in fade-in-0 slide-in-from-right-4 duration-500 flex justify-end"><div className="max-w-[460px] rounded-[28px] border border-subtle-border bg-secondary-bg px-4 py-3 shadow-[var(--shadow-xs)]"><p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-tertiary-text">You</p><div className="mt-2 space-y-2 text-sm text-primary-text"><p><span className="mr-2 text-tertiary-text">Twitter</span>@{twitterHandle}</p><p className="break-all"><span className="mr-2 text-tertiary-text">Website</span>{website}</p></div></div></div> : null}

          {showAnalysisBlock ? <div className="animate-in fade-in-0 slide-in-from-bottom-4 duration-500"><div className="flex gap-3"><Avatar className="mt-0.5 h-10 w-10 border border-subtle-border bg-primary-card"><AvatarFallback className="bg-primary-card p-0"><img src="/icons/nudge/nudge-mark.svg" alt="Nudge" width={24} height={24} className="h-6 w-6" /></AvatarFallback></Avatar><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-primary-text">Nudge</p><p className="mt-1 text-[15px] leading-7 text-primary-text">{jobState === "completed" ? "I have enough context now. Here is the ICP coverage based on your live project data." : "Let me dig into your project footprint and pull together the right context."}</p><Reasoning defaultOpen isStreaming={!showIcpResponse} className="mt-4 rounded-[18px] border border-neutral-border/40 bg-[color:color-mix(in_srgb,var(--primary-bg)_92%,transparent)] px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]"><ReasoningTrigger className="text-[14px] font-medium tracking-[0.01em] text-secondary-text">Analyzing your project presence</ReasoningTrigger><ReasoningContent className="pl-6 text-[14px] leading-[1.65] text-secondary-text">{reasoningText}</ReasoningContent></Reasoning>{jobId ? <div className="mt-3 flex flex-wrap gap-2"><Badge variant="blue">{jobState === "running" ? "ICP job running" : "ICP job queued"}</Badge><Badge variant="subtle">{jobId}</Badge></div> : null}{errorMessage ? <div className="mt-4 rounded-[20px] border border-red/20 bg-red-bg/10 p-4"><p className="text-sm font-medium text-primary-text">{errorMessage}</p><div className="mt-3"><Button onClick={() => void startGeneration()} variant="outline">Try again</Button></div></div> : null}</div></div></div> : null}

          {showIcpResponse && icpResult ? <div className="animate-in fade-in-0 slide-in-from-bottom-4 duration-500"><div className="flex gap-3"><Avatar className="mt-0.5 h-10 w-10 border border-subtle-border bg-primary-card"><AvatarFallback className="bg-primary-card p-0"><img src="/icons/nudge/nudge-mark.svg" alt="Nudge" width={24} height={24} className="h-6 w-6" /></AvatarFallback></Avatar><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-primary-text">Nudge</p><p className="mt-1 text-[15px] leading-7 text-primary-text">Here&apos;s the live ICP coverage I generated for @{icpResult.handle}.</p><div className="mt-4 rounded-[28px] border border-subtle-border bg-secondary-bg/70 p-4 shadow-[var(--shadow-xs)] sm:p-5"><div className="flex flex-wrap gap-2"><Badge variant="red">ICP coverage</Badge><Badge variant="blue">{personas.length} likely personas</Badge><Badge variant="yellow">{antiIcp.length} exclusions</Badge>{confidence ? <Badge variant="subtle">Confidence {confidence}</Badge> : null}{text(icpResult.sourceProvider) ? <Badge variant="subtle">Provider: {icpResult.sourceProvider}</Badge> : null}</div>
            <div className="mt-5 grid gap-3 lg:grid-cols-[1.2fr_0.8fr]">
              <section className="rounded-[24px] border border-subtle-border bg-primary-card/80 p-4"><h3 className="text-base font-heading font-medium text-primary-text">Project overview</h3>{text(icp.project_overview?.project_name) ? <p className="mt-3 text-sm font-semibold text-primary-text">{icp.project_overview?.project_name}{text(icp.project_overview?.project_handle) ? ` (@${icp.project_overview?.project_handle})` : ""}</p> : null}{text(icp.project_overview?.one_line_description) ? <p className="mt-2 text-sm leading-6 text-secondary-text">{icp.project_overview?.one_line_description}</p> : null}{text(icp.positioning_statement) ? <p className="mt-3 text-sm leading-6 text-secondary-text">{icp.positioning_statement}</p> : null}<div className="mt-4 flex flex-wrap gap-2">{list(icp.project_overview?.key_differentiators).slice(0, 4).map((item) => <Badge key={item} variant="subtle">{item}</Badge>)}</div></section>
              <section className="rounded-[24px] border border-subtle-border bg-primary-card/80 p-4"><h3 className="text-base font-heading font-medium text-primary-text">Directory filters</h3>{directoryFilters.status === "ready" ? <><p className="mt-3 text-2xl font-heading font-medium text-primary-text">~{formatCount(directoryFilters.accountCount)} matching accounts</p><p className="mt-3 text-sm leading-6 text-secondary-text">{directoryFilters.bioSearchQuery}</p><div className="mt-3 flex flex-wrap gap-2"><Badge variant="green">Ready</Badge>{text(directoryFilters.source) ? <Badge variant="subtle">Source: {directoryFilters.source}</Badge> : null}</div></> : <><p className="mt-3 text-sm leading-6 text-secondary-text">{directoryFilters.status === "pending" ? directoryFilters.message ?? "Generating the bio search query and account count." : directoryFilters.status === "error" ? directoryFilters.message : "Preparing the directory filters for this ICP."}</p><div className="mt-3 flex flex-wrap gap-2"><Badge variant="yellow">Generating filters</Badge><Badge variant="subtle">Polling every 5s</Badge></div></>}</section>
            </div>
            <div className="mt-6 grid gap-3 xl:grid-cols-2">{personas.map((persona: any, index: number) => <article key={persona.persona_id ?? index} className="rounded-[24px] border border-subtle-border bg-primary-card/80 p-4"><div className="flex flex-wrap gap-2">{text(persona.conversion_likelihood) ? <Badge variant="green">{persona.conversion_likelihood} conversion</Badge> : null}{text(persona.estimated_audience_size) ? <Badge variant="subtle">{persona.estimated_audience_size} audience</Badge> : null}</div>{text(persona.persona_label) ? <h4 className="mt-3 text-sm font-semibold text-primary-text">{persona.persona_label}</h4> : null}{text(persona.description) ? <p className="mt-2 text-sm leading-6 text-secondary-text">{persona.description}</p> : null}{list(persona.pain_points).length > 0 ? <ul className="mt-4 space-y-2 text-sm leading-6 text-secondary-text">{list(persona.pain_points).slice(0, 3).map((item) => <li key={item} className="flex gap-2"><span className="text-tertiary-text">*</span><span>{item}</span></li>)}</ul> : null}<div className="mt-4 flex flex-wrap gap-2">{list(persona.behavioral_signals?.twitter_bio_keywords).slice(0, 5).map((item) => <Badge key={item} variant="subtle">{item}</Badge>)}</div></article>)}</div>
            <div className="mt-6 grid gap-3 lg:grid-cols-[1fr_1fr]"><section className="rounded-[24px] border border-subtle-border bg-primary-card/80 p-4"><h3 className="text-base font-heading font-medium text-primary-text">Primary channels</h3><div className="mt-3 grid gap-3">{channels.map((channel: any, index: number) => <article key={channel.channel ?? index} className="rounded-[20px] border border-subtle-border bg-secondary-bg/70 p-3">{text(channel.channel) ? <p className="text-sm font-semibold text-primary-text">{channel.channel}</p> : null}{text(channel.rationale) ? <p className="mt-2 text-sm leading-6 text-secondary-text">{channel.rationale}</p> : null}</article>)}</div><div className="mt-4 flex flex-wrap gap-2">{keywords.map((item) => <Badge key={item} variant="blue">{item}</Badge>)}</div></section><section className="rounded-[24px] border border-subtle-border bg-primary-card/80 p-4"><h3 className="text-base font-heading font-medium text-primary-text">Segments to avoid</h3><div className="mt-3 grid gap-3">{antiIcp.map((segment: any, index: number) => <article key={segment.label ?? index} className="rounded-[20px] border border-subtle-border bg-secondary-bg/70 p-3">{text(segment.label) ? <p className="text-sm font-semibold text-primary-text">{segment.label}</p> : null}{text(segment.description) ? <p className="mt-2 text-sm leading-6 text-secondary-text">{segment.description}</p> : null}{list(segment.why_not_target).length > 0 ? <ul className="mt-3 space-y-2 text-sm leading-6 text-secondary-text">{list(segment.why_not_target).slice(0, 2).map((item) => <li key={item} className="flex gap-2"><span className="text-tertiary-text">*</span><span>{item}</span></li>)}</ul> : null}</article>)}</div></section></div>
          </div></div></div></div> : null}

          {showIcpResponse && icpResult ? (
            <ProjectDiscoveryOutreachFlow
              handle={icpResult.handle}
              accountCount={
                directoryFilters.status === "ready" ? directoryFilters.accountCount : null
              }
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
