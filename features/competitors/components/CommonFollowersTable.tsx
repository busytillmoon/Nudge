"use client";

import { useState, useRef, useMemo, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useObserver } from "@/hooks/use-observer";
import type { CommonFollower } from "@/features/competitors/types";
import { useTableSelection } from "@/features/directory/hooks/useTableSelection";
import {
    SelectionBar,
    RowContextMenuPortal,
    DragGhost,
    SaveToAudienceModalBatch,
    useSelectionDragDrop,
    useAddSelectedToAudience,
    type ContextMenuState,
} from "./CommonFollowersTableSelection";
import type { AccountSelectionAccessors } from "@/components/account-table/types";
import {
    useCommonFollowersV2,
    useCommonFollowersFilterOptions,
    useWatchlistAggregationStatus,
    type CommonFollowerAccount,
    type CommonFollowersFilters,
    type CommonFollowersResponse,
} from "@/features/competitors/api";
import {
    getExcludeTags,
    getIncludeMode,
    getIncludeTags,
    withNumericRange,
    withTagFilters,
} from "@/features/competitors/common-followers-filters";
import { formatCommonFollowersFacetValue } from "@/features/competitors/common-followers-value-labels";
import { transformCommonFollowerAccountToCommonFollower } from "@/features/competitors/dto";
import { createColumnHelper } from "@/features/table/utils";
import { useReactTable } from "@/features/table/hook";
import * as Table from "@/features/table/table";
import { PopupContent } from "@/features/table/cell";
import type * as Ttable from "@tanstack/react-table";
import {
    UserRoundIcon,
    ExternalLinkIcon,
    CheckIcon,
    BrainIcon,
    ChartNoAxesColumnIncreasingIcon,
    HashIcon,
    ArrowUpRight,
    ArrowDownRight,
    TagIcon,
    MapPin,
} from "@/components/icons";
import { ArrowLabelIcon } from "@/components/icons/arrow-label";
import { formatCompactNumber, normalizeHandle } from "../utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FilterSuggestionInput } from "@/components/ui/filter-suggestion-input";
import { PopoverContent } from "@/components/ui/popover";
import { getNumericInputSuggestions } from "@/lib/filter-suggestions";
import { cn } from "@/lib/utils";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { truncateText } from "@/lib/helper";

const TAG_TRUNCATE_LENGTH = 12;
const UNKNOWN_REGION_LABEL = "Unknown Region";
const ISO_REGION_CODE_REGEX = /^[A-Z]{2}$/;

const REGION_CODE_ALIASES: Record<string, string> = {
    usa: "US",
    "u s a": "US",
    "u s": "US",
    "united states of america": "US",
    uk: "GB",
    "u k": "GB",
    "great britain": "GB",
    england: "GB",
    uae: "AE",
    "u a e": "AE",
    "south korea": "KR",
    "republic of korea": "KR",
    "north korea": "KP",
    russia: "RU",
    "czech republic": "CZ",
    "ivory coast": "CI",
    turkiye: "TR",
};

function normalizeRegionLabel(value: string): string {
    return value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[.'"]/g, " ")
        .replace(/&/g, " and ")
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();
}

function buildRegionNameToCodeMap(): Map<string, string> {
    const map = new Map<string, string>();
    const displayNames =
        typeof Intl !== "undefined" && typeof Intl.DisplayNames !== "undefined"
            ? new Intl.DisplayNames(["en"], { type: "region" })
            : null;

    if (displayNames) {
        const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        for (const first of letters) {
            for (const second of letters) {
                const code = `${first}${second}`;
                const label = displayNames.of(code);
                if (!label || label === code || label === UNKNOWN_REGION_LABEL) continue;
                map.set(normalizeRegionLabel(label), code);
            }
        }
    }

    for (const [alias, code] of Object.entries(REGION_CODE_ALIASES)) {
        map.set(normalizeRegionLabel(alias), code);
    }

    return map;
}

const REGION_NAME_TO_CODE = buildRegionNameToCodeMap();

function getRegionCodeFromLocation(location: string): string | null {
    const resolve = (value: string): string | null => {
        const trimmed = value.trim();
        if (!trimmed) return null;
        const upper = trimmed.toUpperCase();
        if (ISO_REGION_CODE_REGEX.test(upper)) return upper;
        return REGION_NAME_TO_CODE.get(normalizeRegionLabel(trimmed)) ?? null;
    };

    const locationParts = location
        .split(/[|/]/)
        .flatMap((segment) => segment.split(","))
        .map((segment) => segment.trim())
        .filter(Boolean);

    for (const part of [...locationParts].reverse()) {
        const code = resolve(part);
        if (code) return code;
    }

    return resolve(location);
}

function regionCodeToFlagEmoji(regionCode: string): string {
    if (!ISO_REGION_CODE_REGEX.test(regionCode)) return "🌍";
    const uppercaseCode = regionCode.toUpperCase();
    const base = 0x1f1e6;
    return Array.from(uppercaseCode)
        .map((char) => String.fromCodePoint(base + char.charCodeAt(0) - 65))
        .join("");
}

function TagsPillsCell({ tags }: { tags: string[] }) {
    if (!tags?.length) return <span className="text-tertiary-text text-sm">&minus;</span>;
    const first = formatCommonFollowersFacetValue(tags[0]);
    const firstDisplay = truncateText(first, TAG_TRUNCATE_LENGTH);
    const isTruncated = first.length > TAG_TRUNCATE_LENGTH;
    const remaining = tags.slice(1).map((tag) => formatCommonFollowersFacetValue(tag));
    const remainingCount = remaining.length;

    const firstBadge = (
        <Badge variant="subtle" className="text-xs shrink-0">
            {firstDisplay}
        </Badge>
    );

    return (
        <TooltipProvider>
            <div className="flex items-center gap-1 min-w-0">
                {isTruncated ? (
                    <Tooltip>
                        <TooltipTrigger asChild>{firstBadge}</TooltipTrigger>
                        <TooltipContent>{first}</TooltipContent>
                    </Tooltip>
                ) : (
                    firstBadge
                )}
                {remainingCount > 0 && (
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Badge variant="subtle" className="text-tertiary-text shrink-0 text-xs">
                                +{remainingCount}
                            </Badge>
                        </TooltipTrigger>
                        <TooltipContent>
                            <div className="flex flex-col gap-1">
                                {remaining.map((tag, idx) => (
                                    <span key={idx}>{tag}</span>
                                ))}
                            </div>
                        </TooltipContent>
                    </Tooltip>
                )}
            </div>
        </TooltipProvider>
    );
}

function LocationCell({ location }: { location?: string }) {
    const normalizedLocation = location?.trim();
    if (!normalizedLocation) {
        return <span className="text-tertiary-text text-sm">&minus;</span>;
    }

    const regionCode = getRegionCodeFromLocation(normalizedLocation);
    const flag = regionCode ? regionCodeToFlagEmoji(regionCode) : "🌍";

    return (
        <PopupContent popup={normalizedLocation}>
            <span className="text-base leading-none" aria-label={normalizedLocation}>
                {flag}
            </span>
        </PopupContent>
    );
}

function buildUnavatarXImage(handle: string): string {
    const normalized = normalizeHandle(handle);
    if (!normalized) return "";
    return `https://unavatar.io/x/${encodeURIComponent(normalized)}?fallback=false`;
}

function FollowedAuthorAvatar({
    authorHandle,
    profileImage,
}: {
    authorHandle: string;
    profileImage?: string;
}) {
    const normalizedHandle = normalizeHandle(authorHandle);
    const fallbackLetter = normalizedHandle.charAt(0).toUpperCase() || "?";
    const unavatarSrc = buildUnavatarXImage(authorHandle);
    const [src, setSrc] = useState<string>(profileImage || unavatarSrc);
    const [triedUnavatar, setTriedUnavatar] = useState<boolean>(!profileImage);

    useEffect(() => {
        setSrc(profileImage || unavatarSrc);
        setTriedUnavatar(!profileImage);
    }, [profileImage, unavatarSrc]);

    if (!src) {
        return (
            <div className="w-5 h-5 rounded-full bg-subtle-bg border border-primary-bg flex items-center justify-center text-2xs font-medium">
                {fallbackLetter}
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={authorHandle}
            className="w-5 h-5 rounded-full border border-primary-bg object-cover"
            loading="lazy"
            onError={() => {
                if (!triedUnavatar && unavatarSrc) {
                    setSrc(unavatarSrc);
                    setTriedUnavatar(true);
                    return;
                }
                setSrc("");
            }}
        />
    );
}

function RangeShortcutFilter({
    label,
    minValue,
    maxValue,
    onApply,
    onClear,
    onClose,
}: {
    label: string;
    minValue?: string;
    maxValue?: string;
    onApply: (min: string, max: string) => void;
    onClear: () => void;
    onClose: () => void;
}) {
    const [minInput, setMinInput] = useState(minValue ?? "");
    const [maxInput, setMaxInput] = useState(maxValue ?? "");

    useEffect(() => {
        setMinInput(minValue ?? "");
        setMaxInput(maxValue ?? "");
    }, [minValue, maxValue]);

    const numericSuggestions = useMemo(
        () => getNumericInputSuggestions({ label }),
        [label]
    );

    return (
        <PopoverContent
            className="w-72 p-3 bg-secondary-bg text-primary-text border border-neutral-border shadow-2xl"
            align="start"
        >
            <div className="space-y-3">
                <div className="text-xs font-medium text-tertiary-text">{label}</div>
                <div className="grid grid-cols-2 gap-2">
                    <FilterSuggestionInput
                        value={minInput}
                        onValueChange={setMinInput}
                        suggestions={numericSuggestions}
                        placeholder="Min"
                        className="h-8 text-sm bg-primary-bg"
                    />
                    <FilterSuggestionInput
                        value={maxInput}
                        onValueChange={setMaxInput}
                        suggestions={numericSuggestions}
                        placeholder="Max"
                        className="h-8 text-sm bg-primary-bg"
                    />
                </div>
                <div className="flex items-center justify-between">
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        onClick={() => {
                            onClear();
                            onClose();
                        }}
                    >
                        Clear
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        onClick={() => {
                            onApply(minInput, maxInput);
                            onClose();
                        }}
                    >
                        Apply
                    </Button>
                </div>
            </div>
        </PopoverContent>
    );
}

export default function CommonFollowersTable({
    followers: initialFollowers,
    watchlistShortId,
    competitorImageMap,
    viewerHandle,
    filters,
    onFiltersChange,
    onTableInstance,
    onTotalCountChange,
    treatNotFoundAsProcessing = false,
}: {
    followers?: CommonFollower[];
    watchlistShortId: string;
    competitorImageMap: Map<string, string>;
    viewerHandle?: string;
    filters?: CommonFollowersFilters;
    onFiltersChange?: (filters: CommonFollowersFilters) => void;
    onTableInstance?: (table: Ttable.Table<CommonFollower> | null) => void;
    onTotalCountChange?: (count: number) => void;
    treatNotFoundAsProcessing?: boolean;
}) {
    const [sort, setSort] = useState<Ttable.SortingState>([]);
    const [filter, setFilter] = useState<Ttable.ColumnFiltersState>([]);
    const currentFilters = useMemo(() => filters ?? {}, [filters]);
    const normalizedViewerHandle = useMemo(() => normalizeHandle(viewerHandle), [viewerHandle]);
    const filterOptionsQuery = useCommonFollowersFilterOptions(watchlistShortId);
    const tagOptions = useMemo(
        () => [...new Set(filterOptionsQuery.data?.tags ?? [])].sort((a, b) => a.localeCompare(b)),
        [filterOptionsQuery.data?.tags]
    );
    const tagFilterCount = getIncludeTags(currentFilters).length + getExcludeTags(currentFilters).length;
    const columnOrder = useMemo(
        () => [
            "author",
            "location",
            "tags",
            "followers",
            "smartFollowers",
            "avgViews30d",
            "followsYou",
            "authorsFollowed",
        ],
        []
    );
    const hasFollowsYouFilter = useMemo(() => {
        if (!normalizedViewerHandle) return false;
        return (
            normalizeHandle(currentFilters.followed_watchlist_authors) === normalizedViewerHandle ||
            normalizeHandle(currentFilters.followed_watchlist_authors_none) === normalizedViewerHandle
        );
    }, [
        currentFilters.followed_watchlist_authors,
        currentFilters.followed_watchlist_authors_none,
        normalizedViewerHandle,
    ]);

    const hasRangeFilter = (
        minKey: keyof CommonFollowersFilters,
        maxKey: keyof CommonFollowersFilters
    ) => Boolean(currentFilters[minKey] || currentFilters[maxKey]);

    // Map TanStack sort state to API sort parameter
    const getSortBy = (sortState: Ttable.SortingState): string => {
        if (!sortState || sortState.length === 0) {
            return "watchlist_authors_followed_count_desc";
        }

        const { id, desc } = sortState[0];
        const direction = desc ? "desc" : "asc";

        const sortMap: Record<string, string> = {
            "author": `follower_handle_${direction}`,
            "tags": `tags_${direction}`,
            "followers": `followers_count_${direction}`,
            "smartFollowers": `smart_followers_count_${direction}`,
            "avgViews30d": `average_views_30day_${direction}`,
            "authorsFollowed": `watchlist_authors_followed_count_${direction}`,
        };

        return sortMap[id] || "watchlist_authors_followed_count_desc";
    };

    const sortBy = getSortBy(sort);

    // Fetch Common Followers data with dynamic sorting and top-toolbar filters
    const commonFollowersQuery = useCommonFollowersV2(watchlistShortId, sortBy, filters);
    const aggregationStatusQuery = useWatchlistAggregationStatus(watchlistShortId);
    const isProcessing =
        aggregationStatusQuery.data?.status === "pending" ||
        aggregationStatusQuery.data?.status === "processing" ||
        aggregationStatusQuery.data?.status === "waiting_for_dependencies";
    const hasNextPage = Boolean(commonFollowersQuery.hasNextPage);
    const canFetchNextPage = typeof commonFollowersQuery.fetchNextPage === "function";
    const isFetchingNextPage = commonFollowersQuery.isFetchingNextPage;
    const isFetchNextPageError = commonFollowersQuery.isFetchNextPageError;

    const loadMoreRef = useRef<HTMLLIElement>(null);

    // Transform API data to CommonFollower format - flatten all pages
    const followers = useMemo(() => {
        if (commonFollowersQuery.data && 'pages' in commonFollowersQuery.data) {
            const infiniteData = commonFollowersQuery.data as { pages: CommonFollowersResponse[] };
            const allAccounts = infiniteData.pages.flatMap((page: CommonFollowersResponse) => page.result || []);
            return allAccounts.map((account: CommonFollowerAccount, index: number) =>
                transformCommonFollowerAccountToCommonFollower(account, index)
            );
        }
        return initialFollowers || [];
    }, [commonFollowersQuery.data, initialFollowers]);

    const isAtLimit = useMemo(() => {
        if (!commonFollowersQuery.data || !('pages' in commonFollowersQuery.data)) return false;
        const pages = (commonFollowersQuery.data as { pages: CommonFollowersResponse[] }).pages;
        const lastPage = pages[pages.length - 1];
        return followers.length >= 150 && lastPage?.is_more_data === true;
    }, [commonFollowersQuery.data, followers.length]);

    // Report total count to parent when available
    useEffect(() => {
        if (!onTotalCountChange || !commonFollowersQuery.data) return;
        const pages = (commonFollowersQuery.data as { pages: CommonFollowersResponse[] }).pages;
        const totalFollowers = pages?.[0]?.watchlist_info?.total_followers;
        if (typeof totalFollowers === "number") {
            onTotalCountChange(totalFollowers);
        }
    }, [commonFollowersQuery.data, onTotalCountChange]);

    useObserver(
        loadMoreRef,
        () => {
            if (!hasNextPage || !canFetchNextPage || isFetchingNextPage || isFetchNextPageError) {
                return;
            }

            void commonFollowersQuery.fetchNextPage();
        },
        [
            hasNextPage,
            commonFollowersQuery.isLoading,
            isFetchingNextPage,
            isFetchNextPageError,
            canFetchNextPage,
        ]
    );

    const columnBuilder = createColumnHelper<CommonFollower>();
    const { columns } = columnBuilder.build([
        columnBuilder.accessorFn((row) => row.author.handle?.replace("@", "") || row.author.name, {
            id: "author",
            label: "Competitor",
            sortKey: { asc: "follower_handle_asc", desc: "follower_handle_desc" },
            enableHiding: false,
            header: () => {
                return (
                    <span className="flex items-center gap-1.5">
                        <UserRoundIcon className="size-[12px]" />
                        Competitor
                    </span>
                );
            },
            cell: (props) => {
                const item = props.row.original;
                const handle = item.author.handle?.replace("@", "") || item.author.name;

                return (
                    <div className="flex items-center text-primary-text">
                        {item.author.profileImage ? (
                            <img
                                src={item.author.profileImage}
                                alt=""
                                width={18}
                                height={18}
                                className="rounded-full object-cover"
                            />
                        ) : (
                            <UserRoundIcon className="text-tertiary-text size-[18px] bg-subtle-bg rounded-full p-1" />
                        )}

                        <span className="ml-1.5">{handle}</span>

                        {item.author.isVerified && (
                            <span
                                className="ml-1 inline-flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#1d9bf0]"
                                title="Verified account"
                            >
                                <CheckIcon className="h-2.5 w-2.5 text-white stroke-[3]" />
                            </span>
                        )}

                        <button
                            className="hover:bg-black hover:bg-opacity-10 rounded-sm ml-auto size-[1.8em] flex items-center justify-center"
                            onClick={() => {
                                window.open(`https://x.com/${handle}`, "_blank");
                            }}
                        >
                            <ExternalLinkIcon className="size-[60%]" />
                        </button>
                    </div>
                );
            },
        }),
        columnBuilder.accessorFn((row) => row.followers, {
            id: "followers",
            label: "Followers",
            sortKey: { asc: "followers_count_asc", desc: "followers_count_desc" },
            header: () => {
                return (
                    <span className="flex items-center gap-1.5">
                        <ArrowLabelIcon className="size-[12px]" />
                        Followers
                        {hasRangeFilter("followers_count_gte", "followers_count_lte") && (
                            <span className="size-1.5 rounded-full bg-red" />
                        )}
                    </span>
                );
            },
            filterNode: ({ onClose }) => (
                <RangeShortcutFilter
                    label="Followers"
                    minValue={currentFilters.followers_count_gte}
                    maxValue={currentFilters.followers_count_lte}
                    onApply={(min, max) =>
                        onFiltersChange?.(
                            withNumericRange(
                                currentFilters,
                                "followers_count_gte",
                                "followers_count_lte",
                                min,
                                max
                            )
                        )
                    }
                    onClear={() =>
                        onFiltersChange?.(
                            withNumericRange(
                                currentFilters,
                                "followers_count_gte",
                                "followers_count_lte",
                                "",
                                ""
                            )
                        )
                    }
                    onClose={onClose}
                />
            ),
            cell: (props) => {
                const followers = props.getValue();
                const formatted = String(new Intl.NumberFormat("en").format(followers));
                return (
                    <PopupContent popup={formatted}>
                        <div className="text-primary-text">
                            {formatCompactNumber(followers)}
                        </div>
                    </PopupContent>
                );
            },
        }),
        columnBuilder.accessorFn((row) => row.location ?? "", {
            id: "location",
            label: "Location",
            header: () => {
                return (
                    <span className="flex items-center gap-1.5">
                        <MapPin className="size-[12px]" />
                        Location
                    </span>
                );
            },
            cell: (props) => {
                const item = props.row.original;
                return <LocationCell location={item.location} />;
            },
        }),
        columnBuilder.accessorFn((row) => row.smartFollowers, {
            id: "smartFollowers",
            label: "Smart Followers",
            sortKey: { asc: "smart_followers_count_asc", desc: "smart_followers_count_desc" },
            header: () => {
                return (
                    <span className="flex items-center gap-1.5">
                        <BrainIcon className="size-[12px]" />
                        Smart Followers
                        {hasRangeFilter("smart_followers_count_gte", "smart_followers_count_lte") && (
                            <span className="size-1.5 rounded-full bg-red" />
                        )}
                    </span>
                );
            },
            filterNode: ({ onClose }) => (
                <RangeShortcutFilter
                    label="Smart Followers"
                    minValue={currentFilters.smart_followers_count_gte}
                    maxValue={currentFilters.smart_followers_count_lte}
                    onApply={(min, max) =>
                        onFiltersChange?.(
                            withNumericRange(
                                currentFilters,
                                "smart_followers_count_gte",
                                "smart_followers_count_lte",
                                min,
                                max
                            )
                        )
                    }
                    onClear={() =>
                        onFiltersChange?.(
                            withNumericRange(
                                currentFilters,
                                "smart_followers_count_gte",
                                "smart_followers_count_lte",
                                "",
                                ""
                            )
                        )
                    }
                    onClose={onClose}
                />
            ),
            cell: (props) => {
                const smarts = props.getValue();
                const item = props.row.original;
                const formatted = String(new Intl.NumberFormat("en").format(smarts));
                const percent = item.smartFollowersPercent ?? 0;
                const isPositive = percent > 0;
                const isNegative = percent < 0;
                const percentColor = isPositive
                    ? "text-green"
                    : isNegative
                        ? "text-red"
                        : "text-tertiary-text";
                return (
                    <div className="flex items-center text-primary-text">
                        <PopupContent popup={formatted}>
                            {formatCompactNumber(smarts)}
                        </PopupContent>
                        <span className={`flex items-center text-xs ml-2 ${percentColor}`}>
                            {isPositive && <ArrowUpRight className="w-3 h-3 mr-0.5" />}
                            {isNegative && <ArrowDownRight className="w-3 h-3 mr-0.5" />}
                            {percent !== 0 && `${Math.abs(percent).toFixed(1)}%`}
                            {percent === 0 && <span className="text-tertiary-text">0%</span>}
                        </span>
                    </div>
                );
            },
        }),
        columnBuilder.accessorFn((row) => row.avgViews30d || 0, {
            id: "avgViews30d",
            label: "Avg. Views (30d)",
            sortKey: { asc: "average_views_30day_asc", desc: "average_views_30day_desc" },
            header: () => {
                return (
                    <span className="flex items-center gap-1.5">
                        <ChartNoAxesColumnIncreasingIcon className="size-[12px]" />
                        Avg. Views (30d)
                        {hasRangeFilter("average_views_30day_gte", "average_views_30day_lte") && (
                            <span className="size-1.5 rounded-full bg-red" />
                        )}
                    </span>
                );
            },
            filterNode: ({ onClose }) => (
                <RangeShortcutFilter
                    label="Avg. Views (30d)"
                    minValue={currentFilters.average_views_30day_gte}
                    maxValue={currentFilters.average_views_30day_lte}
                    onApply={(min, max) =>
                        onFiltersChange?.(
                            withNumericRange(
                                currentFilters,
                                "average_views_30day_gte",
                                "average_views_30day_lte",
                                min,
                                max
                            )
                        )
                    }
                    onClear={() =>
                        onFiltersChange?.(
                            withNumericRange(
                                currentFilters,
                                "average_views_30day_gte",
                                "average_views_30day_lte",
                                "",
                                ""
                            )
                        )
                    }
                    onClose={onClose}
                />
            ),
            cell: (props) => {
                const views = props.getValue();
                if (!views || views === 0) {
                    return <span className="text-primary-text">&minus;</span>;
                }
                const formatted = String(new Intl.NumberFormat("en").format(views));
                return (
                    <PopupContent popup={formatted}>
                        <div className="text-primary-text">
                            {formatCompactNumber(views)}
                        </div>
                    </PopupContent>
                );
            },
        }),
        columnBuilder.accessorFn((row) => {
            if (!normalizedViewerHandle) return false;
            return (row.followingCompetitors ?? []).some(
                (handle) => normalizeHandle(handle) === normalizedViewerHandle
            );
        }, {
            id: "followsYou",
            label: "Follows you",
            header: () => {
                return (
                    <span className="flex items-center gap-1.5">
                        <CheckIcon className="size-[12px]" />
                        Follows you
                        {hasFollowsYouFilter && (
                            <span className="size-1.5 rounded-full bg-red" />
                        )}
                    </span>
                );
            },
            cell: (props) => {
                if (!normalizedViewerHandle) {
                    return <span className="text-tertiary-text text-sm">&minus;</span>;
                }

                const followsYou = Boolean(props.getValue());
                return (
                    <span className={followsYou ? "text-green" : "text-tertiary-text"}>
                        {followsYou ? "Yes" : "No"}
                    </span>
                );
            },
        }),
        columnBuilder.accessorFn((row) => row.mentioned, {
            id: "authorsFollowed",
            label: "Competitors Followed",
            sortKey: { asc: "watchlist_authors_followed_count_asc", desc: "watchlist_authors_followed_count_desc" },
            header: () => {
                return (
                    <span className="flex items-center gap-1.5">
                        <HashIcon className="size-[12px]" />
                        Competitors Followed
                        {hasRangeFilter(
                            "watchlist_authors_followed_count_gte",
                            "watchlist_authors_followed_count_lte"
                        ) && <span className="size-1.5 rounded-full bg-red" />}
                    </span>
                );
            },
            filterNode: ({ onClose }) => (
                <RangeShortcutFilter
                    label="Competitors Followed"
                    minValue={currentFilters.watchlist_authors_followed_count_gte}
                    maxValue={currentFilters.watchlist_authors_followed_count_lte}
                    onApply={(min, max) =>
                        onFiltersChange?.(
                            withNumericRange(
                                currentFilters,
                                "watchlist_authors_followed_count_gte",
                                "watchlist_authors_followed_count_lte",
                                min,
                                max
                            )
                        )
                    }
                    onClear={() =>
                        onFiltersChange?.(
                            withNumericRange(
                                currentFilters,
                                "watchlist_authors_followed_count_gte",
                                "watchlist_authors_followed_count_lte",
                                "",
                                ""
                            )
                        )
                    }
                    onClose={onClose}
                />
            ),
            cell: (props) => {
                const count = props.getValue();
                const item = props.row.original;
                const followedHandles = item.followingCompetitors ?? [];
                const content = (
                    <div className="flex items-center gap-2">
                        <span className="text-primary-text">
                            {count}
                        </span>
                        {followedHandles.length > 0 && (
                            <div className="flex -space-x-1">
                                {followedHandles.slice(0, 3).map((authorHandle: string, idx: number) => {
                                    const profileImage = competitorImageMap.get(authorHandle.toLowerCase());
                                    return (
                                        <FollowedAuthorAvatar
                                            key={`${authorHandle}-${idx}`}
                                            authorHandle={authorHandle}
                                            profileImage={profileImage}
                                        />
                                    );
                                })}
                                {followedHandles.length > 3 && (
                                    <div className="w-5 h-5 rounded-full bg-subtle-bg border border-primary-bg flex items-center justify-center text-2xs text-tertiary-text">
                                        +{followedHandles.length - 3}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                );

                if (!followedHandles.length) {
                    return content;
                }

                return (
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>{content}</TooltipTrigger>
                            <TooltipContent className="max-w-[260px]">
                                <div className="text-xs font-medium text-tertiary-text mb-1">
                                    Followed Competitors
                                </div>
                                <div className="flex flex-col gap-1">
                                    {followedHandles.map((authorHandle: string, idx: number) => {
                                        const normalizedHandle = authorHandle.replace(/^@/, "");
                                        return (
                                            <span key={`${normalizedHandle}-${idx}`} className="text-xs">
                                                @{normalizedHandle}
                                            </span>
                                        );
                                    })}
                                </div>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                );
            },
        }),
        columnBuilder.accessorFn((row) => row.tags?.length ?? 0, {
            id: "tags",
            label: "Tags",
            sortKey: { asc: "tags_asc", desc: "tags_desc" },
            filterNode: ({ onClose }) => {
                const includeMode = getIncludeMode(currentFilters);
                const includeTags = getIncludeTags(currentFilters);
                const excludeTags = getExcludeTags(currentFilters);

                return (
                    <PopoverContent
                        className="w-80 p-3 bg-secondary-bg text-primary-text border border-neutral-border shadow-2xl"
                        align="start"
                    >
                        <div className="space-y-3">
                            <div>
                                <div className="text-xs font-medium text-tertiary-text mb-2">Include Tags</div>
                                <div className="inline-flex items-center rounded-lg border border-neutral-border bg-primary-bg p-1 mb-2">
                                    <button
                                        type="button"
                                        className={cn(
                                            "h-7 px-2 text-xs rounded-md transition-colors",
                                            includeMode === "any"
                                                ? "bg-secondary-bg text-primary-text"
                                                : "text-tertiary-text hover:text-primary-text"
                                        )}
                                        onClick={() =>
                                            onFiltersChange?.(
                                                withTagFilters(
                                                    currentFilters,
                                                    "any",
                                                    includeTags,
                                                    excludeTags
                                                )
                                            )
                                        }
                                    >
                                        Match Any
                                    </button>
                                    <button
                                        type="button"
                                        className={cn(
                                            "h-7 px-2 text-xs rounded-md transition-colors",
                                            includeMode === "all"
                                                ? "bg-secondary-bg text-primary-text"
                                                : "text-tertiary-text hover:text-primary-text"
                                        )}
                                        onClick={() =>
                                            onFiltersChange?.(
                                                withTagFilters(
                                                    currentFilters,
                                                    "all",
                                                    includeTags,
                                                    excludeTags
                                                )
                                            )
                                        }
                                    >
                                        Match All
                                    </button>
                                </div>
                                <div className="max-h-32 overflow-y-auto space-y-1 pr-1">
                                    {tagOptions.map((tag) => (
                                        <label
                                            key={`include-${tag}`}
                                            className="flex items-center gap-2 cursor-pointer rounded px-2 py-1.5 hover:bg-primary-bg/70 text-sm"
                                        >
                                            <Checkbox
                                                checked={includeTags.includes(tag)}
                                                onCheckedChange={() =>
                                                    onFiltersChange?.(
                                                        withTagFilters(
                                                            currentFilters,
                                                            includeMode,
                                                            includeTags.includes(tag)
                                                                ? includeTags.filter((value) => value !== tag)
                                                                : [...includeTags, tag],
                                                            excludeTags.filter((value) => value !== tag)
                                                        )
                                                    )
                                                }
                                            />
                                            <span className="text-primary-text">
                                                {formatCommonFollowersFacetValue(tag)}
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <div className="text-xs font-medium text-tertiary-text mb-2">Exclude Tags</div>
                                <div className="max-h-24 overflow-y-auto space-y-1 pr-1">
                                    {tagOptions.map((tag) => (
                                        <label
                                            key={`exclude-${tag}`}
                                            className="flex items-center gap-2 cursor-pointer rounded px-2 py-1.5 hover:bg-primary-bg/70 text-sm"
                                        >
                                            <Checkbox
                                                checked={excludeTags.includes(tag)}
                                                onCheckedChange={() =>
                                                    onFiltersChange?.(
                                                        withTagFilters(
                                                            currentFilters,
                                                            includeMode,
                                                            includeTags.filter((value) => value !== tag),
                                                            excludeTags.includes(tag)
                                                                ? excludeTags.filter((value) => value !== tag)
                                                                : [...excludeTags, tag]
                                                        )
                                                    )
                                                }
                                            />
                                            <span className="text-primary-text">
                                                {formatCommonFollowersFacetValue(tag)}
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            <div className="flex items-center justify-end">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 px-2 text-xs"
                                    onClick={() => {
                                        onFiltersChange?.(
                                            withTagFilters(
                                                currentFilters,
                                                includeMode,
                                                [],
                                                []
                                            )
                                        );
                                        onClose();
                                    }}
                                >
                                    Clear tags
                                </Button>
                            </div>
                        </div>
                    </PopoverContent>
                );
            },
            header: () => (
                <span className="flex items-center gap-1.5">
                    <TagIcon className="size-[12px]" />
                    Tags
                    {tagFilterCount > 0 && (
                        <span className="inline-flex min-w-4 h-4 items-center justify-center rounded-full bg-red text-white text-2xs px-1">
                            {tagFilterCount}
                        </span>
                    )}
                </span>
            ),
            cell: (props) => {
                const item = props.row.original;
                return <TagsPillsCell tags={item.tags || []} />;
            },
        }),
    ]);

    const table = useReactTable({
        columns,
        data: followers,
        manualSorting: true,
        manualFiltering: true,
        state: {
            sorting: sort,
            columnFilters: filter,
            columnOrder,
        },
        onSortingChange: setSort,
        onColumnFiltersChange: setFilter,
    });

    useEffect(() => {
        onTableInstance?.(table);
        return () => onTableInstance?.(null);
    }, [onTableInstance, table]);

    const isEmpty = followers.length === 0;
    const isInitialLoading = commonFollowersQuery.isLoading && isEmpty;
    const hasInitialError = Boolean(commonFollowersQuery.error) && isEmpty;
    const initialErrorMessage =
        commonFollowersQuery.error instanceof Error
            ? commonFollowersQuery.error.message
            : "Error loading common followers data.";
    const isNotFoundError = initialErrorMessage.toLowerCase().includes("404");
    const shouldShowProcessingState =
        isProcessing || (treatNotFoundAsProcessing && isNotFoundError);

    // ─── Selection ──────────────────────────────────────────────────────
    const router = useRouter();
    const allIds = useMemo(() => followers.map((f) => f.author.handle), [followers]);
    const selection = useTableSelection<CommonFollower>(
        (f) => f.author.handle,
        allIds
    );

    const selectedFollowers = useMemo(
        () => selection.getSelectedItems(followers),
        [selection, followers]
    );
    const selectionAccessors = useMemo<AccountSelectionAccessors<CommonFollower>>(
        () => ({
            getAuthorId: (follower) => follower.authorId,
            getHandle: (follower) => follower.author.handle,
            getName: (follower) => follower.author.name,
        }),
        []
    );

    const [saveModalOpen, setSaveModalOpen] = useState(false);
    const [contextMenu, setContextMenu] = useState<ContextMenuState>({ open: false, x: 0, y: 0 });
    const { addToAudience } = useAddSelectedToAudience();

    const handleRowMouseClick = useCallback(
        (data: CommonFollower, _row: Ttable.Row<CommonFollower>, event: React.MouseEvent) => {
            const target = event.target as HTMLElement;
            if (target.closest("a, button, [role=button]")) return;
            selection.handleRowClick(data.author.handle, _row.index, event);
        },
        [selection]
    );

    const handleRowContextMenu = useCallback(
        (data: CommonFollower, row: Ttable.Row<CommonFollower>, event: React.MouseEvent) => {
            event.preventDefault();
            if (!selection.isSelected(data.author.handle)) {
                selection.handleRowClick(data.author.handle, row.index, {
                    ...event,
                    shiftKey: false,
                    metaKey: false,
                    ctrlKey: false,
                } as React.MouseEvent);
            }
            const menuWidth = 200;
            const menuHeight = 160;
            const x = event.clientX + menuWidth > window.innerWidth
                ? event.clientX - menuWidth
                : event.clientX;
            const y = event.clientY + menuHeight > window.innerHeight
                ? event.clientY - menuHeight
                : event.clientY;
            setContextMenu({ open: true, x, y });
        },
        [selection]
    );

    const rowClassName = useCallback(
        (data: CommonFollower, row: Ttable.Row<CommonFollower>) => {
            if (!selection.isSelected(data.author.handle)) return "";
            const idx = row.index;
            const ids = allIds;
            const prevSel = idx > 0 && ids[idx - 1] != null && selection.isSelected(ids[idx - 1]);
            const nextSel = idx < ids.length - 1 && ids[idx + 1] != null && selection.isSelected(ids[idx + 1]);
            return cn(
                "table-row-selected",
                !prevSel && "table-row-selected-first",
                !nextSel && "table-row-selected-last",
                nextSel && "table-row-selected-adjacent-below"
            );
        },
        [selection.selectedIds, allIds]
    );

    const handleMoveToList = useCallback(
        (listShortId: string, listName: string) => {
            void addToAudience(selectedFollowers, listShortId, listName, selectionAccessors);
        },
        [addToAudience, selectedFollowers, selectionAccessors]
    );

    const handleTargetInCampaign = useCallback(() => {
        const handles = selectedFollowers.map((f) => f.author.handle).join(",");
        router.push(`/studio/campaigns/new?handles=${encodeURIComponent(handles)}`);
    }, [selectedFollowers, router]);

    const { isDragging, ghostPos, ghostCount, startDrag } = useSelectionDragDrop(
        selectedFollowers,
        handleMoveToList
    );

    return (
        <>
            <SelectionBar
                count={selection.selectionCount}
                onClear={selection.clearSelection}
                onSaveToList={() => setSaveModalOpen(true)}
            />
            <Table.Container
                table={table}
                defaultColumnWidths={{
                    author: "minmax(0, 2.25fr)",
                    location: "minmax(0, 0.7fr)",
                    tags: "minmax(0, 1.6fr)",
                    followers: "minmax(0, 1fr)",
                    smartFollowers: "minmax(0, 1.35fr)",
                    avgViews30d: "minmax(0, 1.2fr)",
                    authorsFollowed: "minmax(0, 1.4fr)",
                }}
                measureInitialColumnWidths={false}
                isLoading={isInitialLoading}
                className="table-viewport-scroll"
                spacer={false}
                hasMore={!isInitialLoading && hasNextPage && !isFetchNextPageError}
                loadMoreRef={loadMoreRef}
                onRowMouseClick={handleRowMouseClick}
                onRowContextMenu={handleRowContextMenu}
                rowClassName={rowClassName}
                onMouseDown={selection.hasSelection ? startDrag : undefined}
            >
                {isFetchNextPageError && !isEmpty ? (
                    <li className="col-span-full pt-8 pb-12 flex flex-col items-center justify-center gap-3 text-xs text-tertiary-text">
                        <span>Couldn&apos;t load more followers.</span>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                if (!canFetchNextPage) return;
                                void commonFollowersQuery.fetchNextPage();
                            }}
                            disabled={isFetchingNextPage || !canFetchNextPage}
                        >
                            Retry
                        </Button>
                    </li>
                ) : isEmpty && !isInitialLoading ? (
                    <li className="col-span-full pt-24 flex flex-col items-center justify-center gap-2 text-xs text-tertiary-text">
                        {hasInitialError && !shouldShowProcessingState ? (
                            <>
                                {isNotFoundError ? (
                                    <>
                                        <span className="text-sm text-primary-text">
                                            Sorry, you don&apos;t have access to this Common Followers list.
                                        </span>
                                        <span className="text-xs text-tertiary-text">
                                            It may have been removed or belongs to another account.
                                        </span>
                                    </>
                                ) : (
                                    <span>{initialErrorMessage}</span>
                                )}
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        void commonFollowersQuery.refetch();
                                    }}
                                >
                                    Retry
                                </Button>
                            </>
                        ) : shouldShowProcessingState ? (
                            <>
                                <div className="animate-spin rounded-full h-5 w-5 border-2 border-tertiary-text border-t-transparent" />
                                <span>
                                    We are processing common followers in the background. This can take a few minutes.
                                </span>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        void aggregationStatusQuery.refetch();
                                        void commonFollowersQuery.refetch();
                                        void filterOptionsQuery.refetch();
                                    }}
                                >
                                    Refresh status
                                </Button>
                            </>
                        ) : (
                            <span>No common followers data available yet</span>
                        )}
                    </li>
                ) : null}
                {isAtLimit && !isEmpty && !isInitialLoading ? (
                    <li className="col-span-full py-4 flex items-center justify-center text-xs text-tertiary-text border-t border-[var(--table-row-border)]">
                        We limit the data to 150 to stop missuse of platform
                    </li>
                ) : null}
            </Table.Container>

            <RowContextMenuPortal
                state={contextMenu}
                onClose={() => setContextMenu({ open: false, x: 0, y: 0 })}
                selectedProfiles={selectedFollowers}
                accessors={selectionAccessors}
                onMoveToList={handleMoveToList}
                onTargetInCampaign={handleTargetInCampaign}
            />

            <DragGhost
                count={ghostCount}
                position={ghostPos}
                visible={isDragging}
            />

            <SaveToAudienceModalBatch
                profiles={selectedFollowers}
                accessors={selectionAccessors}
                open={saveModalOpen}
                onOpenChange={setSaveModalOpen}
            />
        </>
    );
}
