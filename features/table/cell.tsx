import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import React from "react";

function Cell({
  className,
  children,
  ...props
}: React.ComponentProps<typeof motion.div>) {
  return (
    <div
      layout={"layout" in props ? props.layout : "position"}
      exit={{ opacity: 0 }}
      className={cn(
        "flex min-h-[40px] items-center px-3 py-2 text-sm font-medium text-[var(--table-body-text)]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

function PopupCell({
  popup,
  children,
  ...props
}: { popup: React.ReactNode } & React.ComponentProps<typeof Cell>) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Cell {...props}>{children}</Cell>
        </TooltipTrigger>

        <TooltipContent side="top">{popup}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/**
 * PopupContent - Tooltip wrapper without Cell styling
 * Use this inside column definitions where Container already wraps with Cell
 */
const PopupContent = React.memo(function PopupContent({
  popup,
  children,
}: { popup: React.ReactNode; children: React.ReactNode }) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span>{children}</span>
        </TooltipTrigger>
        <TooltipContent side="top">{popup}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
});

export { Cell, PopupCell, PopupContent };
