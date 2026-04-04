"use client";

import { Badge } from "@/components/ui/badge";
import { ArrowUpRightIcon } from "@/components/icons";
import { isToolUIPart } from "ai";
import type { AgentMessagePart } from "./agent-chat-types";

// ---------------------------------------------------------------------------
// Local types (not exported)
// ---------------------------------------------------------------------------

type ToolResultRecord = Record<string, unknown>;
type ToolResultCta = {
  label: string;
  href: string;
  description?: string;
};

type ToolSection = {
  key: string;
  label: string;
  value: unknown;
};

type FollowerQualityBucket = {
  total?: number;
  category_ranking?: string;
  top_countries?: Record<string, number>;
};

type FollowerQualitySummary = {
  result?: {
    followers?: FollowerQualityBucket;
    smarts?: FollowerQualityBucket;
    verified?: FollowerQualityBucket;
    kols?: FollowerQualityBucket;
    traders?: FollowerQualityBucket;
  };
};

type FollowerTagSegments = {
  result?: {
    segments?: Array<Record<string, unknown>>;
  };
};

// ---------------------------------------------------------------------------
// Type guards
// ---------------------------------------------------------------------------

function isRenderableScalar(value: unknown): value is string | number | boolean {
  return (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  );
}

function isPlainRecord(value: unknown): value is ToolResultRecord {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

// ---------------------------------------------------------------------------
// Formatters
// ---------------------------------------------------------------------------

function humanizeToolKey(key: string): string {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/_/g, " ")
    .trim()
    .replace(/^\w/, (c) => c.toUpperCase());
}

function formatToolScalar(value: string | number | boolean): string {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return value.toLocaleString();
  return value;
}

// ---------------------------------------------------------------------------
// Section builders
// ---------------------------------------------------------------------------

const SKIPPED_KEYS = new Set([
  "success",
  "message",
  "error",
  "hint",
  "summary",
  "href",
  "cta",
  "ctas",
]);
const TOP_KEYS = ["overview", "analysis", "insights", "recommendations", "description"];

function formatTopCountries(value: Record<string, number> | undefined) {
  if (!value) return null;

  const entries = Object.entries(value).filter(([, count]) => typeof count === "number");
  if (entries.length === 0) return null;

  return entries
    .slice(0, 3)
    .map(([label, count]) => `${label}: ${count.toLocaleString()}`)
    .join(" • ");
}

function formatCountLabel(count: number, singular: string, plural: string = `${singular}s`) {
  return `${count.toLocaleString()} ${count === 1 ? singular : plural}`;
}

function buildFollowerQualitySummary(result: ToolResultRecord) {
  const summary = result.summary as FollowerQualitySummary | undefined;
  const buckets = summary?.result;
  if (!buckets) return null;

  const followers = buckets.followers?.total;
  const smarts = buckets.smarts?.total;
  const verified = buckets.verified?.total;
  const kols = buckets.kols?.total;
  const traders = buckets.traders?.total;

  const stats = [
    typeof followers === "number" ? formatCountLabel(followers, "follower") : null,
    typeof smarts === "number" ? formatCountLabel(smarts, "smart follower") : null,
    typeof verified === "number" ? formatCountLabel(verified, "verified follower") : null,
    typeof kols === "number" ? formatCountLabel(kols, "KOL") : null,
    typeof traders === "number" ? formatCountLabel(traders, "trader") : null,
  ].filter(Boolean);

  return stats.length > 0 ? stats.join(" • ") : null;
}

function buildFollowerQualitySections(result: ToolResultRecord): ToolSection[] {
  const summary = result.summary as FollowerQualitySummary | undefined;
  const tagSegments = result.tagSegments as FollowerTagSegments | undefined;
  const buckets = summary?.result;

  if (!buckets) return [];

  const sections: ToolSection[] = [];
  const bucketDefinitions: Array<{
    key: keyof NonNullable<FollowerQualitySummary["result"]>;
    label: string;
  }> = [
    { key: "followers", label: "Followers" },
    { key: "smarts", label: "Smart followers" },
    { key: "verified", label: "Verified followers" },
    { key: "kols", label: "KOLs" },
    { key: "traders", label: "Traders" },
  ];

  for (const { key, label } of bucketDefinitions) {
    const bucket = buckets[key];
    if (!bucket) continue;

    const topRegions = formatTopCountries(bucket.top_countries);
    const sectionValue: ToolResultRecord = {};

    if (typeof bucket.total === "number") {
      sectionValue.total = bucket.total;
    }
    if (typeof bucket.category_ranking === "string" && bucket.category_ranking.length > 0) {
      sectionValue.category_ranking = bucket.category_ranking;
    }
    if (topRegions) {
      sectionValue.top_regions = topRegions;
    }

    if (Object.keys(sectionValue).length > 0) {
      sections.push({
        key,
        label,
        value: sectionValue,
      });
    }
  }

  const segments = tagSegments?.result?.segments;
  if (Array.isArray(segments) && segments.length > 0) {
    sections.push({
      key: "tagSegments",
      label: "Tag segments",
      value: segments
        .filter((segment) => isPlainRecord(segment))
        .map((segment) => ({
          label: segment.label,
          count: segment.count,
        })),
    });
  }

  return sections;
}

function buildToolSections(result: ToolResultRecord): ToolSection[] {
  const sections: ToolSection[] = [];

  // Put top-level "narrative" keys first
  for (const key of TOP_KEYS) {
    if (key in result && !SKIPPED_KEYS.has(key)) {
      sections.push({ key, label: humanizeToolKey(key), value: result[key] });
    }
  }

  for (const [key, value] of Object.entries(result)) {
    if (SKIPPED_KEYS.has(key)) continue;
    if (TOP_KEYS.includes(key)) continue;
    if (isRenderableScalar(value) || Array.isArray(value) || isPlainRecord(value)) {
      sections.push({ key, label: humanizeToolKey(key), value });
    }
  }

  return sections;
}

function buildToolMetadata(result: ToolResultRecord): Array<{ key: string; label: string; value: string }> {
  const metadata: Array<{ key: string; label: string; value: string }> = [];
  for (const [key, value] of Object.entries(result)) {
    if (!SKIPPED_KEYS.has(key) && isRenderableScalar(value)) {
      metadata.push({ key, label: humanizeToolKey(key), value: formatToolScalar(value) });
    }
  }
  return metadata;
}

function toToolResultCta(value: unknown): ToolResultCta | null {
  if (!isPlainRecord(value)) return null;
  if (typeof value.label !== "string" || !value.label.trim()) return null;
  if (typeof value.href !== "string" || !value.href.trim()) return null;

  return {
    label: value.label.trim(),
    href: value.href.trim(),
    description:
      typeof value.description === "string" && value.description.trim()
        ? value.description.trim()
        : undefined,
  };
}

function extractToolCtas(result: ToolResultRecord): ToolResultCta[] {
  if (Array.isArray(result.ctas)) {
    return result.ctas
      .map(toToolResultCta)
      .filter((cta): cta is ToolResultCta => cta !== null);
  }

  const single = toToolResultCta(result.cta);
  return single ? [single] : [];
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function ToolMetricGrid({ value }: { value: ToolResultRecord }) {
  const pairs = Object.entries(value).filter(([, v]) => isRenderableScalar(v));
  if (pairs.length === 0) return null;

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {pairs.map(([k, v]) => (
        <div
          key={k}
          className="rounded-[14px] border border-subtle-border bg-secondary-bg px-3 py-2"
        >
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-tertiary-text">
            {humanizeToolKey(k)}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-primary-text">
            {formatToolScalar(v as string | number | boolean)}
          </p>
        </div>
      ))}
    </div>
  );
}

function ToolArraySection({ value }: { value: unknown[] }) {
  if (value.length === 0) return null;

  return (
    <div className="space-y-1.5">
      {value.map((item, index) => {
        if (isRenderableScalar(item)) {
          return (
            <div
              key={index}
              className="rounded-[14px] border border-subtle-border bg-secondary-bg px-3 py-2 text-sm text-primary-text"
            >
              {formatToolScalar(item)}
            </div>
          );
        }

        if (isPlainRecord(item)) {
          return (
            <div
              key={index}
              className="rounded-[14px] border border-subtle-border bg-secondary-bg px-3 py-2"
            >
              {Object.entries(item)
                .filter(([, v]) => isRenderableScalar(v))
                .map(([k, v]) => (
                  <div key={k} className="flex items-baseline gap-2">
                    <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-tertiary-text">
                      {humanizeToolKey(k)}
                    </span>
                    <span className="text-sm text-primary-text">
                      {formatToolScalar(v as string | number | boolean)}
                    </span>
                  </div>
                ))}
            </div>
          );
        }

        return null;
      })}
    </div>
  );
}

function ToolResultSection({ section }: { section: ToolSection }) {
  const { label, value } = section;

  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
        {label}
      </p>
      {isRenderableScalar(value) ? (
        <p className="text-sm text-primary-text">{formatToolScalar(value)}</p>
      ) : Array.isArray(value) ? (
        <ToolArraySection value={value} />
      ) : isPlainRecord(value) ? (
        <ToolMetricGrid value={value} />
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// getToolLabel — maps tool name to display label
// ---------------------------------------------------------------------------

export function getToolLabel(toolName: string): string {
  switch (toolName) {
    case "searchDirectory":
      return "Directory search";
    case "searchCommonFollowers":
      return "Common followers";
    case "searchAudience":
      return "Saved list lookup";
    case "searchWatchlist":
      return "Watchlist lookup";
    case "analyzeMyAccount":
      return "Account analysis";
    case "analyzeMyPosts":
      return "Post analysis";
    case "analyzeTweets":
      return "Tweet analysis";
    case "analyzeMindshare":
      return "Mindshare analysis";
    case "analyzeCompetitors":
      return "Competitor analysis";
    case "analyzeCampaignPerformance":
      return "Campaign analysis";
    case "analyzeFollowerQuality":
      return "Follower quality";
    case "getMatchingInfluencers":
      return "Influencer matching";
    case "analyzeDmHistory":
      return "DM intelligence";
    case "generateContent":
      return "Content draft";
    case "createAudience":
      return "Audience creation";
    case "updateUserProfile":
      return "Profile memory";
    default:
      return toolName;
  }
}

// ---------------------------------------------------------------------------
// summarizeToolResult — compact summaries for tool states/results
// ---------------------------------------------------------------------------

export function summarizeToolResult(toolName: string, part: AgentMessagePart): string {
  if (!isToolUIPart(part)) return "";

  if (part.state === "output-error") {
    return part.errorText || "Tool call failed.";
  }

  if (part.state !== "output-available") {
    return "Running";
  }

  const result = part.output as Record<string, unknown> | undefined;
  if (!result) {
    return "Completed";
  }

  if (result.success === false) {
    const message = result.message ?? result.error;
    return typeof message === "string" ? message : "Request failed";
  }

  if (
    (toolName === "searchDirectory" ||
      toolName === "searchCommonFollowers" ||
      toolName === "searchAudience" ||
      toolName === "searchWatchlist") &&
    result.search
  ) {
    const search = result.search as {
      preview?: { totalCount?: number } | null;
      summary?: string;
    };

    const totalCount = search.preview?.totalCount;
    return typeof totalCount === "number"
      ? `Found ${totalCount.toLocaleString()} matching accounts`
      : typeof search.summary === "string" && search.summary.length > 0
        ? search.summary
        : "Search completed";
  }

  if (toolName === "createAudience") {
    const name =
      typeof result.audienceName === "string" ? result.audienceName : "audience";
    const itemsCount =
      typeof result.itemsCount === "number"
        ? `${result.itemsCount.toLocaleString()} accounts`
        : "saved";
    return `Created ${name} with ${itemsCount}`;
  }

  if (toolName === "updateUserProfile") {
    return result.success ? "Saved profile context" : "Could not save profile";
  }

  if (toolName === "analyzeFollowerQuality") {
    const summary = buildFollowerQualitySummary(result);
    return summary ?? "Follower quality analyzed";
  }

  if (typeof result.message === "string") return result.message;
  if (typeof result.hint === "string") return result.hint;
  if (typeof result.summary === "string") return result.summary;

  return "Completed";
}

// ---------------------------------------------------------------------------
// ToolResultCard — generic fallback card for intelligence/execution tool results
// ---------------------------------------------------------------------------

export function ToolResultCard({
  toolName,
  result,
  onNavigate,
}: {
  toolName: string;
  result: ToolResultRecord;
  onNavigate: (href: string) => void;
}) {
  const label = getToolLabel(toolName);
  const sections =
    toolName === "analyzeFollowerQuality"
      ? buildFollowerQualitySections(result)
      : buildToolSections(result);
  const metadata = buildToolMetadata(result);
  const ctas = extractToolCtas(result);
  const hasContent = sections.length > 0;
  const summaryMessage =
    toolName === "analyzeFollowerQuality"
      ? buildFollowerQualitySummary(result)
      : null;

  const statusMessage =
    result.success === false
      ? (typeof result.message === "string" ? result.message : null) ??
        (typeof result.error === "string" ? result.error : null) ??
        "Couldn\u2019t complete that request."
      : summaryMessage;

  return (
    <div className="compose-inset-card-pad mt-4 w-full min-w-0 space-y-4 rounded-[20px] border border-subtle-border bg-primary-card">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-2">
        <Badge
          variant="outline"
          className="border-neutral-border bg-secondary-bg text-secondary-text"
        >
          {label}
        </Badge>
        {result.success === true && (
          <Badge
            variant="outline"
            className="border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
          >
            Done
          </Badge>
        )}
        {result.success === false && (
          <Badge
            variant="outline"
            className="border-amber-500/30 bg-amber-500/10 text-amber-500"
          >
            Failed
          </Badge>
        )}
      </div>

      {/* Error or summary message */}
      {statusMessage && (
        <p className="text-sm text-secondary-text">{statusMessage}</p>
      )}

      {/* Sections */}
      {hasContent && (
        <div className="space-y-4">
          {sections.map((section) => (
            <ToolResultSection key={section.key} section={section} />
          ))}
        </div>
      )}

      {/* Scalar metadata grid (for short key/value pairs not already in sections) */}
      {!hasContent && metadata.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {metadata.map(({ key, label: metaLabel, value }) => (
            <div
              key={key}
              className="rounded-[14px] border border-subtle-border bg-secondary-bg px-3 py-2"
            >
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-tertiary-text">
                {metaLabel}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-primary-text">{value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Navigate CTA(s) */}
      {ctas.length > 0 && (
        <div className="flex flex-wrap items-start gap-2">
          {ctas.map((cta) => (
            <div key={`${cta.label}-${cta.href}`} className="flex flex-wrap items-start gap-2">
              <button
                type="button"
                onClick={() => onNavigate(cta.href)}
                className="inline-flex items-center gap-2 rounded-full bg-primary-text px-4 py-2 text-sm font-medium text-inverse-text transition-opacity hover:opacity-80"
              >
                {cta.label}
                <ArrowUpRightIcon className="h-4 w-4" />
              </button>
              {cta.description ? (
                <Badge variant="outline" className="max-w-full whitespace-normal text-secondary-text">
                  {cta.description}
                </Badge>
              ) : null}
            </div>
          ))}
        </div>
      )}
      {ctas.length === 0 && typeof result.href === "string" && result.href && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate(result.href as string)}
            className="inline-flex items-center gap-2 rounded-full bg-primary-text px-4 py-2 text-sm font-medium text-inverse-text transition-opacity hover:opacity-80"
          >
            View
            <ArrowUpRightIcon className="h-4 w-4" />
          </button>
          <Badge variant="outline" className="text-secondary-text">
            {result.href as string}
          </Badge>
        </div>
      )}
    </div>
  );
}
