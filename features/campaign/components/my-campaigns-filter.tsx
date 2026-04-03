"use client";

import Dropdown, { DropdownOption } from "@/components/dropdown-2";
import { useUser } from "@/lib/auth/context/user-context";
import {
  ArrowUpDownIcon,
  ListFilterIcon,
  SearchIcon,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

// Simplified tabs for My Campaigns page (no Eligible tab since user owns these)
const statusOptions = [
  { key: "all", label: "All", filterType: "status" },
  { key: "active", label: "Active", filterType: "status" },
  { key: "completed", label: "Completed", filterType: "status" },
] as const;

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
  { value: "all", label: "All" },
  { value: "raffle", label: "Raffle" },
  { value: "fcfs", label: "FCFS" },
  { value: "targeted", label: "Targeted" },
];

export function MyCampaignsFilter({
  statusParam = null,
  creatorParam = null,
  sortByParam = null,
  sortOrderParam = null,
  rewardSystemFilterParam = null,
  onSearchClick,
}: {
  statusParam?: string | null;
  creatorParam?: string | null;
  sortByParam?: string | null;
  sortOrderParam?: string | null;
  rewardSystemFilterParam?: string | null;
  onSearchClick?: () => void;
}) {
  const { user } = useUser();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [searchExpanded, setSearchExpanded] = useState(false);

  // Always preserve creator param for my-campaigns page
  const currentCreator = creatorParam || user?.x_handle;

  const handleTabClick = (opt: (typeof statusOptions)[number]) => {
    const params = new URLSearchParams();

    // Always preserve creator param
    if (currentCreator) {
      params.set("creator", currentCreator);
    }

    // Set status filter
    if (opt.key !== "all") {
      params.set("status", opt.key);
    }

    const newUrl = `${pathname}?${params.toString()}`;
    router.push(newUrl);
  };

  const handleSortChange = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());

    // Always preserve creator param
    if (currentCreator) {
      params.set("creator", currentCreator);
    }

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
  };

  const handleRewardFilterChange = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());

    // Always preserve creator param
    if (currentCreator) {
      params.set("creator", currentCreator);
    }

    if (value === "all") {
      params.delete("reward_system_filter");
    } else {
      params.set("reward_system_filter", value);
    }

    const newUrl = `${pathname}?${params.toString()}`;
    router.push(newUrl);
  };

  return (
    <div className="p-4 flex flex-col gap-4">
      <div className="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
        {/* Tabs */}
        <div className="table-chip inline-flex items-center rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] shadow-[var(--table-chip-shadow)] p-0.5 gap-0.5">
          {statusOptions.map((opt) => {
            // Determine if this tab is active
            let isActive = false;
            if (opt.key === "all") {
              // "All" is active when no status filter or status is "all"
              const hasNoStatus = !statusParam || statusParam === "";
              isActive = statusParam === "all" || hasNoStatus;
            } else {
              // Other tabs are active when explicitly set
              isActive = statusParam === opt.key;
            }

            return (
              <span
                key={opt.key}
                onClick={() => handleTabClick(opt)}
                className={cn(
                  "relative h-7 px-3.5 text-[13px] font-medium transition-all whitespace-nowrap rounded-full flex items-center cursor-pointer",
                  isActive
                    ? "bg-red/10 text-red"
                    : "text-secondary-text hover:text-primary-text"
                )}
              >
                {opt.label}
              </span>
            );
          })}
        </div>

        {/* Mobile Filter Bar */}
        <div className="flex md:hidden items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <button
              onClick={() => onSearchClick?.()}
              className="table-chip inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] shadow-[var(--table-chip-shadow)] text-secondary-text transition-colors hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)] hover:text-primary-text"
            >
              <SearchIcon className="h-3.5 w-3.5" />
            </button>
            <Dropdown
              value={
                sortByParam && sortOrderParam
                  ? `${sortByParam}::${sortOrderParam}`
                  : "none"
              }
              onValueChange={handleSortChange}
              options={sortOptions}
              placeholder="Sort by"
              icon={ArrowUpDownIcon}
              iconOnly={true}
              className="border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] shadow-[var(--table-chip-shadow)]"
            />
            <Dropdown
              value={rewardSystemFilterParam || "all"}
              onValueChange={handleRewardFilterChange}
              options={rewardSystemFilterOptions}
              placeholder="Reward system"
              icon={ListFilterIcon}
              iconOnly={true}
              className="border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] shadow-[var(--table-chip-shadow)]"
            />
          </div>
        </div>

        {/* Desktop Filter Bar */}
        <div className="hidden md:flex items-center gap-4">
          <div
            onClick={() => onSearchClick?.()}
            onMouseEnter={() => setSearchExpanded(true)}
            onMouseLeave={() => setSearchExpanded(false)}
            className={cn(
              "table-chip relative flex h-8 cursor-pointer items-center overflow-hidden rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] shadow-[var(--table-chip-shadow)] text-secondary-text transition-[width,padding,background-color] duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)]",
              searchExpanded ? "w-[148px] px-1.5" : "w-8 px-0"
            )}
          >
            <div className="inline-flex h-8 w-8 shrink-0 items-center justify-center text-tertiary-text">
              <SearchIcon className="h-3.5 w-3.5" />
            </div>
            <span className={cn(
              "whitespace-nowrap text-[13px] text-tertiary-text transition-[opacity,transform] duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)]",
              searchExpanded ? "translate-x-0 opacity-100 delay-100" : "pointer-events-none -translate-x-2 opacity-0"
            )}>
              Search...
            </span>
          </div>
          <Dropdown
            value={rewardSystemFilterParam || "all"}
            onValueChange={handleRewardFilterChange}
            options={rewardSystemFilterOptions}
            placeholder="Reward system"
            className="w-auto px-3 border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] shadow-[var(--table-chip-shadow)] hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)]"
            icon={ListFilterIcon}
            showChevron
          />
          <Dropdown
            value={
              sortByParam && sortOrderParam
                ? `${sortByParam}::${sortOrderParam}`
                : "none"
            }
            onValueChange={handleSortChange}
            options={sortOptions}
            placeholder="Sort by"
            className="w-auto px-3 border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] shadow-[var(--table-chip-shadow)] hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)]"
            icon={ArrowUpDownIcon}
            showChevron
          />
        </div>
      </div>
    </div>
  );
}
