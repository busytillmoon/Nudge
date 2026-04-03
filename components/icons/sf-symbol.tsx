"use client";

import { cn } from "@/lib/utils";

interface SFSymbolProps {
  name: string;
  className?: string;
}

/**
 * Renders an SF Symbol PNG as a CSS mask so it inherits `currentColor`
 * from Tailwind text-color utilities (including hover states).
 */
export function SFSymbol({ name, className }: SFSymbolProps) {
  return (
    <span
      className={cn("inline-block", className)}
      style={{
        WebkitMaskImage: `url(/sf-symbols/${name}.png)`,
        maskImage: `url(/sf-symbols/${name}.png)`,
        WebkitMaskSize: "contain",
        maskSize: "contain",
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
        WebkitMaskPosition: "center",
        maskPosition: "center",
        backgroundColor: "currentColor",
      }}
    />
  );
}
