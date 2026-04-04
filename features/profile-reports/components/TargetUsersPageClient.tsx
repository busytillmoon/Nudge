"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { getIcpDirectoryFilters } from "@/features/onboarding/api";
import {
  readHackathonIcpSession,
  type StoredHackathonIcpPayload,
  updateHackathonDirectoryFilters,
} from "@/features/onboarding/icp-session";
import { IcpCoveragePage } from "./IcpCoveragePage";

type HackathonIcpResponse = {
  project_overview?: {
    project_name?: string;
    project_handle?: string;
    one_line_description?: string;
    category?: string;
    subcategory?: string;
    stage?: string;
    value_proposition?: string;
    key_differentiators?: string[];
  };
  personas?: Array<{
    persona_id?: string;
    persona_label?: string;
    description?: string;
    estimated_audience_size?: string;
    conversion_likelihood?: string;
    behavioral_signals?: {
      twitter_bio_keywords?: string[];
    };
    pain_points?: string[];
    messaging_hooks?: string[];
  }>;
  anti_icp?: Array<{
    label?: string;
    description?: string;
    why_not_target?: string[];
  }>;
  primary_channels?: Array<{
    channel?: string;
    priority?: string;
    rationale?: string;
  }>;
  keyword_universe?: {
    primary_keywords?: string[];
    hashtags?: string[];
  };
  content_themes?: Array<{
    theme?: string;
    description?: string;
    content_formats?: string[];
  }>;
  confidence?: {
    overall_score?: number;
    reasons?: string[];
    data_gaps?: string[];
  };
  positioning_statement?: string;
};

function cleanList(values?: string[]) {
  return (values ?? []).filter((value) => Boolean(value?.trim() && value.trim() !== "..."));
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatDate(value?: string | null) {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function getSearchParamsSnapshot() {
  if (typeof window === "undefined") {
    return {
      handle: null as string | null,
      source: null as string | null,
    };
  }

  const params = new URLSearchParams(window.location.search);
  return {
    handle: params.get("handle"),
    source: params.get("source"),
  };
}

function HackathonIcpCoveragePage({
  initialPayload,
}: {
  initialPayload: StoredHackathonIcpPayload;
}) {
  const [payload, setPayload] = useState(initialPayload);
  const icp = payload.icp as HackathonIcpResponse;
  const topPersonas = (icp.personas ?? []).slice(0, 2);
  const antiSegments = (icp.anti_icp ?? []).slice(0, 2);
  const channels = (icp.primary_channels ?? []).slice(0, 2);
  const contentThemes = (icp.content_themes ?? []).slice(0, 2);
  const primaryKeywords = cleanList(icp.keyword_universe?.primary_keywords).slice(0, 6);
  const hashtags = cleanList(icp.keyword_universe?.hashtags).slice(0, 4);
  const differentiators = cleanList(icp.project_overview?.key_differentiators).slice(0, 4);
  const confidenceReasons = cleanList(icp.confidence?.reasons).slice(0, 3);
  const confidenceGaps = cleanList(icp.confidence?.data_gaps).slice(0, 2);

  useEffect(() => {
    if (payload.directoryFilters?.status === "ready") {
      return;
    }

    let isCancelled = false;

    const pollFilters = async () => {
      const result = await getIcpDirectoryFilters(payload.handle);

      if (isCancelled) {
        return;
      }

      if (result.success && result.status === 200) {
        const nextDirectoryFilters = {
          status: "ready" as const,
          bioSearchQuery: result.data.bioSearchQuery,
          accountCount: result.data.accountCount,
          modelUsed: result.data.modelUsed ?? null,
          generatedAt: result.data.generatedAt ?? null,
          source: result.data.source ?? null,
        };

        setPayload((previous) => ({
          ...previous,
          directoryFilters: nextDirectoryFilters,
        }));
        updateHackathonDirectoryFilters(payload.handle, nextDirectoryFilters);
        return;
      }

      if (result.success && result.status === 202) {
        const nextDirectoryFilters = {
          status: "pending" as const,
          accountCount: null,
          bioSearchQuery: null,
          source: result.data.source,
          message: result.data.message ?? "Directory filters are still generating.",
        };

        setPayload((previous) => ({
          ...previous,
          directoryFilters: nextDirectoryFilters,
        }));
        updateHackathonDirectoryFilters(payload.handle, nextDirectoryFilters);
      }
    };

    void pollFilters();
    const intervalId = window.setInterval(() => {
      void pollFilters();
    }, 5000);

    return () => {
      isCancelled = true;
      window.clearInterval(intervalId);
    };
  }, [payload.directoryFilters?.status, payload.handle]);

  return (
    <div className="page-stack">
      <PageHeader
        title={`@${payload.handle} ICP Coverage`}
        description="Generated ICP segments, positioning signals, and directory filters from the hackathon ICP pipeline."
        action={<Badge variant="red">Hackathon ICP</Badge>}
      />

      <section className="section-surface">
        <div className="flex flex-wrap gap-2">
          {icp.project_overview?.category ? <Badge variant="subtle">{icp.project_overview.category}</Badge> : null}
          {icp.project_overview?.stage ? <Badge variant="subtle">{icp.project_overview.stage}</Badge> : null}
          {payload.sourceProvider ? <Badge variant="blue">Provider: {payload.sourceProvider}</Badge> : null}
          {payload.modelUsed ? <Badge variant="subtle">Model: {payload.modelUsed}</Badge> : null}
          {payload.generatedAt ? <Badge variant="subtle">Generated: {formatDate(payload.generatedAt)}</Badge> : null}
        </div>

        <div className="mt-6 grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
          <article className="rounded-[28px] border border-subtle-border bg-primary-card/80 p-5">
            <h2 className="text-2xl font-heading font-medium text-primary-text">
              {icp.project_overview?.project_name ?? "Project overview"}
            </h2>
            {icp.project_overview?.one_line_description ? (
              <p className="mt-3 text-sm leading-7 text-secondary-text">
                {icp.project_overview.one_line_description}
              </p>
            ) : null}
            {icp.positioning_statement ? (
              <p className="mt-3 text-sm leading-7 text-secondary-text">{icp.positioning_statement}</p>
            ) : null}

            {differentiators.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {differentiators.map((item) => (
                  <Badge key={item} variant="subtle">
                    {item}
                  </Badge>
                ))}
              </div>
            ) : null}
          </article>

          <article className="rounded-[28px] border border-subtle-border bg-primary-card/80 p-5">
            <h2 className="text-xl font-heading font-medium text-primary-text">
              Directory filters
            </h2>

            {payload.directoryFilters?.status === "ready" ? (
              <>
                <p className="mt-3 text-3xl font-heading font-medium text-primary-text">
                  ~{formatNumber(payload.directoryFilters.accountCount ?? 0)} matching accounts
                </p>
                <p className="mt-3 text-sm leading-6 text-secondary-text">
                  {payload.directoryFilters.bioSearchQuery}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge variant="green">Ready</Badge>
                  {payload.directoryFilters.source ? (
                    <Badge variant="subtle">Source: {payload.directoryFilters.source}</Badge>
                  ) : null}
                </div>
              </>
            ) : (
              <>
                <p className="mt-3 text-sm leading-6 text-secondary-text">
                  {payload.directoryFilters?.message ??
                    "Generating the bio search query and matching account count for this ICP."}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge variant="yellow">Generating filters</Badge>
                  <Badge variant="subtle">Polling every 5s</Badge>
                </div>
              </>
            )}
          </article>
        </div>
      </section>

      <section className="section-surface">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="section-title">Best-fit personas</h2>
          {typeof icp.confidence?.overall_score === "number" ? (
            <Badge variant="green">Confidence {Math.round(icp.confidence.overall_score * 100)}%</Badge>
          ) : null}
        </div>

        <div className="mt-4 grid gap-3 xl:grid-cols-2">
          {topPersonas.map((persona) => (
            <article
              key={persona.persona_id ?? persona.persona_label}
              className="rounded-[24px] border border-subtle-border bg-primary-card/80 p-4"
            >
              <div className="flex flex-wrap gap-2">
                {persona.conversion_likelihood ? (
                  <Badge variant="green">{persona.conversion_likelihood} conversion</Badge>
                ) : null}
                {persona.estimated_audience_size ? (
                  <Badge variant="subtle">{persona.estimated_audience_size} audience</Badge>
                ) : null}
              </div>

              <h3 className="mt-3 text-base font-medium text-primary-text">{persona.persona_label}</h3>
              {persona.description ? (
                <p className="mt-2 text-sm leading-6 text-secondary-text">{persona.description}</p>
              ) : null}

              {cleanList(persona.pain_points).length > 0 ? (
                <ul className="mt-4 space-y-2 text-sm leading-6 text-secondary-text">
                  {cleanList(persona.pain_points)
                    .slice(0, 3)
                    .map((item) => (
                      <li key={item} className="flex gap-2">
                        <span className="text-tertiary-text">*</span>
                        <span>{item}</span>
                      </li>
                    ))}
                </ul>
              ) : null}

              {cleanList(persona.behavioral_signals?.twitter_bio_keywords).length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {cleanList(persona.behavioral_signals?.twitter_bio_keywords)
                    .slice(0, 5)
                    .map((item) => (
                      <Badge key={item} variant="subtle">
                        {item}
                      </Badge>
                    ))}
                </div>
              ) : null}
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <article className="section-surface">
          <h2 className="section-title">Primary channels</h2>
          <div className="mt-4 space-y-3">
            {channels.map((channel) => (
              <div key={channel.channel} className="rounded-2xl border border-subtle-border bg-secondary-bg/70 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium text-primary-text">{channel.channel}</p>
                  {channel.priority ? <Badge variant="subtle">{channel.priority} priority</Badge> : null}
                </div>
                {channel.rationale ? (
                  <p className="mt-2 text-sm leading-6 text-secondary-text">{channel.rationale}</p>
                ) : null}
              </div>
            ))}
          </div>

          {primaryKeywords.length > 0 || hashtags.length > 0 ? (
            <div className="mt-5">
              <h3 className="text-sm font-medium text-primary-text">Keyword universe</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {primaryKeywords.map((item) => (
                  <Badge key={item} variant="blue">
                    {item}
                  </Badge>
                ))}
                {hashtags.map((item) => (
                  <Badge key={item} variant="subtle">
                    {item}
                  </Badge>
                ))}
              </div>
            </div>
          ) : null}
        </article>

        <article className="section-surface">
          <h2 className="section-title">Themes and exclusions</h2>

          <div className="mt-4 space-y-3">
            {contentThemes.map((theme) => (
              <div key={theme.theme} className="rounded-2xl border border-subtle-border bg-secondary-bg/70 p-4">
                <div className="flex flex-wrap gap-2">
                  <p className="text-sm font-medium text-primary-text">{theme.theme}</p>
                  {cleanList(theme.content_formats).map((format) => (
                    <Badge key={`${theme.theme}-${format}`} variant="subtle">
                      {format}
                    </Badge>
                  ))}
                </div>
                {theme.description ? (
                  <p className="mt-2 text-sm leading-6 text-secondary-text">{theme.description}</p>
                ) : null}
              </div>
            ))}
          </div>

          <div className="mt-5 space-y-3">
            {antiSegments.map((segment) => (
              <div key={segment.label} className="rounded-2xl border border-subtle-border bg-secondary-bg/70 p-4">
                <div className="flex flex-wrap gap-2">
                  <p className="text-sm font-medium text-primary-text">{segment.label}</p>
                  <Badge variant="yellow">Anti-ICP</Badge>
                </div>
                {segment.description ? (
                  <p className="mt-2 text-sm leading-6 text-secondary-text">{segment.description}</p>
                ) : null}
                {cleanList(segment.why_not_target).length > 0 ? (
                  <ul className="mt-3 space-y-2 text-sm leading-6 text-secondary-text">
                    {cleanList(segment.why_not_target)
                      .slice(0, 2)
                      .map((item) => (
                        <li key={item} className="flex gap-2">
                          <span className="text-tertiary-text">*</span>
                          <span>{item}</span>
                        </li>
                      ))}
                  </ul>
                ) : null}
              </div>
            ))}
          </div>
        </article>
      </section>

      {(confidenceReasons.length > 0 || confidenceGaps.length > 0) ? (
        <section className="section-surface">
          <h2 className="section-title">Confidence notes</h2>
          <div className="mt-4 grid gap-4 xl:grid-cols-2">
            <div>
              <p className="text-sm font-medium text-primary-text">Why this looks strong</p>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-secondary-text">
                {confidenceReasons.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span className="text-tertiary-text">*</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-sm font-medium text-primary-text">Current data gaps</p>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-secondary-text">
                {confidenceGaps.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span className="text-tertiary-text">*</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}

export function TargetUsersPageClient() {
  const searchState = useMemo(() => getSearchParamsSnapshot(), []);
  const sessionPayload =
    searchState.source === "hackathon" && searchState.handle
      ? readHackathonIcpSession(searchState.handle)
      : null;

  if (!sessionPayload) {
    return <IcpCoveragePage />;
  }

  return <HackathonIcpCoveragePage initialPayload={sessionPayload} />;
}
