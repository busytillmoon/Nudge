"use client";

import { useEffect, useId, useState } from "react";
import { motion, useSpring, useTransform } from "framer-motion";

interface ScoreRingProps {
  score: number; // 0-10
  size?: number;
  strokeWidth?: number;
  label?: string;
}

function getScoreColor(score: number): string {
  if (score >= 8) return "var(--green)";
  if (score >= 6) return "var(--green)";
  if (score >= 4) return "var(--yellow)";
  return "var(--red)";
}

function getScoreGlow(score: number): string {
  if (score >= 8) return "var(--green)";
  if (score >= 6) return "var(--green)";
  if (score >= 4) return "var(--yellow)";
  return "var(--red)";
}

export function ScoreRing({ score, size = 120, strokeWidth = 7, label = "Profile Score" }: ScoreRingProps) {
  const id = useId();
  const gradientId = `scoreGrad_${id}`;
  const glowId = `scoreGlow_${id}`;

  const CENTER = size / 2;
  const RADIUS = (size - strokeWidth * 2) / 2;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
  const progress = (score / 10) * 100;

  // Animated spring for the ring sweep
  const springProgress = useSpring(0, {
    stiffness: 40,
    damping: 15,
    mass: 1,
  });

  // Animated counter for the score number
  const springScore = useSpring(0, {
    stiffness: 40,
    damping: 15,
    mass: 1,
  });

  const displayScore = useTransform(springScore, (v) => v.toFixed(1));
  const dashOffset = useTransform(
    springProgress,
    (v) => CIRCUMFERENCE * (1 - v / 100)
  );

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Small delay for dramatic effect
    const timer = setTimeout(() => {
      springProgress.set(progress);
      springScore.set(score);
      setMounted(true);
    }, 300);
    return () => clearTimeout(timer);
  }, [score, progress, springProgress, springScore]);

  const color = getScoreColor(score);
  const glowColor = getScoreGlow(score);

  return (
    <div className="flex flex-col items-center gap-1.5" style={{ width: size }}>
      {/* Label above ring — never clipped */}
      <span className="text-2xs font-semibold uppercase tracking-[0.18em] text-secondary-text whitespace-nowrap">
        {label}
      </span>

      {/* Ring container */}
      <div className="relative" style={{ width: size, height: size }}>
        {/* Glow effect behind the ring */}
        <div
          className="absolute inset-0 rounded-full blur-xl transition-opacity duration-1000"
          style={{
            backgroundColor: glowColor,
            opacity: mounted ? 0.25 : 0,
          }}
        />

        <svg
          viewBox={`0 0 ${size} ${size}`}
          width={size}
          height={size}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="relative z-10"
        >
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={color} stopOpacity="1" />
              <stop offset="100%" stopColor={color} stopOpacity="0.6" />
            </linearGradient>
            <filter id={glowId}>
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Background track */}
          <circle
            cx={CENTER}
            cy={CENTER}
            r={RADIUS}
            fill="none"
            strokeWidth={strokeWidth}
            className="stroke-subtle-border"
            strokeLinecap="round"
          />

          {/* Progress arc */}
          <motion.circle
            cx={CENTER}
            cy={CENTER}
            r={RADIUS}
            fill="none"
            strokeWidth={strokeWidth}
            stroke={`url(#${gradientId})`}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            style={{ strokeDashoffset: dashOffset }}
            transform={`rotate(-90 ${CENTER} ${CENTER})`}
            filter={`url(#${glowId})`}
          />

          {/* Inner circle subtle background */}
          <circle
            cx={CENTER}
            cy={CENTER}
            r={RADIUS - strokeWidth - 8}
            className="fill-secondary-bg"
            opacity="0.5"
          />
        </svg>

        {/* Center content — score only, no label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center z-20">
          <div className="flex items-baseline gap-0.5">
            <motion.span
              className="text-2xl font-bold tabular-nums"
              style={{ color }}
            >
              {displayScore}
            </motion.span>
            <span className="text-sm text-tertiary-text">/10</span>
          </div>
        </div>
      </div>
    </div>
  );
}
