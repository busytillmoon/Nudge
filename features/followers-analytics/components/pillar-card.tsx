"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown } from "@/components/icons";
import type { LucideIcon } from "@/components/icons";

interface SubMetric {
  score: number;
  max: number;
  detail: string;
}

interface PillarCardProps {
  title: string;
  icon: LucideIcon;
  score: number;
  max: number;
  subMetrics: Record<string, SubMetric>;
  index: number; // for stagger animation
}

function getBarColor(ratio: number): string {
  if (ratio >= 0.75) return "var(--green)";
  if (ratio >= 0.5) return "var(--yellow)";
  return "var(--red)";
}

function formatSubMetricLabel(key: string): string {
  return key
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function PillarCard({
  title,
  icon: Icon,
  score,
  max,
  subMetrics,
  index,
}: PillarCardProps) {
  const [expanded, setExpanded] = useState(false);
  const ratio = score / max;
  const barColor = getBarColor(ratio);
  const percentage = Math.round(ratio * 100);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 + index * 0.1, duration: 0.4, ease: "easeOut" }}
      className="bg-secondary-bg rounded-xl border border-subtle-border p-3 hover:border-neutral-border transition-all duration-200 cursor-pointer group"
      onClick={() => setExpanded(!expanded)}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center"
            style={{ backgroundColor: `${barColor}15` }}
          >
            <Icon className="w-3.5 h-3.5" style={{ color: barColor }} />
          </div>
          <span className="text-sm font-semibold text-primary-text">{title}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-base font-bold" style={{ color: barColor }}>
            {score}
          </span>
          <span className="text-xs text-tertiary-text">/{max}</span>
          <motion.div
            animate={{ rotate: expanded ? 180 : 0 }}
            transition={{ duration: 0.2 }}
          >
            <ChevronDown className="w-4 h-4 text-tertiary-text" />
          </motion.div>
        </div>
      </div>

      {/* Main progress bar */}
      <div className="relative h-1.5 rounded-full bg-tertiary-bg overflow-hidden">
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{ backgroundColor: barColor }}
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ delay: 0.6 + index * 0.1, duration: 0.8, ease: "easeOut" }}
        />
      </div>

      {/* Expanded sub-metrics */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="pt-3 space-y-2.5 border-t border-subtle-border mt-2">
              {Object.entries(subMetrics).map(([key, metric]) => {
                const subRatio = metric.score / metric.max;
                const subColor = getBarColor(subRatio);
                const subPct = Math.round(subRatio * 100);

                return (
                  <div key={key}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-secondary-text">
                        {formatSubMetricLabel(key)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className="text-xs font-semibold"
                          style={{ color: subColor }}
                        >
                          {metric.score}
                        </span>
                        <span className="text-2xs text-tertiary-text">
                          /{metric.max}
                        </span>
                      </div>
                    </div>
                    <div className="relative h-1.5 rounded-full bg-tertiary-bg overflow-hidden">
                      <motion.div
                        className="absolute inset-y-0 left-0 rounded-full"
                        style={{ backgroundColor: subColor }}
                        initial={{ width: 0 }}
                        animate={{ width: `${subPct}%` }}
                        transition={{ duration: 0.5, ease: "easeOut" }}
                      />
                    </div>
                    <p className="text-2xs text-tertiary-text mt-0.5">
                      {metric.detail}
                    </p>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
