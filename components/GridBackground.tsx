"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface GridBackgroundProps {
  className?: string;
  opacity?: number;
  size?: number;
  strokeWidth?: number;
}

export default function GridBackground({
  className = "",
  opacity = 0.15,
  size = 24,
  strokeWidth = 1,
}: GridBackgroundProps) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Ensure we only use theme after hydration to prevent mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  // Default to light theme color for SSR to match initial render
  // This will be updated after hydration if theme is dark
  const isDark = mounted && resolvedTheme === "dark";
  const gridColor = isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.08)";

  return (
    <div
      className={cn("absolute inset-0 pointer-events-none", className)}
      style={{
        backgroundImage: `
          linear-gradient(${gridColor} ${strokeWidth}px, transparent ${strokeWidth}px),
          linear-gradient(90deg, ${gridColor} ${strokeWidth}px, transparent ${strokeWidth}px)
        `,
        backgroundSize: `${size}px ${size}px`,
        opacity: opacity,
      }}
    />
  );
}

