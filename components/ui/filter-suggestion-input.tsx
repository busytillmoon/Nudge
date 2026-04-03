"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { FilterInputSuggestion } from "@/lib/filter-suggestions";

type FilterSuggestionInputProps = Omit<
  React.ComponentProps<typeof Input>,
  "value" | "onChange"
> & {
  value: string;
  onValueChange: (value: string) => void;
  suggestions?: FilterInputSuggestion[];
  containerClassName?: string;
  maxVisibleSuggestions?: number;
};

function dedupeSuggestions(suggestions: FilterInputSuggestion[]): FilterInputSuggestion[] {
  const seen = new Set<string>();
  const next: FilterInputSuggestion[] = [];

  for (const suggestion of suggestions) {
    const normalizedValue = suggestion.value.trim();
    if (!normalizedValue || seen.has(normalizedValue)) continue;
    seen.add(normalizedValue);
    next.push({
      ...suggestion,
      value: normalizedValue,
      label: suggestion.label || normalizedValue,
    });
  }

  return next;
}

export function FilterSuggestionInput({
  value,
  onValueChange,
  suggestions = [],
  containerClassName,
  maxVisibleSuggestions = 6,
  className,
  disabled,
  ...props
}: FilterSuggestionInputProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(0);

  const normalizedSuggestions = React.useMemo(
    () => dedupeSuggestions(suggestions),
    [suggestions]
  );

  const visibleSuggestions = React.useMemo(() => {
    const query = value.trim().toLowerCase();
    const filtered = query
      ? normalizedSuggestions.filter(
          (suggestion) =>
            suggestion.label.toLowerCase().includes(query) ||
            suggestion.value.toLowerCase().includes(query)
        )
      : normalizedSuggestions;

    return filtered.slice(0, maxVisibleSuggestions);
  }, [maxVisibleSuggestions, normalizedSuggestions, value]);

  React.useEffect(() => {
    if (!visibleSuggestions.length) {
      setActiveIndex(0);
      return;
    }

    setActiveIndex((current) => Math.min(current, visibleSuggestions.length - 1));
  }, [visibleSuggestions]);

  React.useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [isOpen]);

  const commitSuggestion = React.useCallback(
    (nextValue: string) => {
      onValueChange(nextValue);
      setIsOpen(false);
      inputRef.current?.focus();
    },
    [onValueChange]
  );

  const handleKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (!visibleSuggestions.length || disabled) return;

      if (event.key === "ArrowDown") {
        event.preventDefault();
        setIsOpen(true);
        setActiveIndex((current) => (current + 1) % visibleSuggestions.length);
        return;
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();
        setIsOpen(true);
        setActiveIndex((current) =>
          current === 0 ? visibleSuggestions.length - 1 : current - 1
        );
        return;
      }

      if (event.key === "Enter" && isOpen) {
        event.preventDefault();
        const suggestion = visibleSuggestions[activeIndex];
        if (suggestion) commitSuggestion(suggestion.value);
        return;
      }

      if (event.key === "Escape") {
        setIsOpen(false);
      }
    },
    [activeIndex, commitSuggestion, disabled, isOpen, visibleSuggestions]
  );

  const shouldShowDropdown = isOpen && visibleSuggestions.length > 0 && !disabled;

  return (
    <div
      ref={rootRef}
      className={cn("relative w-full min-w-0", containerClassName)}
    >
      <Input
        {...props}
        ref={inputRef}
        disabled={disabled}
        value={value}
        autoComplete="off"
        onFocus={() => {
          if (visibleSuggestions.length > 0) setIsOpen(true);
        }}
        onClick={() => {
          if (visibleSuggestions.length > 0) setIsOpen(true);
        }}
        onChange={(event) => {
          onValueChange(event.target.value);
          if (normalizedSuggestions.length > 0) setIsOpen(true);
        }}
        onKeyDown={handleKeyDown}
        className={cn("min-w-0 w-full", className)}
      />

      {shouldShowDropdown ? (
        <div className="absolute left-0 top-[calc(100%+8px)] z-[140] w-full overflow-hidden rounded-xl border border-neutral-border bg-secondary-bg shadow-[0_18px_50px_rgba(15,23,42,0.12)]">
          <div className="max-h-60 overflow-y-auto py-1">
            {visibleSuggestions.map((suggestion, index) => {
              const isActive = index === activeIndex;

              return (
                <button
                  key={`${suggestion.value}-${suggestion.label}`}
                  type="button"
                  onMouseDown={(event) => {
                    event.preventDefault();
                    commitSuggestion(suggestion.value);
                  }}
                  onMouseEnter={() => setActiveIndex(index)}
                  className={cn(
                    "flex w-full items-center justify-between px-3 py-2 text-left text-sm text-primary-text transition-colors",
                    isActive ? "bg-tertiary-bg" : "hover:bg-tertiary-bg"
                  )}
                >
                  <span className="truncate">{suggestion.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
