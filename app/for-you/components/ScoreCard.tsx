"use client";

import { useEffect, useState } from "react";
import { Users, Paintbrush, Target } from "@/components/icons";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface ScoreCardProps {
  score?: number;
  /** Optional sub-scores for the 3 metrics (0-5 scale). Falls back to main score if not provided. */
  audienceScore?: number;
  creativityScore?: number;
  reachScore?: number;
}

function getStatusDescription(score: number): string {
  const scoreOut5 = score / 20;
  if (scoreOut5 >= 4)
    return "You're at the top. Keep compounding your advantage.";
  if (scoreOut5 >= 3)
    return "Strong momentum. A few more moves and you'll be elite.";
  if (scoreOut5 >= 2)
    return "You're gaining traction. Double down on what's working.";
  if (scoreOut5 >= 1)
    return "Your influence is retail-heavy with limited high-impact followers.";
  return "Your profile is early-stage. Fixing the basics unlocks faster, compounding growth.";
}

/** Apple-style activity rings: concentric arcs with rounded ends, animate on mount */
function ActivityRings({
  outerProgress,
  middleProgress,
  innerProgress,
  size = 120,
}: {
  outerProgress: number;
  middleProgress: number;
  innerProgress: number;
  size?: number;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setMounted(true), 50);
    return () => clearTimeout(id);
  }, []);

  const strokeWidthOuter = 12;
  const strokeWidthMiddle = 10;
  const strokeWidthInner = 8;

  const rOuter = (size - strokeWidthOuter) / 2;
  const rMiddle = rOuter - strokeWidthOuter / 2 - strokeWidthMiddle / 2;
  const rInner = rMiddle - strokeWidthMiddle / 2 - strokeWidthInner / 2;

  const circumference = (r: number) => 2 * Math.PI * r;
  const strokeDashOffset = (r: number, progress: number) =>
    circumference(r) * (1 - Math.min(1, Math.max(0, mounted ? progress : 0)));

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="flex-shrink-0"
    >
      {/* Dull circular background behind rings */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={rOuter + strokeWidthOuter / 2 + 2}
        fill="var(--secondary-bg)"
      />
      <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
        {/* Outer ring: dull track (red-bg) + bright progress (red) */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={rOuter}
          fill="none"
          stroke="var(--red-bg)"
          strokeWidth={strokeWidthOuter}
          strokeLinecap="round"
          strokeDasharray={circumference(rOuter)}
          strokeDashoffset={0}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={rOuter}
          fill="none"
          stroke="var(--red)"
          strokeWidth={strokeWidthOuter}
          strokeLinecap="round"
          strokeDasharray={circumference(rOuter)}
          strokeDashoffset={strokeDashOffset(rOuter, outerProgress)}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
        {/* Middle ring: dull track (green-bg) + bright progress (green) */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={rMiddle}
          fill="none"
          stroke="var(--green-bg)"
          strokeWidth={strokeWidthMiddle}
          strokeLinecap="round"
          strokeDasharray={circumference(rMiddle)}
          strokeDashoffset={0}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={rMiddle}
          fill="none"
          stroke="var(--green)"
          strokeWidth={strokeWidthMiddle}
          strokeLinecap="round"
          strokeDasharray={circumference(rMiddle)}
          strokeDashoffset={strokeDashOffset(rMiddle, middleProgress)}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
        {/* Inner ring: dull track (blue-bg) + bright progress (blue) */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={rInner}
          fill="none"
          stroke="var(--blue-bg)"
          strokeWidth={strokeWidthInner}
          strokeLinecap="round"
          strokeDasharray={circumference(rInner)}
          strokeDashoffset={0}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={rInner}
          fill="none"
          stroke="var(--blue)"
          strokeWidth={strokeWidthInner}
          strokeLinecap="round"
          strokeDasharray={circumference(rInner)}
          strokeDashoffset={strokeDashOffset(rInner, innerProgress)}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </g>
    </svg>
  );
}

function MetricIndicator({
  icon: Icon,
  label,
  score,
  iconColorClass,
}: {
  icon: React.ElementType;
  label: string;
  score: string;
  iconColorClass: string;
}) {
  return (
    <div className="table-chip inline-flex items-center gap-2 px-3 py-1.5">
      <Icon className={`h-4 w-4 ${iconColorClass}`} />
      <span className="text-xs font-medium text-primary-text">{label}</span>
      <span className={`text-xs font-semibold ${iconColorClass}`}>{score}</span>
    </div>
  );
}

export function ScoreCard({
  score,
  audienceScore,
  creativityScore,
  reachScore,
}: ScoreCardProps) {
  const rawScore = score ?? 0;
  const scoreOut5 = (rawScore / 20).toFixed(1);
  const description = getStatusDescription(rawScore);

  // Derive ring progress from score (0-100 -> 0-1)
  const baseProgress = rawScore / 100;
  const outerProgress = baseProgress;
  const middleProgress = Math.min(1, baseProgress * 0.9);
  const innerProgress = Math.min(1, baseProgress * 0.75);

  // Sub-scores (0-5 scale) - use main score if not provided
  const audScore = audienceScore ?? rawScore / 20;
  const creatScore = creativityScore ?? rawScore / 20;
  const reachSc = reachScore ?? rawScore / 20;
  const scoreStr = (s: number) => `${Math.min(5, Math.max(0, s)).toFixed(1)}/05`;

  return (
    <section className="section-surface">
      <div className="mb-4 flex items-center gap-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-red" aria-hidden />
        <h2 className="text-sm leading-tight font-medium text-red">
          Dope score
        </h2>
      </div>
      <div className="flex w-full flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 max-w-md flex-col items-start justify-center">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[2.75rem] leading-none font-heading font-medium tabular-nums text-primary-text">
              {scoreOut5}
            </span>
            <span className="text-[2rem] leading-none font-heading text-secondary-text tabular-nums">/05</span>
          </div>
          <p className="body-readable mt-4 text-base text-primary-text leading-snug">
            {description}
          </p>
        </div>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8">
          <TooltipProvider delayDuration={0}>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex-shrink-0 flex items-center justify-center cursor-pointer">
                  <ActivityRings
                    outerProgress={outerProgress}
                    middleProgress={middleProgress}
                    innerProgress={innerProgress}
                    size={106}
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent
                side="top"
                align="center"
                className="font-sans"
              >
                <div className="space-y-2 py-1">
                  <p className="text-sm text-secondary-text">
                    Your Dope Score measures community, attention, and content quality.
                  </p>
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: "var(--red)" }}
                    />
                    <span className="text-sm">
                      Community: {(outerProgress * 5).toFixed(1)}/5
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: "var(--green)" }}
                    />
                    <span className="text-sm">
                      Attention: {(middleProgress * 5).toFixed(1)}/5
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: "var(--blue)" }}
                    />
                    <span className="text-sm">
                      Content: {(innerProgress * 5).toFixed(1)}/5
                    </span>
                  </div>
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <div className="flex shrink-0 flex-col gap-2.5">
            <MetricIndicator
              icon={Users}
              label="Community"
              score={scoreStr(audScore)}
              iconColorClass="text-yellow"
            />
            <MetricIndicator
              icon={Paintbrush}
              label="Attention"
              score={scoreStr(creatScore)}
              iconColorClass="text-[#AF52DE]"
            />
            <MetricIndicator
              icon={Target}
              label="Content"
              score={scoreStr(reachSc)}
              iconColorClass="text-[#5856D6]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
