"use client";

import { useState, useMemo, useEffect } from "react";
import type { Fan } from "@/features/competitors/types";
import {
    useFans,
    type FansResponse,
} from "@/features/competitors/api";
import { transformFanAccountToFan } from "@/features/competitors/dto";
import { AccountTable } from "@/components/account-table";
import { createColumnHelper } from "@/features/table/utils";
import { PopupContent } from "@/features/table/cell";
import type * as Ttable from "@tanstack/react-table";
import {
    UserRoundIcon,
    ExternalLinkIcon,
    StarIcon,
    BrainIcon,
    ChartNoAxesColumnIncreasingIcon,
    HashIcon,
} from "@/components/icons";
import { ArrowLabelIcon } from "@/components/icons/arrow-label";
import { formatCompactNumber } from "../utils";

export default function FansTable({
    fans: initialFans,
    watchlistShortId,
    competitorImageMap,
    searchTerm = "",
    onTableInstance,
    onTotalCountChange,
}: {
    fans?: Fan[];
    watchlistShortId: string;
    competitorImageMap: Map<string, string>;
    searchTerm?: string;
    onTableInstance?: (table: Ttable.Table<Fan> | null) => void;
    onTotalCountChange?: (count: number) => void;
}) {
    const [sort, setSort] = useState<Ttable.SortingState>([]);
    const [filter, setFilter] = useState<Ttable.ColumnFiltersState>([]);

    // Map TanStack sort state to API sort parameter
    const getSortBy = (sortState: Ttable.SortingState): string => {
        if (!sortState || sortState.length === 0) {
            return "watchlist_authors_mentioned_count_desc";
        }

        const { id, desc } = sortState[0];
        const direction = desc ? "desc" : "asc";

        const sortMap: Record<string, string> = {
            "author": `author_handle_${direction}`,
            "followers": `followers_count_${direction}`,
            "smartFollowers": `smart_followers_count_${direction}`,
            "avgViews30d": `average_views_30day_${direction}`,
            "totalMentionTweets": `total_mention_tweets_${direction}`,
            "watchlistAuthorsMentioned": `watchlist_authors_mentioned_count_${direction}`,
        };

        return sortMap[id] || "watchlist_authors_mentioned_count_desc";
    };

    const sortBy = getSortBy(sort);

    // Fetch Fans data with dynamic sorting
    const fansQuery = useFans(watchlistShortId, "7d", sortBy);
    // Transform API data to Fan format - flatten all pages
    const fans = useMemo(() => {
        if (fansQuery.data && 'pages' in fansQuery.data) {
            const infiniteData = fansQuery.data as { pages: FansResponse[] };
            const allAccounts = infiniteData.pages.flatMap((page: FansResponse) => page.result || []);
            return allAccounts.map((account: any, index: number) =>
                transformFanAccountToFan(account, index)
            );
        }
        return initialFans || [];
    }, [fansQuery.data, initialFans]);

    const isAtLimit = useMemo(() => {
        if (!fansQuery.data || !('pages' in fansQuery.data)) return false;
        const pages = (fansQuery.data as { pages: FansResponse[] }).pages;
        const lastPage = pages[pages.length - 1];
        return fans.length >= 150 && lastPage?.is_more_data === true;
    }, [fansQuery.data, fans.length]);

    // Report total count to parent when available
    useEffect(() => {
        if (!onTotalCountChange || !fansQuery.data) return;
        const pages = (fansQuery.data as { pages: FansResponse[] }).pages;
        const totalFans = pages?.[0]?.watchlist_info?.total_fans;
        if (typeof totalFans === "number") {
            onTotalCountChange(totalFans);
        }
    }, [fansQuery.data, onTotalCountChange]);

    const columnBuilder = createColumnHelper<Fan>();
    const { columns } = columnBuilder.build([
        columnBuilder.accessorFn((row) => row.author.handle?.replace("@", "") || row.author.name, {
            id: "author",
            label: "Author",
            sortKey: { asc: "author_handle_asc", desc: "author_handle_desc" },
            enableHiding: false,
            header: () => {
                return (
                    <span className="flex items-center gap-1.5">
                        <UserRoundIcon className="size-[12px]" />
                        Author
                    </span>
                );
            },
            cell: (props) => {
                const item = props.row.original;
                const handle = item.author.handle?.replace("@", "") || item.author.name;

                return (
                    <div className="flex items-center">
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

                        {item.author.influencer && (
                            <StarIcon className="ml-1 size-3 text-yellow fill-yellow" />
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
                    </span>
                );
            },
            cell: (props) => {
                const followers = props.getValue();
                const formatted = String(new Intl.NumberFormat("en").format(followers));
                return (
                    <PopupContent popup={formatted}>
                        {formatCompactNumber(followers)}
                    </PopupContent>
                );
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
                    </span>
                );
            },
            cell: (props) => {
                const smarts = props.getValue();
                const item = props.row.original;
                const formatted = String(new Intl.NumberFormat("en").format(smarts));
                return (
                    <div className="flex items-center">
                        <PopupContent popup={formatted}>
                            {formatCompactNumber(smarts)}
                        </PopupContent>
                        <span className="text-xs text-tertiary-text ml-2">
                            ({item.smartFollowersPercent?.toFixed(1) || "0"}%)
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
                    </span>
                );
            },
            cell: (props) => {
                const views = props.getValue();
                if (!views || views === 0) {
                    return <span className="text-tertiary-text">&minus;</span>;
                }
                const formatted = String(new Intl.NumberFormat("en").format(views));
                return (
                    <PopupContent popup={formatted}>
                        {formatCompactNumber(views)}
                    </PopupContent>
                );
            },
        }),
        columnBuilder.accessorFn((row) => row.totalMentionTweets, {
            id: "totalMentionTweets",
            label: "Total Mentions",
            sortKey: { asc: "total_mention_tweets_asc", desc: "total_mention_tweets_desc" },
            header: () => {
                return (
                    <span className="flex items-center gap-1.5">
                        <HashIcon className="size-[12px]" />
                        Total Mentions
                    </span>
                );
            },
            cell: (props) => {
                const count = props.getValue();
                return (
                    <span className="text-primary-text">
                        {count}
                    </span>
                );
            },
        }),
        columnBuilder.accessorFn((row) => row.watchlistAuthorsMentionedCount, {
            id: "watchlistAuthorsMentioned",
            label: "Watchlist Authors",
            sortKey: { asc: "watchlist_authors_mentioned_count_asc", desc: "watchlist_authors_mentioned_count_desc" },
            header: () => {
                return (
                    <span className="flex items-center gap-1.5">
                        <UserRoundIcon className="size-[12px]" />
                        Watchlist Authors
                    </span>
                );
            },
            cell: (props) => {
                const count = props.getValue();
                const item = props.row.original;
                return (
                    <div className="flex items-center gap-2">
                        <span className="text-primary-text">
                            {count}
                        </span>
                        {item.watchlistAuthorsMentioned && item.watchlistAuthorsMentioned.length > 0 && (
                            <div className="flex -space-x-1">
                                {item.watchlistAuthorsMentioned.slice(0, 3).map((author: string, idx: number) => {
                                    const profileImage = competitorImageMap.get(author.toLowerCase());
                                    return profileImage ? (
                                        <img
                                            key={`${author}-${idx}`}
                                            src={profileImage}
                                            alt={author}
                                            className="w-5 h-5 rounded-full border border-primary-bg object-cover"
                                        />
                                    ) : (
                                        <div
                                            key={`${author}-${idx}`}
                                            className="w-5 h-5 rounded-full bg-subtle-bg border border-primary-bg flex items-center justify-center text-2xs font-medium"
                                        >
                                            {author.charAt(0).toUpperCase()}
                                        </div>
                                    );
                                })}
                                {item.watchlistAuthorsMentioned.length > 3 && (
                                    <div className="w-5 h-5 rounded-full bg-subtle-bg border border-primary-bg flex items-center justify-center text-2xs text-tertiary-text">
                                        +{item.watchlistAuthorsMentioned.length - 3}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                );
            },
        }),
    ]);

    const normalizedSearchTerm = searchTerm.trim().toLowerCase();
    const filteredFans = useMemo(() => {
        if (!normalizedSearchTerm) return fans;
        return fans.filter((fan) => {
            const haystack = [
                fan.author.handle,
                fan.author.name,
                ...fan.watchlistAuthorsMentioned,
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();
            return haystack.includes(normalizedSearchTerm);
        });
    }, [fans, normalizedSearchTerm]);

    const isInitialLoading = fansQuery.isLoading && filteredFans.length === 0;
    const error = fansQuery.error;

    return (
        <AccountTable
            data={filteredFans}
            columns={columns}
            sorting={sort}
            onSortingChange={setSort}
            columnFilters={filter}
            onColumnFiltersChange={setFilter}
            isLoading={isInitialLoading}
            error={error ? "Error loading fans data." : undefined}
            defaultColumnTemplate="200px 1fr 1fr 1fr 1fr 1fr"
            className="table-viewport-scroll"
            hasNextPage={!isInitialLoading && "hasNextPage" in fansQuery && Boolean(fansQuery.hasNextPage)}
            fetchNextPage={
                "fetchNextPage" in fansQuery && typeof fansQuery.fetchNextPage === "function"
                    ? (fansQuery.fetchNextPage as () => void)
                    : undefined
            }
            onTableInstance={onTableInstance}
            emptyMessage="No fans data available yet"
            showLimitBanner={isAtLimit}
        />
    );
}
