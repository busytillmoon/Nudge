"use client";

import { useState, useRef, useMemo } from "react";
import { useObserver } from "@/hooks/use-observer";
import type { StreamItem } from "@/features/competitors/types";
import {
    useAuthorStreamMentions,
    useAuthorStreamFollowings,
    type StreamMentionsResponse,
    type StreamFollowingsResponse,
} from "@/features/competitors/api";
import {
    transformStreamMentionsToStreamItem,
    transformStreamFollowingsToStreamItem,
} from "@/features/competitors/dto";
import { cn } from "@/lib/utils";
import { createColumnHelper } from "@/features/table/utils";
import { useReactTable } from "@/features/table/hook";
import * as Table from "@/features/table/table";
import type * as Ttable from "@tanstack/react-table";
import {
    UserRoundIcon,
    ExternalLinkIcon,
    StarIcon,
    HashIcon,
    Globe,
} from "@/components/icons";

export default function StreamTable({ watchlistShortId }: { watchlistShortId: string }) {
    const [streamType, setStreamType] = useState<"mentions" | "followings">("mentions");
    const [sort, setSort] = useState<Ttable.SortingState>([]);

    // Queries - both enabled to allow preloading, but we'll use the active one
    const mentionsQuery = useAuthorStreamMentions(
        watchlistShortId,
        "1d",
        sort[0]?.id === "latestTweetTime" && sort[0]?.desc ? "latest_mention_desc" : "latest_mention_desc"
    );

    const followingsQuery = useAuthorStreamFollowings(
        watchlistShortId,
        "7d",
        sort[0]?.id === "latestTweetTime" && sort[0]?.desc ? "following_time_desc" : "following_time_desc"
    );

    const activeQuery = streamType === "mentions" ? mentionsQuery : followingsQuery;

    const items = useMemo(() => {
        if (streamType === "mentions") {
            if (mentionsQuery.data && 'pages' in mentionsQuery.data) {
                const infiniteData = mentionsQuery.data as { pages: StreamMentionsResponse[] };
                const allItems = infiniteData.pages.flatMap((page: StreamMentionsResponse) => page.result || []);
                const transformed = allItems.map((item: any, index: number) => transformStreamMentionsToStreamItem(item, index));
                console.log("Stream Mentions Data:", { allItems: allItems.length, transformed: transformed.slice(0, 3) });
                return transformed;
            }
        } else {
            if (followingsQuery.data && 'pages' in followingsQuery.data) {
                const infiniteData = followingsQuery.data as { pages: StreamFollowingsResponse[] };
                const allItems = infiniteData.pages.flatMap((page: StreamFollowingsResponse) => page.result || []);
                const transformed = allItems.map((item: any, index: number) => transformStreamFollowingsToStreamItem(item, index));
                return transformed;
            }
        }
        return [];
    }, [streamType, mentionsQuery.data, followingsQuery.data]);

    const loadMoreRef = useRef<HTMLLIElement>(null);

    useObserver(
        loadMoreRef,
        () => {
            if (
                "fetchNextPage" in activeQuery &&
                typeof activeQuery.fetchNextPage === "function"
            ) {
                (activeQuery.fetchNextPage as () => void)();
            }
        },
        [
            "hasNextPage" in activeQuery
                ? activeQuery.hasNextPage
                : undefined,
            activeQuery.isLoading,
        ]
    );

    const columnBuilder = createColumnHelper<StreamItem>();
    const { columns } = columnBuilder.build([
        columnBuilder.accessorFn((row) => row.account.handle?.replace("@", "") || row.account.name, {
            id: "account",
            label: "Account",
            enableHiding: false,
            header: () => {
                return (
                    <span className="flex items-center gap-1.5">
                        <UserRoundIcon className="size-[12px]" />
                        Account
                    </span>
                );
            },
            cell: (props) => {
                const item = props.row.original;
                const handle = item.account.handle?.replace("@", "") || item.account.name;

                return (
                    <div className="flex items-center">
                        {item.account.profileImage ? (
                            <img
                                src={item.account.profileImage}
                                alt=""
                                width={18}
                                height={18}
                                className="rounded-full object-cover"
                            />
                        ) : (
                            <UserRoundIcon className="text-tertiary-text size-[18px] bg-subtle-bg rounded-full p-1" />
                        )}

                        <span className="ml-1.5">{handle}</span>

                        {item.account.influencer && (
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
        columnBuilder.accessorFn((row) => row.type, {
            id: "type",
            label: "Type",
            header: () => {
                return (
                    <span className="flex items-center gap-1.5">
                        <HashIcon className="size-[12px]" />
                        Type
                    </span>
                );
            },
            cell: (props) => {
                const type = props.getValue();
                return (
                    <span className={type === "Mentioned" ? "text-blue" : "text-green"}>
                        {type}
                    </span>
                );
            },
        }),
        columnBuilder.accessorFn((row) => row.tokenSymbol?.name || "-", {
            id: "details",
            label: "Details",
            header: () => {
                return (
                    <span className="flex items-center gap-1.5">
                        <HashIcon className="size-[12px]" />
                        Details
                    </span>
                );
            },
            cell: (props) => {
                const item = props.row.original;
                return item.tokenSymbol?.name ? (
                    <span className="text-primary-text">{item.tokenSymbol.name}</span>
                ) : (
                    <span className="text-tertiary-text">&minus;</span>
                );
            },
        }),
        columnBuilder.accessorFn((row) => row.count || 0, {
            id: "count",
            label: "Count",
            header: () => {
                return (
                    <span className="flex items-center gap-1.5">
                        <HashIcon className="size-[12px]" />
                        Count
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
        columnBuilder.accessorFn((row) => row.latestTweetTime, {
            id: "latestTweetTime",
            label: "Time",
            header: () => {
                return (
                    <span className="flex items-center gap-1.5">
                        <Globe className="size-[12px]" />
                        Time
                    </span>
                );
            },
            cell: (props) => {
                const time = props.getValue();
                return (
                    <span className="text-secondary-text">
                        {time}
                    </span>
                );
            },
        }),
    ]);

    const table = useReactTable({
        columns,
        data: items,
        manualSorting: true,
        state: {
            sorting: sort,
        },
        onSortingChange: setSort,
    });

    const isInitialLoading = activeQuery.isLoading && items.length === 0;
    const error = activeQuery.error;
    const isEmpty = items.length === 0;

    // Debug logging
    console.log("Stream Table Debug:", {
        streamType,
        itemsCount: items.length,
        items: items.slice(0, 2),
        tableRowCount: table.getRowModel().rows.length,
        isLoading: activeQuery.isLoading,
        isInitialLoading,
        isEmpty,
        hasData: !!activeQuery.data,
        error: !!error,
        columns: columns.length
    });

    return (
        <>
            <div className="mb-2 flex gap-2">
                <button
                    onClick={() => setStreamType("mentions")}
                    className={cn(
                        "px-3 py-1.5 text-sm rounded-full transition-colors",
                        streamType === "mentions"
                            ? "bg-secondary-bg text-primary-text font-medium"
                            : "text-secondary-text hover:bg-subtle-bg"
                    )}
                >
                    Mentions
                </button>
                <button
                    onClick={() => setStreamType("followings")}
                    className={cn(
                        "px-3 py-1.5 text-sm rounded-full transition-colors",
                        streamType === "followings"
                            ? "bg-secondary-bg text-primary-text font-medium"
                            : "text-secondary-text hover:bg-subtle-bg"
                    )}
                >
                    Following
                </button>
            </div>

            {/* <div className="flex justify-end mb-2">
                <Table.ViewButton table={table} />
            </div> */}

            <Table.Container
                isLoading={isInitialLoading}
                error={error ? "Error loading stream data." : undefined}
                className="table-viewport-scroll"
                defaultColumnTemplate="200px 100px 150px 100px 120px"
                table={table}
                spacer={false}
                hasMore={!isInitialLoading && "hasNextPage" in activeQuery && Boolean(activeQuery.hasNextPage)}
                loadMoreRef={loadMoreRef}
            >
                {isEmpty && !isInitialLoading ? (
                    <li className="col-span-full pt-24 flex items-center justify-center text-xs text-tertiary-text">
                        No stream data found
                    </li>
                ) : null}
            </Table.Container>
        </>
    );
}
