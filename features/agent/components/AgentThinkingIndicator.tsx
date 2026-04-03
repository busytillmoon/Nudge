"use client";

import DopamynIcon from "@/public/icons/DopamynIcon";

export function AgentThinkingIndicator() {
  return (
    <div className="-ml-2 flex items-center gap-2 px-1 py-1 text-base leading-6 text-secondary-text md:-ml-1 md:text-sm md:leading-5">
      <span className="relative flex h-[48px] w-[48px] shrink-0 items-center justify-center">
        <DopamynIcon
          width="33"
          height="33"
          className="relative z-[1] h-[33px] w-[33px] origin-center motion-safe:animate-spin motion-reduce:animate-none"
          style={{
            animationDuration: "1200ms",
            animationTimingFunction: "cubic-bezier(0.42, 0, 0.18, 1)",
          }}
          aria-hidden="true"
        />
      </span>
      <span className="relative z-[1] inline-flex items-center font-medium">
        Thinking
        <span className="ml-1 inline-flex">
          <span className="motion-safe:animate-pulse">.</span>
          <span className="motion-safe:animate-pulse [animation-delay:120ms]">.</span>
          <span className="motion-safe:animate-pulse [animation-delay:240ms]">.</span>
        </span>
      </span>
    </div>
  );
}
