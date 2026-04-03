"use client";

import { useMemo, useState } from "react";
import type { PreTGEAccount } from "@/features/competitors/types";
import {
    usePreTGEKOLs,
    type KOLAccountsResponse,
} from "@/features/competitors/api";
import { transformKOLAccountToPreTGEAccount } from "@/features/competitors/dto";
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

export default function PreTGETable({
    accounts: initialAccounts,
    watchlistShortId,
    searchTerm = "",
    onTableInstance,
}: {
    accounts?: PreTGEAccount[];
    watchlistShortId: string;
    searchTerm?: string;
    onTableInstance?: (table: Ttable.Table<PreTGEAccount> | null) => void;
}) {
    const [sort, setSort] = useState<Ttable.SortingState>([]);
    const [filter, setFilter] = useState<Ttable.ColumnFiltersState>([]);

    // Fetch Pre TGE KOLs data
    const preTGEQuery = usePreTGEKOLs(watchlistShortId, "projects_mentioned_count_desc");

    // Transform API data to PreTGEAccount format - flatten all pages
    const accounts = useMemo(() => {
        if (preTGEQuery.data && 'pages' in preTGEQuery.data) {
            const infiniteData = preTGEQuery.data as { pages: KOLAccountsResponse[] };
            const allAccounts = infiniteData.pages.flatMap((page: KOLAccountsResponse) => page.result || []);
            return allAccounts.map((account: Parameters<typeof transformKOLAccountToPreTGEAccount>[0], index: number) =>
                transformKOLAccountToPreTGEAccount(account, index)
            );
        }
        return initialAccounts || [];
    }, [preTGEQuery.data, initialAccounts]);

    const isAtLimit = useMemo(() => {
        if (!preTGEQuery.data || !('pages' in preTGEQuery.data)) return false;
        const pages = (preTGEQuery.data as { pages: KOLAccountsResponse[] }).pages;
        const lastPage = pages[pages.length - 1];
        return accounts.length >= 150 && lastPage?.is_more_data === true;
    }, [preTGEQuery.data, accounts.length]);

    const columnBuilder = createColumnHelper<PreTGEAccount>();
    const { columns } = columnBuilder.build([
        columnBuilder.accessorFn((row) => row.author.handle?.replace("@", "") || row.author.name, {
            id: "author",
            label: "Author",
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
        columnBuilder.accessorFn((row) => row.mentioned, {
            id: "projectsMentioned",
            label: "Projects Mentioned",
            header: () => {
                return (
                    <span className="flex items-center gap-1.5">
                        <HashIcon className="size-[12px]" />
                        Projects Mentioned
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
                        {item.followedBeforeTGEWithImage && item.followedBeforeTGEWithImage.length > 0 && (
                            <div className="flex -space-x-1">
                                {item.followedBeforeTGEWithImage.slice(0, 3).map((project: { handle: string; profile_image_url: string }, idx: number) => (
                                    <img
                                        key={`${project.handle}-${idx}`}
                                        src={project.profile_image_url}
                                        alt={project.handle}
                                        className="w-5 h-5 rounded-full border border-primary-bg object-cover"
                                    />
                                ))}
                                {item.followedBeforeTGEWithImage.length > 3 && (
                                    <div className="w-5 h-5 rounded-full bg-subtle-bg border border-primary-bg flex items-center justify-center text-2xs text-tertiary-text">
                                        +{item.followedBeforeTGEWithImage.length - 3}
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
    const filteredAccounts = useMemo(() => {
        if (!normalizedSearchTerm) return accounts;
        return accounts.filter((account) => {
            const haystack = [
                account.author.handle,
                account.author.name,
                ...account.followedBeforeTGE,
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();
            return haystack.includes(normalizedSearchTerm);
        });
    }, [accounts, normalizedSearchTerm]);

    const isInitialLoading = preTGEQuery.isLoading && filteredAccounts.length === 0;
    const error = preTGEQuery.error;

    return (
        <AccountTable
            data={filteredAccounts}
            columns={columns}
            sorting={sort}
            onSortingChange={setSort}
            columnFilters={filter}
            onColumnFiltersChange={setFilter}
            isLoading={isInitialLoading}
            error={error ? "Error loading shared influencer data." : undefined}
            defaultColumnTemplate="200px 1fr 1fr 1fr 1fr"
            className="table-viewport-scroll"
            hasNextPage={!isInitialLoading && "hasNextPage" in preTGEQuery && Boolean(preTGEQuery.hasNextPage)}
            fetchNextPage={
                "fetchNextPage" in preTGEQuery && typeof preTGEQuery.fetchNextPage === "function"
                    ? (preTGEQuery.fetchNextPage as () => void)
                    : undefined
            }
            onTableInstance={onTableInstance}
            emptyMessage="No shared influencer data available yet"
            showLimitBanner={isAtLimit}
        />
    );
}
