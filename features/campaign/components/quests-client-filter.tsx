"use client";

import Dropdown, { DropdownOption } from "@/components/dropdown-2";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import {
  AlignJustifyIcon,
  ArrowUpDownIcon,
  Grid2x2Icon,
  Search,
  SearchIcon,
  XCircle,
} from "@/components/icons";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Suspense,
  useDeferredValue,
  useEffect,
  useRef,
  useState,
} from "react";
import { Quest } from "@/lib/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useDebounceValue } from "@/hooks/use-debouce";
import { searchQuests } from "@/features/campaign/api";
import { AppLoaderIcon } from "@/components/icons/app-loader-icon";

const sortOptions: DropdownOption[] = [
  {
    value: "recently_launched::desc",
    label: "Recently Launched",
    selectedLabel: "Recent",
  },
  {
    value: "highest_reward::desc",
    label: "Highest reward",
    selectedLabel: "Reward",
  },
  {
    value: "ending_soon::asc",
    label: "Ending soon",
    selectedLabel: "Ending",
  },
  {
    value: "most_participants::desc",
    label: "Most participants",
    selectedLabel: "Participants",
  },
  {
    value: "total_winners::desc",
    label: "Total winners",
    selectedLabel: "Winners",
  },
];

const rewardSystemFilterOptions: DropdownOption[] = [
  {
    value: "all",
    label: "Any rewards system",
    selectedLabel: "Any rewards system",
  },
  { value: "raffle", label: "Raffle" },
  { value: "fcfs", label: "FCFS" },
  { value: "targeted", label: "Targeted" },
];

const actionFilterOptions: DropdownOption[] = [
  {
    value: "all",
    label: "All actions",
    selectedLabel: "All actions",
  },
  { value: "dm_action", label: "DM action" },
  { value: "reply_action", label: "Reply action" },
];

// ── Inline search ─────────────────────────────────────────────────────────────

function SearchDropdownResults({
  searchText,
  onSelect,
}: {
  searchText: string;
  onSelect: (quest: Quest) => void;
}) {
  const { data: results = [] } = useSuspenseQuery<Quest[]>({
    queryKey: ["campaign", "inline-search", searchText.trim()],
    queryFn: async () => {
      if (!searchText.trim()) return [];
      const result = await searchQuests(searchText.trim(), 0, 8);
      return result.quests;
    },
  });

  if (results.length === 0) {
    return (
      <div className="py-6 text-center">
        <p className="text-sm text-tertiary-text">No campaigns found</p>
      </div>
    );
  }

  return (
    <div className="max-h-[300px] overflow-y-auto divide-y divide-[var(--table-chip-border)]">
      {results.map((quest) => {
        const firstTask = quest.tasks?.at(0);
        const profileImageUrl = firstTask?.profile_image_url;
        const handle =
          firstTask?.task_follow_handle ||
          firstTask?.target_author_handle ||
          quest.creator_x_handle;
        const displayName = quest.title || handle || "Untitled Quest";

        return (
          <div
            key={quest.id}
            onClick={() => onSelect(quest)}
            className="flex cursor-pointer items-center gap-3 px-3 py-2.5 transition-colors hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_80%,var(--tertiary-bg)_20%)]"
          >
            <Avatar className="h-8 w-8 shrink-0 rounded-full">
              <AvatarImage src={profileImageUrl} alt={handle || "Creator"} />
              <AvatarFallback>
                {handle?.at(0)?.toUpperCase() ?? "?"}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-medium text-primary-text">
                {displayName}
              </div>
              {handle && (
                <div className="truncate text-xs text-tertiary-text">
                  @{handle}
                </div>
              )}
            </div>
            {quest.total_claimed != null &&
              quest.total_users_to_reward != null && (
                <div className="shrink-0 text-xs text-tertiary-text">
                  {quest.total_claimed.toLocaleString()}/
                  {quest.total_users_to_reward.toLocaleString()}
                </div>
              )}
          </div>
        );
      })}
    </div>
  );
}

function InlineSearch() {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [searchText, setSearchText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const debouncedText = useDebounceValue(searchText, 300);
  const deferredText = useDeferredValue(debouncedText);
  const showDropdown = expanded && deferredText.trim().length > 0;

  // Collapse on outside click
  useEffect(() => {
    if (!expanded) return;
    const handler = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setExpanded(false);
        setSearchText("");
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [expanded]);

  const handleOpen = () => {
    setExpanded(true);
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  const handleSelect = (quest: Quest) => {
    setExpanded(false);
    setSearchText("");
    router.push(`/studio/campaigns/${quest.id}`);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSearchText("");
    inputRef.current?.focus();
  };

  return (
    <div ref={containerRef} className="relative">
      {/* Pill */}
      <div
        onClick={!expanded ? handleOpen : undefined}
        className={cn(
          "table-chip relative flex h-8 cursor-pointer items-center overflow-hidden rounded-full border transition-[width,border-color,background-color] duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)]",
          "bg-[var(--table-chip-bg)] shadow-[var(--table-chip-shadow)]",
          expanded
            ? "w-[220px] border-red/30 px-1.5 ring-1 ring-red/20"
            : "w-8 border-[var(--table-chip-border)] px-0 hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)]"
        )}
      >
        {/* Icon */}
        <div className="inline-flex h-8 w-8 shrink-0 items-center justify-center text-tertiary-text">
          <Search className="h-3.5 w-3.5" />
        </div>

        {/* Input */}
        <input
          ref={inputRef}
          type="text"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Search campaigns..."
          className={cn(
            "min-w-0 flex-1 bg-transparent text-[13px] text-primary-text placeholder:text-tertiary-text outline-none transition-opacity duration-200",
            expanded ? "opacity-100" : "pointer-events-none w-0 opacity-0"
          )}
        />

        {/* Clear */}
        {expanded && searchText && (
          <button
            onClick={handleClear}
            className="mr-1.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-tertiary-text transition-colors hover:text-primary-text"
          >
            <XCircle className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Dropdown */}
      {showDropdown && (
        <div className="absolute right-0 top-[calc(100%+6px)] z-50 w-[340px] overflow-hidden rounded-2xl border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] shadow-[var(--table-chip-shadow)]">
          <Suspense
            fallback={
              <div className="flex items-center justify-center py-6">
                <AppLoaderIcon className="size-5 text-tertiary-text" />
              </div>
            }
          >
            <SearchDropdownResults
              searchText={deferredText}
              onSelect={handleSelect}
            />
          </Suspense>
        </div>
      )}
    </div>
  );
}

// ── Main filter bar ───────────────────────────────────────────────────────────

export function getShowConcludedCampaignsEnabled(
  statusParam?: string | null,
): boolean {
  return statusParam === "all";
}

export function getStatusParamForConcludedCampaigns(
  enabled: boolean,
): string | undefined {
  return enabled ? "all" : undefined;
}

export function getActionFilterParamForSelection(
  value: string,
): string | undefined {
  return value === "all" ? undefined : value;
}

export function QuestsClientFilter({
  statusParam = null,
  sortByParam = null,
  sortOrderParam = null,
  rewardSystemFilterParam = null,
  actionFilterParam = null,
  viewMode,
  onViewModeChange,
}: {
  statusParam?: string | null;
  sortByParam?: string | null;
  sortOrderParam?: string | null;
  rewardSystemFilterParam?: string | null;
  actionFilterParam?: string | null;
  viewMode?: "grid" | "table";
  onViewModeChange?: (viewMode: "grid" | "table") => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const showConcludedCampaigns =
    getShowConcludedCampaignsEnabled(statusParam);

  return (
    <div className="flex flex-col gap-3 p-0">
      <div className="flex flex-col lg:flex-row gap-6 lg:items-center lg:justify-between">
        {/* Left controls */}
        <div className="flex items-center gap-4">
          <div className="hidden md:flex">
            <Dropdown
              value={actionFilterParam || "all"}
              onValueChange={(value) => {
                const params = new URLSearchParams(searchParams.toString());
                const nextActionFilter = getActionFilterParamForSelection(value);
                if (!nextActionFilter) {
                  params.delete("action_filter");
                } else {
                  params.set("action_filter", nextActionFilter);
                }
                const newUrl = `${pathname}?${params.toString()}`;
                router.push(newUrl);
              }}
              options={actionFilterOptions}
              placeholder="Actions"
              className="w-auto px-3 border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] shadow-[var(--table-chip-shadow)] hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)]"
              iconAssetSrc="/icons/dopamyn-sidebar-03.svg"
              hideLabel
              showChevron
            />
          </div>

          <div className="hidden md:flex">
            <Dropdown
              value={rewardSystemFilterParam || "all"}
              onValueChange={(value) => {
                const params = new URLSearchParams(searchParams.toString());
                if (value === "all") {
                  params.delete("reward_system_filter");
                } else {
                  params.set("reward_system_filter", value);
                }
                const newUrl = `${pathname}?${params.toString()}`;
                router.push(newUrl);
              }}
              options={rewardSystemFilterOptions}
              placeholder="Reward system"
              className="w-auto px-3 border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] shadow-[var(--table-chip-shadow)] hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)]"
              iconAssetSrc="/icons/trophy.fill.svg"
              hideLabel
              showChevron
            />
          </div>

          <div className="flex items-center gap-2 sm:flex-none">
            <Switch
              checked={showConcludedCampaigns}
              aria-label="Show concluded campaigns"
              onCheckedChange={(checked) => {
                const params = new URLSearchParams(searchParams.toString());
                const nextStatus = getStatusParamForConcludedCampaigns(checked);

                if (nextStatus) {
                  params.set("status", nextStatus);
                } else {
                  params.delete("status");
                }

                const newUrl = `${pathname}?${params.toString()}`;
                router.push(newUrl);
              }}
            />
            <span className="text-[13px] font-medium text-secondary-text">
              Show concluded campaigns
            </span>
          </div>
        </div>

        {/* Mobile Filter Bar */}
        <div className="flex md:hidden items-center justify-end w-full">
          <div className="flex items-center gap-2">
            <button
              className="table-chip inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] shadow-[var(--table-chip-shadow)] text-tertiary-text transition-colors hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)] hover:text-primary-text"
            >
              <SearchIcon className="h-3.5 w-3.5 shrink-0" />
            </button>
            <Dropdown
              value={
                sortByParam && sortOrderParam
                  ? `${sortByParam}::${sortOrderParam}`
                  : "none"
              }
              onValueChange={(value) => {
                const params = new URLSearchParams(searchParams.toString());
                if (value === "none") {
                  params.delete("sort_by");
                  params.delete("sort_order");
                } else {
                  const [sortBy, sortOrder] = value.split("::");
                  if (sortBy && sortOrder) {
                    params.set("sort_by", sortBy);
                    params.set("sort_order", sortOrder);
                  }
                }
                const newUrl = `${pathname}?${params.toString()}`;
                router.push(newUrl);
              }}
              options={sortOptions}
              placeholder="Sort by"
              icon={ArrowUpDownIcon}
              iconOnly={true}
              className="border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] shadow-[var(--table-chip-shadow)]"
            />
            <Dropdown
              value={actionFilterParam || "all"}
              onValueChange={(value) => {
                const params = new URLSearchParams(searchParams.toString());
                const nextActionFilter = getActionFilterParamForSelection(value);
                if (!nextActionFilter) {
                  params.delete("action_filter");
                } else {
                  params.set("action_filter", nextActionFilter);
                }
                const newUrl = `${pathname}?${params.toString()}`;
                router.push(newUrl);
              }}
              options={actionFilterOptions}
              placeholder="Actions"
              iconAssetSrc="/icons/dopamyn-sidebar-03.svg"
              iconOnly={true}
              hideLabel
              className="border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] shadow-[var(--table-chip-shadow)]"
            />
            <Dropdown
              value={rewardSystemFilterParam || "all"}
              onValueChange={(value) => {
                const params = new URLSearchParams(searchParams.toString());
                if (value === "all") {
                  params.delete("reward_system_filter");
                } else {
                  params.set("reward_system_filter", value);
                }
                const newUrl = `${pathname}?${params.toString()}`;
                router.push(newUrl);
              }}
              options={rewardSystemFilterOptions}
              placeholder="Reward system"
              iconAssetSrc="/icons/trophy.fill.svg"
              iconOnly={true}
              hideLabel
              className="border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] shadow-[var(--table-chip-shadow)]"
            />
          </div>
        </div>

        {/* Desktop Filter Bar */}
        <div className="hidden md:flex items-center gap-2">
          {/* Inline search */}
          <InlineSearch />

          <Dropdown
            value={
              sortByParam && sortOrderParam
                ? `${sortByParam}::${sortOrderParam}`
                : "none"
            }
            onValueChange={(value) => {
              const params = new URLSearchParams(searchParams.toString());
              if (value === "none") {
                params.delete("sort_by");
                params.delete("sort_order");
              } else {
                const [sortBy, sortOrder] = value.split("::");
                if (sortBy && sortOrder) {
                  params.set("sort_by", sortBy);
                  params.set("sort_order", sortOrder);
                }
              }
              const newUrl = `${pathname}?${params.toString()}`;
              router.push(newUrl);
            }}
            options={sortOptions}
            placeholder="Sort by"
            className="w-auto px-3 border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] shadow-[var(--table-chip-shadow)] hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)]"
            icon={ArrowUpDownIcon}
            showChevron
          />

          {/* View mode toggle */}
          <div className="relative flex items-center border border-neutral-border box-border rounded-full w-16 h-6">
            <button
              onClick={() => onViewModeChange?.("table")}
              className={`w-8 h-6 rounded-full flex items-center justify-center transition-all duration-200 ${
                viewMode === "table"
                  ? "bg-disabled-bg dark:bg-tertiary-bg text-secondary-text border border-neutral-border rounded-full box-border"
                  : "text-tertiary-text"
              }`}
              title="Table View"
            >
              <AlignJustifyIcon className="w-3 h-3" />
            </button>
            <button
              onClick={() => onViewModeChange?.("grid")}
              className={`w-8 h-6 rounded-full flex items-center justify-center transition-all duration-200 ${
                viewMode === "grid"
                  ? "bg-disabled-bg dark:bg-tertiary-bg text-secondary-text border border-neutral-border rounded-full box-border"
                  : "text-tertiary-text"
              }`}
              title="Grid View"
            >
              <Grid2x2Icon className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
