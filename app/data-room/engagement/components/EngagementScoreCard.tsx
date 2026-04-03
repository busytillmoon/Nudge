"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, useSpring, useTransform } from "framer-motion";
import { DonutChart } from "@/app/data-room/community/components/DonutChart";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { CircleHelp } from "@/components/icons";

function getScoreColor(score: number, max: number): string {
  const ratio = max > 0 ? score / max : 0;
  if (ratio >= 0.75) return "var(--green)";
  if (ratio >= 0.45) return "var(--yellow)";
  return "var(--red)";
}

function getScoreBand(score: number, max: number): string {
  const ratio = max > 0 ? score / max : 0;
  if (ratio >= 0.75) return "High momentum";
  if (ratio >= 0.45) return "Building momentum";
  return "Needs momentum";
}

export type EngagementDonutViewType = "engagement-by-type" | "top-tags";

/** Aggregated engagement by type from X posts */
export interface EngagementBreakdown {
  likes: number;
  comments: number;
  reposts: number;
  saves: number;
  quotes: number;
}

interface EngagementScoreCardProps {
  score: number;
  max: number;
  /** Insight about content performance, e.g. from first sub_metric */
  contentInsight?: string;
  /** Breakdown of engagement types from user's posts */
  engagementBreakdown?: EngagementBreakdown | null;
  /** Tag counts from mentions/hashtags/cashtags */
  topTagsData?: Record<string, number> | null;
}

const EMPTY_ENGAGEMENT_BREAKDOWN: EngagementBreakdown = {
  likes: 0,
  comments: 0,
  reposts: 0,
  saves: 0,
  quotes: 0,
};

const EMPTY_TOP_TAGS: Record<string, number> = {};

function buildDonutDataFromBreakdown(
  breakdown: EngagementBreakdown
): Record<string, number> {
  const data: Record<string, number> = {};
  if (breakdown.likes > 0) data["Likes"] = breakdown.likes;
  if (breakdown.comments > 0) data["Comments"] = breakdown.comments;
  if (breakdown.reposts > 0) data["Reposts"] = breakdown.reposts;
  if (breakdown.saves > 0) data["Saves"] = breakdown.saves;
  if (breakdown.quotes > 0) data["Quotes"] = breakdown.quotes;
  return data;
}

function buildTopTagsDonutData(tags: Record<string, number>): Record<string, number> {
  const sortedEntries = Object.entries(tags)
    .filter(([, value]) => value > 0)
    .sort((a, b) => b[1] - a[1]);

  const topThree = sortedEntries.slice(0, 3);
  const othersTotal = sortedEntries
    .slice(3)
    .reduce((sum, [, value]) => sum + value, 0);

  const result: Record<string, number> = {};
  topThree.forEach(([tag, value]) => {
    result[tag] = value;
  });

  if (othersTotal > 0) {
    result["Others"] = othersTotal;
  }

  return result;
}

function getTopEntry(data: Record<string, number>): [string, number] {
  const entries = Object.entries(data);
  if (!entries.length) return ["-", 0];
  return entries.sort((a, b) => b[1] - a[1])[0];
}

export function EngagementScoreCard({
  score,
  max,
  contentInsight,
  engagementBreakdown,
  topTagsData,
}: EngagementScoreCardProps) {
  const [donutView, setDonutView] = useState<EngagementDonutViewType>(
    () =>
      (topTagsData && Object.keys(topTagsData).length > 0
        ? "top-tags"
        : "engagement-by-type") as EngagementDonutViewType
  );

  const springScore = useSpring(0, { stiffness: 40, damping: 15, mass: 1 });
  const displayScore = useTransform(springScore, (v) => v.toFixed(1));
  const color = getScoreColor(score, max);

  const hasEngagementBreakdown =
    engagementBreakdown &&
    (engagementBreakdown.likes > 0 ||
      engagementBreakdown.comments > 0 ||
      engagementBreakdown.reposts > 0 ||
      engagementBreakdown.saves > 0 ||
      engagementBreakdown.quotes > 0);
  const hasTopTags = topTagsData && Object.keys(topTagsData).length > 0;

  const finalBreakdown = hasEngagementBreakdown
    ? engagementBreakdown!
    : EMPTY_ENGAGEMENT_BREAKDOWN;
  const finalTags = hasTopTags ? topTagsData! : EMPTY_TOP_TAGS;

  const donutData =
    donutView === "top-tags"
      ? buildTopTagsDonutData(finalTags)
      : buildDonutDataFromBreakdown(finalBreakdown);

  const donutTitle =
    donutView === "top-tags" ? "Top account tags" : "Engagement by type";

  const totalInteractions = useMemo(
    () => Object.values(finalBreakdown).reduce((sum, value) => sum + value, 0),
    [finalBreakdown]
  );

  const highSignalActions =
    finalBreakdown.comments + finalBreakdown.reposts + finalBreakdown.quotes;
  const highSignalShare =
    totalInteractions > 0
      ? Math.round((highSignalActions / totalInteractions) * 100)
      : 0;

  const [dominantType, dominantValue] = useMemo(
    () => getTopEntry(buildDonutDataFromBreakdown(finalBreakdown)),
    [finalBreakdown]
  );

  useEffect(() => {
    if (donutView === "top-tags" && !hasTopTags) {
      setDonutView("engagement-by-type");
    }
  }, [donutView, hasTopTags]);

  useEffect(() => {
    const timer = setTimeout(() => springScore.set(score), 300);
    return () => clearTimeout(timer);
  }, [score, springScore]);

  return (
    <section className="section-surface">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-primary-text">
            Engagement scorecard
          </h2>
          <p className="text-sm text-secondary-text">
            Snapshot of your current engagement quality and where to focus next.
          </p>
        </div>
        <span className="rounded-full border border-subtle-border px-2.5 py-1 text-sm text-secondary-text">
          {getScoreBand(score, max)}
        </span>
      </div>

      <article className="mt-4 rounded-xl border border-subtle-border bg-primary-bg p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.15fr_1fr]">
          <div>
            <div className="flex min-h-8 items-center">
              <p className="text-sm text-secondary-text">Engagement score</p>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <motion.span
                className="text-[2.75rem] leading-none font-heading font-medium tabular-nums"
                style={{ color }}
              >
                {displayScore}
              </motion.span>
              <span className="text-[2rem] leading-none font-heading text-secondary-text tabular-nums">/{max}</span>
            </div>

            <div className="mt-3 h-2 rounded-full bg-tertiary-bg">
              <div
                className="h-2 rounded-full"
                style={{
                  width: `${Math.max(0, Math.min(100, (score / Math.max(max, 1)) * 100))}%`,
                  backgroundColor: color,
                }}
              />
            </div>

            <p className="mt-4 body-readable text-base leading-snug text-primary-text">
              {contentInsight}
            </p>

            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
              <div className="rounded-md border border-subtle-border bg-secondary-bg p-2">
                <p className="text-xs text-tertiary-text">Total interactions</p>
                <p className="mt-1 text-sm font-semibold text-primary-text tabular-nums">
                  {totalInteractions.toLocaleString()}
                </p>
              </div>
              <div className="rounded-md border border-subtle-border bg-secondary-bg p-2">
                <p className="flex items-center gap-1 text-xs text-tertiary-text">
                  High-signal share
                  <TooltipProvider delayDuration={120}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          className="inline-flex text-tertiary-text transition-colors hover:text-primary-text"
                          aria-label="What is high-signal share"
                        >
                          <CircleHelp className="h-3.5 w-3.5" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-[220px] text-xs leading-relaxed">
                        High-signal share = (comments + reposts + quotes) / total
                        interactions.
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </p>
                <p className="mt-1 text-sm font-semibold text-primary-text tabular-nums">
                  {highSignalShare}%
                </p>
              </div>
              <div className="rounded-md border border-subtle-border bg-secondary-bg p-2">
                <p className="text-xs text-tertiary-text">Dominant type</p>
                <p className="mt-1 text-sm font-semibold text-primary-text">
                  {dominantType}
                  <span className="ml-1 text-xs text-secondary-text tabular-nums">
                    ({dominantValue.toLocaleString()})
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div className="flex h-full flex-col border-t border-subtle-border pt-4 xl:border-l xl:border-t-0 xl:pl-4 xl:pt-0">
            <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-tertiary-text">{donutTitle}</p>
              <Select
                value={donutView}
                onValueChange={(v) => setDonutView(v as EngagementDonutViewType)}
              >
                <SelectTrigger className="h-8 w-[170px] border-subtle-border text-xs">
                  <SelectValue placeholder="View" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="engagement-by-type">Engagement by type</SelectItem>
                  <SelectItem value="top-tags">Top account tags</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-1 items-center justify-center">
              <div className="origin-center scale-110">
                <DonutChart data={donutData} showTitle={false} />
              </div>
            </div>
          </div>
        </div>
      </article>
    </section>
  );
}
