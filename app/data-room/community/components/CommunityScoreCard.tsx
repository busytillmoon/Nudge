"use client";

import { useEffect, useState } from "react";
import { motion, useSpring, useTransform } from "framer-motion";
import { DonutChart } from "./DonutChart";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

function getScoreColor(score: number, max: number): string {
  const ratio = max > 0 ? score / max : 0;
  if (ratio >= 0.8) return "var(--green)";
  if (ratio >= 0.6) return "var(--green)";
  if (ratio >= 0.4) return "var(--yellow)";
  return "var(--red)";
}

function getScoreBand(score: number, max: number): string {
  const ratio = max > 0 ? score / max : 0;
  if (ratio >= 0.75) return "Strong community";
  if (ratio >= 0.45) return "Moderate community";
  return "Weak community";
}

export type DonutViewType = "geography" | "category" | "value-accounts";

interface CommunityScoreCardProps {
  score: number;
  max: number;
  engagementMetric?: string;
  topRegions?: Record<string, number> | null;
  categoryData?: Record<string, number> | null;
  valueAccountsData?: Record<string, number> | null;
}

export function CommunityScoreCard({
  score,
  max,
  engagementMetric,
  topRegions,
  categoryData,
  valueAccountsData,
}: CommunityScoreCardProps) {
  const [donutView, setDonutView] = useState<DonutViewType>("geography");

  const springScore = useSpring(0, { stiffness: 40, damping: 15, mass: 1 });
  const displayScore = useTransform(springScore, (v) => v.toFixed(1));
  const color = getScoreColor(score, max);

  const hasGeography = topRegions && Object.keys(topRegions).length > 0;
  const hasCategory = categoryData && Object.keys(categoryData).length > 0;
  const hasValueAccounts =
    valueAccountsData && Object.keys(valueAccountsData).length > 0;
  const hasDonutData = hasGeography || hasCategory || hasValueAccounts;

  const donutData =
    donutView === "geography" && hasGeography
      ? topRegions
      : donutView === "category" && hasCategory
        ? categoryData
        : hasValueAccounts
          ? valueAccountsData
          : null;

  const donutTitle =
    donutView === "geography"
      ? "Top geography"
      : donutView === "category"
        ? "Category"
        : "Value accounts";

  const scoreInsight =
    engagementMetric?.trim() ||
    "Build stronger repeat interactions by increasing returning high-quality followers.";

  useEffect(() => {
    if (donutView === "geography" && !hasGeography) {
      if (hasCategory) setDonutView("category");
      else if (hasValueAccounts) setDonutView("value-accounts");
    } else if (donutView === "category" && !hasCategory && hasValueAccounts) {
      setDonutView("value-accounts");
    }
  }, [hasGeography, hasCategory, hasValueAccounts, donutView]);

  useEffect(() => {
    const timer = setTimeout(() => springScore.set(score), 300);
    return () => clearTimeout(timer);
  }, [score, springScore]);

  return (
    <div
      className={cn("grid grid-cols-1 gap-4 items-stretch xl:grid-cols-[1.15fr_1fr]")}
    >
      <article className="surface-card rounded-2xl p-5 h-full">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-secondary-text">Community score</p>
          <span className="rounded-full border border-subtle-border px-2.5 py-1 text-sm text-secondary-text">
            {getScoreBand(score, max)}
          </span>
        </div>

        <div className="mt-3 flex items-baseline gap-1.5">
          <motion.span
            className="text-[2.75rem] leading-none font-heading font-medium tabular-nums"
            style={{ color }}
          >
            {displayScore}
          </motion.span>
          <span className="text-[2rem] leading-none font-heading text-secondary-text tabular-nums">/{max}</span>
        </div>

        <div className="mt-4 h-2 rounded-full bg-tertiary-bg">
          <div
            className="h-2 rounded-full"
            style={{
              width: `${Math.max(0, Math.min(100, (score / Math.max(max, 1)) * 100))}%`,
              backgroundColor: color,
            }}
          />
        </div>

        <p className="mt-4 body-readable text-base leading-snug text-primary-text">{scoreInsight}</p>
      </article>

      {hasDonutData ? (
        <article className="surface-card rounded-2xl p-5 h-full">
          <div className="flex min-h-8 flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-secondary-text">{donutTitle}</p>
            <Select
              value={
                donutView === "geography" && hasGeography
                  ? "geography"
                  : donutView === "category" && hasCategory
                    ? "category"
                    : "value-accounts"
              }
              onValueChange={(v) => setDonutView(v as DonutViewType)}
            >
              <SelectTrigger className="control-btn h-8 w-[170px] rounded-full border-neutral-border bg-secondary-bg px-3 text-sm shadow-[var(--table-chip-shadow)]">
                <SelectValue placeholder="View" />
              </SelectTrigger>
              <SelectContent>
                {hasGeography && (
                  <SelectItem value="geography">Geography</SelectItem>
                )}
                {hasCategory && <SelectItem value="category">Category</SelectItem>}
                {hasValueAccounts && (
                  <SelectItem value="value-accounts">Low/Mid/High Value</SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>

          {donutData && (
            <div className="mt-4 flex items-center justify-center py-1">
              <div className="origin-center scale-100">
                <DonutChart data={donutData} showTitle={false} />
              </div>
            </div>
          )}
        </article>
      ) : (
        <article className="surface-card rounded-2xl p-5 h-full">
          <p className="text-sm text-secondary-text">Top geography</p>
          <div className="mt-4 flex items-center justify-center rounded-xl border border-subtle-border bg-secondary-bg/70 py-8">
            <p className="text-sm text-secondary-text">No geography data yet</p>
          </div>
        </article>
      )}
    </div>
  );
}
