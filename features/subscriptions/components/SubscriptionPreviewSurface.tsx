"use client";

import { cn } from "@/lib/utils";

interface SubscriptionPreviewSurfaceProps {
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
}

export function SubscriptionPreviewSurface({
  children,
  className,
  contentClassName,
}: SubscriptionPreviewSurfaceProps) {
  return (
    <div className={cn("relative isolate", className)}>
      <div
        className={cn(
          "pointer-events-none select-none origin-top scale-[0.992] opacity-60 saturate-50",
          contentClassName
        )}
        aria-hidden="true"
      >
        {children}
      </div>
      <div
        className="absolute inset-0 bg-gradient-to-b from-white/10 via-white/20 to-white/50 dark:from-black/10 dark:via-black/20 dark:to-black/40"
        aria-hidden="true"
      />
    </div>
  );
}
