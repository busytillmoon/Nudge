"use client";

import { useState, type ReactNode } from "react";
import { Check, ChevronDown, Search, X } from "@/components/icons";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

const FILTER_PILL_CLASSNAME =
  "table-chip h-8 w-auto rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] px-2.5 text-[13px] font-body font-medium text-secondary-text shadow-[var(--table-chip-shadow)] hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)]";

export interface FilterOption {
  value: string;
  label: string;
  /** Optional icon/avatar rendered before the label inside the dropdown */
  icon?: ReactNode;
}

interface SearchableMultiSelectFilterProps {
  /** Currently selected values */
  selected: string[];
  /** Callback when selection changes */
  onSelectedChange: (selected: string[]) => void;
  /** Available options */
  options: FilterOption[];
  /** Icon rendered in the pill trigger */
  icon: ReactNode;
  /** Label shown when nothing is selected (e.g. "All locations") */
  allLabel: string;
  /** Placeholder text for the search input */
  searchPlaceholder?: string;
  /** Width of the popover content */
  popoverWidth?: string;
  /** aria-label for the clear button */
  clearLabel?: string;
  /** Controlled open state (optional) */
  open?: boolean;
  /** Callback when open changes (optional) */
  onOpenChange?: (open: boolean) => void;
}

export function SearchableMultiSelectFilter({
  selected,
  onSelectedChange,
  options,
  icon,
  allLabel,
  searchPlaceholder = "Search...",
  popoverWidth = "w-[260px]",
  clearLabel = "Clear filter",
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
}: SearchableMultiSelectFilterProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [search, setSearch] = useState("");

  const isOpen = controlledOpen ?? internalOpen;
  const setIsOpen = controlledOnOpenChange ?? setInternalOpen;

  const filteredOptions =
    search.trim().length > 0
      ? options.filter((o) =>
          o.label.toLowerCase().includes(search.trim().toLowerCase())
        )
      : options;

  const handleToggle = (value: string) => {
    onSelectedChange(
      selected.includes(value)
        ? selected.filter((v) => v !== value)
        : [...selected, value]
    );
  };

  return (
    <Popover
      open={isOpen}
      onOpenChange={(next) => {
        setIsOpen(next);
        if (!next) setSearch("");
      }}
    >
      <PopoverTrigger asChild>
        {selected.length === 0 ? (
          <button
            type="button"
            className={cn(FILTER_PILL_CLASSNAME, "inline-flex items-center gap-1.5")}
          >
            {icon}
            <span className="whitespace-nowrap">{allLabel}</span>
            <ChevronDown className="h-3 w-3 shrink-0 text-tertiary-text" />
          </button>
        ) : (
          <div
            className={cn(
              FILTER_PILL_CLASSNAME,
              "inline-flex items-center gap-1.5 pr-2 text-primary-text"
            )}
          >
            <button type="button" className="inline-flex items-center gap-1.5">
              {icon}
              <span className="whitespace-nowrap">
                {selected.slice(0, 2).join(", ")}
              </span>
              {selected.length > 2 && (
                <span className="inline-flex items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--primary-text)_10%,transparent)] px-1.5 py-0.5 text-[11px] font-semibold leading-none text-primary-text">
                  +{selected.length - 2}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectedChange([]);
              }}
              className="inline-flex h-5 w-5 items-center justify-center rounded-full text-tertiary-text transition-colors hover:bg-tertiary-bg hover:text-primary-text"
              aria-label={clearLabel}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </PopoverTrigger>
      <PopoverContent
        className={cn(popoverWidth, "p-0 bg-secondary-bg border-neutral-border text-primary-text")}
        align="start"
      >
        <Command className="bg-secondary-bg text-primary-text" shouldFilter={false}>
          <div className="flex items-center border-b border-neutral-border px-3">
            <Search className="mr-2 h-3.5 w-3.5 shrink-0 text-tertiary-text" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              className="flex h-9 w-full bg-transparent text-[13px] text-primary-text outline-none placeholder:text-tertiary-text"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="ml-1 shrink-0 text-tertiary-text hover:text-primary-text"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
          <CommandList className="max-h-[280px] overflow-y-auto">
            <CommandGroup>
              <CommandItem
                onSelect={() => onSelectedChange([])}
                className="cursor-pointer hover:bg-tertiary-bg data-[selected=true]:bg-tertiary-bg data-[selected=true]:text-primary-text"
              >
                <Check
                  className={cn(
                    "size-4",
                    selected.length === 0 ? "opacity-100" : "opacity-0"
                  )}
                />
                <span>{allLabel}</span>
              </CommandItem>
              {filteredOptions.map((option) => {
                const isSelected = selected.includes(option.value);
                return (
                  <CommandItem
                    key={option.value}
                    onSelect={() => handleToggle(option.value)}
                    className="cursor-pointer hover:bg-tertiary-bg data-[selected=true]:bg-tertiary-bg data-[selected=true]:text-primary-text"
                  >
                    <Check
                      className={cn(
                        "size-4",
                        isSelected ? "opacity-100" : "opacity-0"
                      )}
                    />
                    {option.icon ? (
                      <div className="flex items-center gap-1.5 min-w-0">
                        {option.icon}
                        <span className="truncate">{option.label}</span>
                      </div>
                    ) : (
                      <span className="truncate">{option.label}</span>
                    )}
                  </CommandItem>
                );
              })}
              {filteredOptions.length === 0 && (
                <CommandEmpty className="py-4 text-center text-[13px] text-tertiary-text">
                  No results found
                </CommandEmpty>
              )}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
