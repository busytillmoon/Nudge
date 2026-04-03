"use client";

import { Info } from "@/components/icons";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "@/components/ui/tooltip";

interface InfoTooltipProps {
  content: string;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  className?: string;
}

export function InfoTooltip({
  content,
  side = "top",
  align = "center",
  className = "",
}: InfoTooltipProps) {
  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Info
            className={`w-3 h-3 text-light-tertiary hover:text-light-secondary cursor-help ${className}`}
          />
        </TooltipTrigger>
        <TooltipContent side={side} align={align} className="max-w-xs">
          <p className="text-xs text-light-primary">{content}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

