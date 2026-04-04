"use client";

import { Badge } from "@/components/ui/badge";
import { ArrowUpRightIcon } from "@/components/icons";
import { formatCommonFollowersFacetValue } from "@/features/competitors/common-followers-value-labels";
import type { AskAIPreviewItem, AskAISearchResult } from "@/features/agent/shared";

function getSourceLabel(source: string, sourceName?: string): string {
  switch (source) {
    case "directory":
      return "Directory";
    case "common_followers":
      return `Common Followers of "${sourceName}"`;
    case "audience":
      return `Saved List: ${sourceName}`;
    case "watchlist":
      return `Watchlist: ${sourceName}`;
    default:
      return source;
  }
}

function getSourceCTA(source: string): string {
  switch (source) {
    case "directory":
      return "Open in Directory";
    case "common_followers":
      return "Open in Common Followers";
    case "audience":
      return "Open Saved List";
    case "watchlist":
      return "Open Watchlist";
    default:
      return "Open";
  }
}

function getSourceBadgeClasses(source: string): string {
  switch (source) {
    case "directory":
      return "border-red/30 bg-red/10 text-red";
    case "common_followers":
      return "border-blue-500/30 bg-blue-500/10 text-blue-500";
    case "audience":
      return "border-green-500/30 bg-green-500/10 text-green-500";
    case "watchlist":
      return "border-amber-500/30 bg-amber-500/10 text-amber-500";
    default:
      return "border-neutral-border bg-secondary-bg text-secondary-text";
  }
}

function PreviewItemRow({ item }: { item: AskAIPreviewItem }) {
  return (
    <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,0.8fr)] items-center gap-2 rounded-[14px] border border-subtle-border bg-primary-card px-2 py-2">
      <div className="flex min-w-0 items-center gap-2">
        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary-bg text-[13px] font-medium text-secondary-text">
          {(item.name || item.handle).slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium text-primary-text">{item.name}</p>
          <p className="truncate text-[12px] text-tertiary-text">{item.handle}</p>
        </div>
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap gap-1">
          {item.tags.slice(0, 2).map((tag) => (
            <Badge
              key={`${item.handle}-${tag}`}
              variant="outline"
              className="text-[12px] text-secondary-text"
            >
              {formatCommonFollowersFacetValue(tag)}
            </Badge>
          ))}
        </div>
      </div>
      <p className="text-right text-[13px] text-tertiary-text">
        {item.followers.toLocaleString()}
      </p>
      <p className="text-right text-[13px] text-tertiary-text">{item.qualityScore}</p>
    </div>
  );
}

export function SearchResultCard({
  search,
  onNavigate,
}: {
  search: AskAISearchResult;
  onNavigate: (href: string) => void;
}) {
  const previewItems = search.preview?.items ?? [];
  const previewTotalCount = search.preview?.totalCount;
  const hasPreviewRows = previewItems.length > 0;

  return (
    <div className="compose-inset-card-pad mt-4 w-full min-w-0 space-y-4 rounded-[20px] border border-subtle-border bg-primary-card">
      {/* Source badge */}
      <div className="flex flex-wrap gap-2">
        <Badge
          variant="outline"
          className={getSourceBadgeClasses(search.source)}
        >
          {getSourceLabel(search.source, search.sourceName)}
        </Badge>
      </div>

      {/* Filter labels */}
      {search.filterLabels.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {search.filterLabels.map((label) => (
            <Badge
              key={label}
              variant="outline"
              className="border-red/20 bg-red/5 text-secondary-text"
            >
              {label}
            </Badge>
          ))}
        </div>
      )}

      {/* Summary */}
      <div className="space-y-1">
        <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
          Summary
        </p>
        <p className="text-sm text-secondary-text">{search.summary}</p>
      </div>

      {/* Assumptions */}
      {search.assumptions.length > 0 && (
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
            Assumptions
          </p>
          {search.assumptions.map((assumption) => (
            <p key={assumption} className="text-sm text-secondary-text">
              {assumption}
            </p>
          ))}
        </div>
      )}

      {/* Preview */}
      {search.preview ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium text-primary-text">
              {typeof previewTotalCount === "number"
                ? `${previewTotalCount.toLocaleString()} matching ${
                    previewTotalCount === 1 ? "account" : "accounts"
                  }`
                : "Preview"}
            </p>
            <p className="text-xs text-tertiary-text">
              Previewing {previewItems.length}
            </p>
          </div>

          {hasPreviewRows ? (
            <div className="space-y-1">
              <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,0.8fr)] gap-2 px-2 py-1 text-[13px] font-medium uppercase tracking-wide text-tertiary-text">
                <span>Account</span>
                <span>Tags</span>
                <span className="text-right">Followers</span>
                <span className="text-right">Smarts</span>
              </div>
              {previewItems.map((item) => (
                <PreviewItemRow key={item.handle} item={item} />
              ))}
            </div>
          ) : (
            <div className="rounded-[16px] border border-dashed border-subtle-border bg-secondary-bg px-4 py-3 text-sm text-secondary-text">
              No preview rows were returned for this result yet. You can still open it directly.
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-[16px] border border-dashed border-subtle-border bg-secondary-bg px-4 py-3 text-sm text-secondary-text">
          Preview unavailable right now. You can still open the result directly.
        </div>
      )}

      {/* CTA */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onNavigate(search.href)}
          className="inline-flex items-center gap-2 rounded-full bg-primary-text px-4 py-2 text-sm font-medium text-inverse-text transition-opacity hover:opacity-80"
        >
          {getSourceCTA(search.source)}
          <ArrowUpRightIcon className="h-4 w-4" />
        </button>
        <Badge variant="outline" className="text-secondary-text">
          {search.href}
        </Badge>
      </div>
    </div>
  );
}
