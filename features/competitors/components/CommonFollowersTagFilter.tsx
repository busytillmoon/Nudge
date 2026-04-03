"use client";

import { useEffect, useMemo, useState } from "react";
import { AtSign, Check, ChevronsUpDown, Loader2, X } from "@/components/icons";
import { formatCommonFollowersFacetValue } from "@/features/competitors/common-followers-value-labels";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { getClerkToken } from "@/lib/auth/clerk-token";

const FILTER_CONTROL_CLASS =
  "h-9 bg-primary-bg border-neutral-border text-sm font-normal";

export type FieldOption = {
  value: string;
  label: string;
};

interface MultiValueSelectorProps {
  values: string[];
  options: FieldOption[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  showSelectedValues?: boolean;
  showAllOption?: boolean;
  maxVisibleTriggerValues?: number;
  disabled?: boolean;
  /** Values that should appear disabled and not be selectable (e.g. already chosen in the sibling include/exclude selector) */
  disabledValues?: string[];
  className?: string;
  triggerClassName?: string;
  contentClassName?: string;
  commandClassName?: string;
  commandInputClassName?: string;
  itemClassName?: string;
}

interface SelectedValueChipsProps {
  values: string[];
  options: FieldOption[];
  onRemove: (value: string) => void;
  className?: string;
}

function getNormalizedOptions(options: FieldOption[]): FieldOption[] {
  return [...new Map(options.map((option) => [option.value, option])).values()].sort((a, b) =>
    a.label.localeCompare(b.label)
  );
}

export function SelectedValueChips({
  values,
  options,
  onRemove,
  className,
}: SelectedValueChipsProps) {
  const normalizedOptions = useMemo(() => getNormalizedOptions(options), [options]);
  const labelByValue = useMemo(
    () => new Map(normalizedOptions.map((option) => [option.value, option.label])),
    [normalizedOptions]
  );

  if (values.length === 0) return null;

  return (
    <div className={cn("flex gap-1.5 overflow-x-auto scrollbar-none", className)}>
      {values.map((value) => (
        <span
          key={value}
          className="inline-flex items-center gap-1 rounded-full border border-neutral-border bg-primary-bg px-2.5 py-0.5 text-xs text-primary-text shrink-0"
        >
          <span className="truncate max-w-[180px]">
            {labelByValue.get(value) ?? formatCommonFollowersFacetValue(value)}
          </span>
          <button
            type="button"
            onClick={() => onRemove(value)}
            className="inline-flex items-center justify-center rounded-full hover:bg-secondary-bg/70 h-4 w-4"
            aria-label={`Remove ${labelByValue.get(value) ?? value}`}
          >
            <X className="size-3 text-tertiary-text" />
          </button>
        </span>
      ))}
    </div>
  );
}

export function MultiValueSelector({
  values,
  options,
  onChange,
  placeholder = "Select values",
  showSelectedValues = true,
  showAllOption = true,
  maxVisibleTriggerValues,
  disabled = false,
  disabledValues = [],
  className,
  triggerClassName,
  contentClassName,
  commandClassName,
  commandInputClassName,
  itemClassName,
}: MultiValueSelectorProps) {
  const [open, setOpen] = useState(false);

  const normalizedOptions = useMemo(() => getNormalizedOptions(options), [options]);
  const labelByValue = useMemo(
    () => new Map(normalizedOptions.map((option) => [option.value, option.label])),
    [normalizedOptions]
  );
  const visibleTriggerValues = useMemo(() => {
    if (typeof maxVisibleTriggerValues !== "number") return values;
    return values.slice(0, Math.max(0, maxVisibleTriggerValues));
  }, [maxVisibleTriggerValues, values]);
  const hiddenTriggerValueCount = values.length - visibleTriggerValues.length;

  const toggleValue = (value: string) => {
    if (values.includes(value)) {
      onChange(values.filter((item) => item !== value));
      return;
    }

    onChange([...values, value]);
  };

  return (
    <div className={cn("space-y-2 min-w-0", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            disabled={disabled}
            className={cn(
              "w-full justify-between hover:bg-secondary-bg text-sm font-normal",
              FILTER_CONTROL_CLASS,
              disabled && "cursor-not-allowed opacity-50",
              triggerClassName
            )}
          >
            <span className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden text-left">
              {values.length > 0 ? (
                <>
                  {visibleTriggerValues.map((value) => (
                    <span
                      key={value}
                      className={cn(
                        "inline-flex h-8 min-w-0 items-center gap-1.5 rounded-full border border-[var(--table-chip-border)] bg-[color-mix(in_srgb,var(--table-chip-bg)_84%,white_16%)] px-3 text-sm font-medium text-primary-text",
                        hiddenTriggerValueCount > 0 ? "max-w-[92px]" : "max-w-[120px]"
                      )}
                    >
                      <span className="truncate">
                        {labelByValue.get(value) ?? formatCommonFollowersFacetValue(value)}
                      </span>
                      <span
                        aria-hidden="true"
                        className="text-base leading-none text-tertiary-text"
                      >
                        ×
                      </span>
                    </span>
                  ))}
                  {hiddenTriggerValueCount > 0 ? (
                    <span className="inline-flex h-8 shrink-0 items-center rounded-full border border-[var(--table-chip-border)] bg-[color-mix(in_srgb,var(--table-chip-bg)_76%,white_24%)] px-3 text-sm font-semibold text-secondary-text">
                      +{hiddenTriggerValueCount}
                    </span>
                  ) : null}
                </>
              ) : (
                <span className="truncate">{placeholder}</span>
              )}
            </span>
            <span className="ml-2 inline-flex items-center gap-2 shrink-0">
              {values.length > 0 && typeof maxVisibleTriggerValues !== "number" ? (
                <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--primary-text)_10%,transparent)] px-1.5 py-0.5 text-[11px] font-semibold leading-none text-primary-text">
                  {values.length}
                </span>
              ) : null}
              <ChevronsUpDown className="size-4 text-tertiary-text shrink-0" />
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className={cn(
            "p-0 w-[var(--radix-popover-trigger-width)] min-w-[280px] bg-secondary-bg border-neutral-border text-primary-text",
            contentClassName
          )}
          align="start"
        >
          <Command className={cn("bg-secondary-bg text-primary-text", commandClassName)} shouldFilter={false}>
            <CommandList className="max-h-[240px] overflow-y-auto">
              <CommandGroup>
                {showAllOption ? (
                  <CommandItem
                    onSelect={() => onChange([])}
                    className={cn(
                      "cursor-pointer hover:bg-tertiary-bg data-[selected=true]:bg-tertiary-bg data-[selected=true]:text-primary-text",
                      itemClassName
                    )}
                  >
                    <Check className={cn("size-4", values.length === 0 ? "opacity-100" : "opacity-0")} />
                    <span>All</span>
                  </CommandItem>
                ) : null}
                {normalizedOptions.map((option) => {
                  const selected = values.includes(option.value);
                  const isDisabled = disabledValues.includes(option.value);
                  return (
                    <CommandItem
                      key={option.value}
                      onSelect={() => !isDisabled && toggleValue(option.value)}
                      disabled={isDisabled}
                      className={cn(
                        "cursor-pointer hover:bg-tertiary-bg data-[selected=true]:bg-tertiary-bg data-[selected=true]:text-primary-text",
                        isDisabled && "opacity-40 cursor-not-allowed hover:bg-transparent",
                        itemClassName
                      )}
                    >
                      <Check className={cn("size-4", selected ? "opacity-100" : "opacity-0")} />
                      <span>{option.label}</span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {showSelectedValues ? (
        <SelectedValueChips
          values={values}
          options={normalizedOptions}
          onRemove={toggleValue}
        />
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// FollowsAccountSearch — live account search for the Follows filter field
// ---------------------------------------------------------------------------

interface SearchAuthorResult {
  author_handle?: string;
  name?: string;
  profile_image_url?: string;
  author_id?: string | null;
}

type AccountSuggestion = {
  handle: string;
  name: string;
  image?: string;
  authorId?: string;
};

/** A selected account in the follows filter — handle for display, authorId for querying */
export type FollowsAccount = {
  handle: string;
  authorId?: string;
};

interface FollowsAccountSearchProps {
  /** Currently selected accounts */
  values: FollowsAccount[];
  onChange: (values: FollowsAccount[]) => void;
  /** Handles that cannot be selected (already chosen in the sibling include/exclude selector) */
  disabledHandles?: string[];
  placeholder?: string;
}

export function FollowsAccountSearch({
  values,
  onChange,
  disabledHandles = [],
  placeholder = "Search accounts…",
}: FollowsAccountSearchProps) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<AccountSuggestion[]>([]);
  const [loading, setLoading] = useState(false);

  // Debounced search
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setLoading(false);
      return;
    }

    // Create controller before the timer so cleanup can always abort it
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const token = await getClerkToken();
        const headers: HeadersInit = { Accept: "application/json" };
        if (token) headers.Authorization = `Bearer ${token}`;

        const res = await fetch(
          `/api/user/search-authors?search_term=${encodeURIComponent(trimmed)}&limit=12&start=0`,
          { signal: controller.signal, headers }
        );
        if (!res.ok) throw new Error(`Search failed: ${res.status}`);
        const data = await res.json();

        const seen = new Set<string>();
        const opts: AccountSuggestion[] = [];
        for (const item of (data?.result ?? []) as SearchAuthorResult[]) {
          const handle = (item.author_handle ?? "").replace(/^@/, "").trim();
          if (!handle) continue;
          const key = handle.toLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);
          opts.push({
            handle,
            name: (item.name ?? "").trim(),
            image: item.profile_image_url ?? undefined,
            authorId: item.author_id ?? undefined,
          });
        }
        setSuggestions(opts);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setSuggestions([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const selectedHandles = useMemo(() => values.map((v) => v.handle.toLowerCase()), [values]);

  const toggle = (suggestion: AccountSuggestion) => {
    const key = suggestion.handle.toLowerCase();
    if (selectedHandles.includes(key)) {
      onChange(values.filter((v) => v.handle.toLowerCase() !== key));
    } else {
      onChange([...values, { handle: suggestion.handle, authorId: suggestion.authorId }]);
      setQuery("");
      setSuggestions([]);
    }
  };

  return (
    <div className="space-y-2">
      {/* Selected chips */}
      {values.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {values.map((account) => (
            <span
              key={account.handle}
              className="inline-flex items-center gap-1 rounded-full border border-neutral-border bg-primary-bg px-2.5 py-0.5 text-xs text-primary-text"
            >
              <AtSign className="size-3 shrink-0 text-tertiary-text" />
              <span className="truncate max-w-[120px]">{account.handle}</span>
              <button
                type="button"
                onClick={() => onChange(values.filter((v) => v.handle !== account.handle))}
                className="inline-flex items-center justify-center rounded-full hover:bg-secondary-bg/70 h-4 w-4"
                aria-label={`Remove @${account.handle}`}
              >
                <X className="size-3 text-tertiary-text" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Search input */}
      <div className="flex items-center relative">
        <AtSign className="absolute left-3 size-3.5 text-tertiary-text pointer-events-none shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="w-full bg-secondary-bg border border-subtle-border rounded-lg pl-8 pr-8 py-2 text-sm text-primary-text placeholder:text-tertiary-text focus:outline-none focus:ring-2 focus:ring-red"
        />
        {loading && (
          <span className="absolute right-3 flex items-center justify-center">
            <Loader2 className="size-3.5 text-tertiary-text animate-spin" />
          </span>
        )}
      </div>

      {/* Suggestions — scrollable */}
      {suggestions.length > 0 && (
        <div className="rounded-lg border border-subtle-border bg-secondary-bg overflow-hidden max-h-[220px] overflow-y-auto">
          {suggestions.map((opt) => {
            const selected = selectedHandles.includes(opt.handle.toLowerCase());
            const disabled = disabledHandles.includes(opt.handle.toLowerCase());
            return (
              <button
                key={opt.handle}
                type="button"
                disabled={disabled}
                onClick={() => !disabled && toggle(opt)}
                className={cn(
                  "flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition-colors",
                  disabled
                    ? "opacity-40 cursor-not-allowed"
                    : "hover:bg-tertiary-bg cursor-pointer",
                  selected && "bg-tertiary-bg"
                )}
              >
                {/* Avatar */}
                {opt.image ? (
                  <img
                    src={opt.image}
                    alt=""
                    className="size-7 rounded-full shrink-0 object-cover bg-secondary-bg"
                  />
                ) : (
                  <span className="size-7 rounded-full shrink-0 flex items-center justify-center bg-secondary-bg border border-neutral-border">
                    <AtSign className="size-3.5 text-tertiary-text" />
                  </span>
                )}
                {/* Name + handle */}
                <span className="flex flex-col min-w-0">
                  {opt.name && opt.name.toLowerCase() !== opt.handle.toLowerCase() && (
                    <span className="text-primary-text text-xs font-medium truncate leading-tight">{opt.name}</span>
                  )}
                  <span className="text-tertiary-text text-xs truncate leading-tight">@{opt.handle}</span>
                </span>
                {selected && <Check className="size-3.5 text-primary-text shrink-0 ml-auto" />}
              </button>
            );
          })}
        </div>
      )}

      {query.trim().length >= 2 && !loading && suggestions.length === 0 && (
        <p className="px-1 text-xs text-tertiary-text">No accounts found for &ldquo;{query.trim()}&rdquo;</p>
      )}
    </div>
  );
}
