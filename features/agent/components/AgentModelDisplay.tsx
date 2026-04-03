"use client";

export function ClaudeLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M16.098 10.38l-4.616 10.62H8.97L4 7h3.065l3.26 8.156L13.484 7h2.603l3.166 8.156L22.52 7h3.059l-4.97 14h-2.507l-2.002-4.62Z"
        fill="currentColor"
        transform="scale(0.72) translate(1.5, 1.5)"
      />
    </svg>
  );
}

export function ModelSelectorDisplay() {
  return (
    <div className="flex items-center gap-1.5 text-[13px] text-tertiary-text">
      <ClaudeLogo className="h-3.5 w-3.5 shrink-0" />
      <span className="hidden sm:inline whitespace-nowrap">Claude Sonnet 4.5</span>
    </div>
  );
}
