"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface TitleCompetitorAvatarsProps {
  handles: string[];
  imageMap?: Map<string, string>;
  labelMap?: Map<string, string>;
  maxVisible?: number;
  className?: string;
}

function CompetitorAvatar({
  handle,
  imageSrc,
  index,
}: {
  handle: string;
  imageSrc: string;
  index: number;
}) {
  const [hasError, setHasError] = useState(false);
  const normalizedHandle = handle.replace("@", "").trim();
  const fallbackLetter = normalizedHandle.charAt(0).toUpperCase() || "?";

  return (
    <span
      className="relative inline-flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full border border-subtle-border bg-secondary-bg ring-2 ring-primary-bg"
      style={{ zIndex: 30 - index }}
      title={`@${normalizedHandle}`}
    >
      {!hasError ? (
        <img
          src={imageSrc}
          alt={`@${normalizedHandle}`}
          className="h-full w-full object-cover"
          loading="lazy"
          onError={() => setHasError(true)}
        />
      ) : (
        <span className="text-2xs font-semibold text-secondary-text">
          {fallbackLetter}
        </span>
      )}
    </span>
  );
}

export default function TitleCompetitorAvatars({
  handles,
  imageMap,
  labelMap,
  maxVisible = 2,
  className,
}: TitleCompetitorAvatarsProps) {
  const uniqueHandles = useMemo(() => {
    return Array.from(
      new Set(
        handles
          .map((h) => h?.replace("@", "").trim())
          .filter((h): h is string => Boolean(h))
      )
    );
  }, [handles]);

  if (uniqueHandles.length === 0) {
    return null;
  }

  const visibleHandles = uniqueHandles.slice(0, maxVisible);
  const remainingCount = uniqueHandles.length - visibleHandles.length;
  const remainingLabels = uniqueHandles
    .slice(maxVisible)
    .map((handle) => labelMap?.get(handle.toLowerCase()) || `@${handle}`);

  return (
    <span className={cn("inline-flex items-center", className)}>
      <TooltipProvider delayDuration={120}>
        <span className="inline-flex -space-x-1">
          {visibleHandles.map((handle, idx) => {
            const fromMap = imageMap?.get(handle.toLowerCase());
            const src =
              fromMap ||
              `https://unavatar.io/x/${encodeURIComponent(handle)}?fallback=false`;
            const label = labelMap?.get(handle.toLowerCase()) || `@${handle}`;

            return (
              <Tooltip key={handle}>
                <TooltipTrigger asChild>
                  <span>
                    <CompetitorAvatar
                      handle={handle}
                      imageSrc={src}
                      index={idx}
                    />
                  </span>
                </TooltipTrigger>
                <TooltipContent side="top">
                  <span className="text-xs">{label}</span>
                </TooltipContent>
              </Tooltip>
            );
          })}
        </span>
      </TooltipProvider>

      {remainingCount > 0 ? (
        <TooltipProvider delayDuration={120}>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="ml-1 inline-flex h-7 min-w-7 items-center justify-center rounded-full border border-subtle-border bg-secondary-bg px-1 text-xs font-semibold text-secondary-text">
                +{remainingCount}
              </span>
            </TooltipTrigger>
            <TooltipContent side="top">
              <div className="flex max-w-[220px] flex-col gap-1">
                {remainingLabels.map((label, idx) => (
                  <span key={`${label}-${idx}`} className="text-xs">
                    {label}
                  </span>
                ))}
              </div>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      ) : null}
    </span>
  );
}
