"use client";

import { useState, useRef, useMemo, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useObserver } from "@/hooks/use-observer";
import type { Competitor } from "@/features/competitors/types";
import { useTableSelection } from "@/features/directory/hooks/useTableSelection";
import {
    SelectionBar,
    RowContextMenuPortal,
    DragGhost,
    SaveToAudienceModalBatch,
    useSelectionDragDrop,
    useAddSelectedToAudience,
    type ContextMenuState,
} from "./CompetitorsWatchlistTableSelection";
import {
    useWatchlist,
    useAuthorDetails,
    useDeleteCompetitors,
    type AuthorDetailsResponse,
} from "@/features/competitors/api";
import { transformAuthorDetailsToCompetitor } from "@/features/competitors/dto";
import { createColumnHelper } from "@/features/table/utils";
import { useReactTable } from "@/features/table/hook";
import * as Table from "@/features/table/table";
import { PopupContent } from "@/features/table/cell";
import type * as Ttable from "@tanstack/react-table";
import {
    UserRoundIcon,
    ExternalLinkIcon,
    StarIcon,
    BrainIcon,
    ChartNoAxesColumnIncreasingIcon,
    DollarSignIcon,
    ArrowUpRight,
    ArrowDownRight,
    Trash2,
    Loader2,
} from "@/components/icons";
import { ArrowLabelIcon } from "@/components/icons/arrow-label";
import { formatCompactNumber } from "../utils";
import { useUser } from "@/lib/auth/context/user-context";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

// Define columns outside component to prevent recreation on every render
const competitorColumnBuilder = createColumnHelper<Competitor>();

const { columns: competitorColumns, mappedSortingState: competitorMappedSortingState } =
    competitorColumnBuilder.build([
        competitorColumnBuilder.accessorFn((row) => row.handle?.replace("@", "") || row.name, {
            id: "author",
            label: "Author",
            sortKey: { asc: "author_asc", desc: "author_desc" },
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
                const handle = props.getValue();
                const item = props.row.original;

                return (
                    <div className="flex items-center text-primary-text">
                        {item.profileImage ? (
                            <img
                                src={item.profileImage}
                                alt=""
                                width={18}
                                height={18}
                                className="rounded-full object-cover"
                            />
                        ) : (
                            <UserRoundIcon className="text-tertiary-text size-[18px] bg-subtle-bg rounded-full p-1" />
                        )}

                        <span className="ml-1.5">{handle}</span>

                        {item.isCurrentUser && (
                            <span className="ml-1 px-1.5 py-0.5 text-2xs font-medium bg-red/10 text-red rounded">
                                YOU
                            </span>
                        )}

                        {item.quality === "Good" && (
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
        competitorColumnBuilder.accessorFn((row) => row.followers, {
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
                        <div className="text-primary-text">
                            {formatCompactNumber(followers)}
                        </div>
                    </PopupContent>
                );
            },
        }),
        competitorColumnBuilder.accessorFn((row) => row.smartFollowers || 0, {
            id: "smartFollowers",
            label: "Smart Followers",
            sortKey: { asc: "smart_followers_count_asc", desc: "smart_followers_count_desc" },
            header: () => {
                return (
                    <span className="flex items-center gap-1.5">
                        <BrainIcon className="size-[12px]" />
                        Smart
                    </span>
                );
            },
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
        competitorColumnBuilder.accessorFn((row) => row.avgViews7d || 0, {
            id: "avgViews7d",
            label: "Avg. Views (7d)",
            sortKey: { asc: "average_views_7day_asc", desc: "average_views_7day_desc" },
            header: () => {
                return (
                    <span className="flex items-center gap-1.5">
                        <ChartNoAxesColumnIncreasingIcon className="size-[12px]" />
                        Avg. Views (7d)
                    </span>
                );
            },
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
        competitorColumnBuilder.accessorFn((row) => row.avgViews30d || 0, {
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
        competitorColumnBuilder.accessorFn((row) => row.totalTweets7d || 0, {
            id: "totalTweets7d",
            label: "Posts (7d)",
            sortKey: {
                asc: "actual_total_tweets_7day_asc",
                desc: "actual_total_tweets_7day_desc",
            },
            header: () => {
                return (
                    <span className="flex items-center gap-1.5 whitespace-nowrap">
                        <ArrowLabelIcon className="size-[12px]" />
                        Posts (7d)
                    </span>
                );
            },
            cell: (props) => {
                const tweets = props.getValue();
                const formatted = String(new Intl.NumberFormat("en").format(tweets));
                return (
                    <PopupContent popup={formatted}>
                        <div className="text-primary-text">
                            {formatCompactNumber(tweets)}
                        </div>
                    </PopupContent>
                );
            },
        }),
        competitorColumnBuilder.accessorFn((row) => row.tweets30d || 0, {
            id: "tweets30d",
            label: "Posts (30d)",
            header: () => {
                return (
                    <span className="flex items-center gap-1.5">
                        <ArrowLabelIcon className="size-[12px]" />
                        Posts (30d)
                    </span>
                );
            },
            cell: (props) => {
                const tweets = props.getValue();
                const item = props.row.original;
                const formatted = String(new Intl.NumberFormat("en").format(tweets));
                const percent = item.tweets30dPercent ?? 0;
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
                            <div className="text-primary-text">
                                {formatCompactNumber(tweets)}
                            </div>
                        </PopupContent>
                        {item.tweets30dPercent !== undefined && (
                            <span className={`flex items-center text-xs ml-2 ${percentColor}`}>
                                {isPositive && <ArrowUpRight className="w-3 h-3 mr-0.5" />}
                                {isNegative && <ArrowDownRight className="w-3 h-3 mr-0.5" />}
                                {percent !== 0 && `${Math.abs(percent).toFixed(1)}%`}
                                {percent === 0 && <span className="text-tertiary-text">0%</span>}
                            </span>
                        )}
                    </div>
                );
            },
        }),
        competitorColumnBuilder.accessorFn((row) => row.symbolsAllTime || 0, {
            id: "symbolsAllTime",
            label: "Cashtags (All Time)",
            header: () => {
                return (
                    <span className="flex items-center gap-1.5">
                        <DollarSignIcon className="size-[12px]" />
                        Cashtags (All Time)
                    </span>
                );
            },
            cell: (props) => {
                const symbols = props.getValue();
                const formatted = String(new Intl.NumberFormat("en").format(symbols));
                return (
                    <PopupContent popup={formatted}>
                        <div className="text-primary-text">
                            {formatCompactNumber(symbols)}
                        </div>
                    </PopupContent>
                );
            },
        }),
        competitorColumnBuilder.accessorFn((row) => row.symbols24hr || 0, {
            id: "symbols24hr",
            label: "Cashtags (24hr)",
            header: () => {
                return (
                    <span className="flex items-center gap-1.5">
                        <DollarSignIcon className="size-[12px]" />
                        Cashtags (24hr)
                    </span>
                );
            },
            cell: (props) => {
                const symbols = props.getValue();
                const formatted = String(new Intl.NumberFormat("en").format(symbols));
                return (
                    <PopupContent popup={formatted}>
                        <div className="text-primary-text">
                            {formatCompactNumber(symbols)}
                        </div>
                    </PopupContent>
                );
            },
        }),
    ]);

export default function CompetitorsWatchlistTable({
    competitors: initialCompetitors,
    watchlistShortId,
    onTableInstance,
}: {
    competitors?: Competitor[];
    watchlistShortId: string;
    onTableInstance?: (table: Ttable.Table<Competitor> | null) => void;
}) {
    const [sort, setSort] = useState<Ttable.SortingState>([]);
    const [filter, setFilter] = useState<Ttable.ColumnFiltersState>([]);
    const [deletingHandle, setDeletingHandle] = useState<string | null>(null);
    const [pendingDeleteHandle, setPendingDeleteHandle] = useState<string | null>(null);
    const { user } = useUser();
    const { toast } = useToast();
    const { mutateAsync: deleteCompetitors, isPending: isDeletingCompetitor } = useDeleteCompetitors();

    // Fetch watchlist using dynamic short_id
    const { data: watchlistData, isLoading: isLoadingWatchlist, error: watchlistError } = useWatchlist(watchlistShortId);

    // Extract author handles from watchlist
    const competitorHandles = useMemo(
        () => watchlistData?.items?.map((item: { author_handle: string }) => item.author_handle) || [],
        [watchlistData?.items]
    );

    // Get user handle (remove @ if present)
    const userHandle = user?.x_handle?.replace(/^@/, "") || null;

    // Combine user handle with competitor handles, avoiding duplicates (case-insensitive)
    const authorHandles = useMemo(() => {
        const handles = [...competitorHandles];
        if (userHandle) {
            const userHandleLower = userHandle.toLowerCase();
            const isDuplicate = handles.some(h => h.toLowerCase() === userHandleLower);
            if (!isDuplicate) {
                handles.unshift(userHandle); // Add user handle at the beginning
            }
        }
        return handles;
    }, [competitorHandles, userHandle]);

    // Get mapped sort state for API
    const sortBy = competitorMappedSortingState(sort) || "followers_count_desc";

    // Fetch author details for all competitors in watchlist with infinite query
    const authorDetailsQuery = useAuthorDetails(authorHandles, sortBy);

    const loadMoreRef = useRef<HTMLLIElement>(null);

    // Transform API data to Competitor format - separate user row and competitor rows
    const { userRow, competitorRows } = useMemo(() => {
        if (authorDetailsQuery.data && 'pages' in authorDetailsQuery.data) {
            const infiniteData = authorDetailsQuery.data as { pages: AuthorDetailsResponse[] };
            const allAuthors = infiniteData.pages.flatMap((page: AuthorDetailsResponse) => page.result || []);

            const transformed = allAuthors.map((author, index: number) =>
                transformAuthorDetailsToCompetitor(author, index)
            );

            // Find and mark user's row
            let userRow: Competitor | null = null;
            const competitors: Competitor[] = [];

            transformed.forEach((competitor) => {
                const handleWithoutAt = competitor.handle?.replace("@", "") || competitor.id;
                if (userHandle && handleWithoutAt.toLowerCase() === userHandle.toLowerCase()) {
                    userRow = { ...competitor, isCurrentUser: true };
                } else {
                    competitors.push(competitor);
                }
            });

            return { userRow, competitorRows: competitors };
        }

        // If using initialCompetitors, check if user is in there
        if (initialCompetitors && userHandle) {
            const userIndex = initialCompetitors.findIndex(
                (c) => c.handle?.replace("@", "").toLowerCase() === userHandle.toLowerCase()
            );
            if (userIndex >= 0) {
                const user = { ...initialCompetitors[userIndex], isCurrentUser: true };
                const competitors = initialCompetitors.filter((_, i) => i !== userIndex);
                return { userRow: user, competitorRows: competitors };
            }
        }

        return { userRow: null, competitorRows: initialCompetitors || [] };
    }, [authorDetailsQuery.data, initialCompetitors, userHandle]);

    // Combine: user row first (pinned), then competitors
    const competitors = useMemo(() => {
        return userRow ? [userRow, ...competitorRows] : competitorRows;
    }, [userRow, competitorRows]);

    useObserver(
        loadMoreRef,
        () => {
            if (
                "fetchNextPage" in authorDetailsQuery &&
                typeof authorDetailsQuery.fetchNextPage === "function"
            ) {
                (authorDetailsQuery.fetchNextPage as () => void)();
            }
        },
        [
            "hasNextPage" in authorDetailsQuery
                ? authorDetailsQuery.hasNextPage
                : undefined,
            authorDetailsQuery.isLoading,
        ]
    );

    const isLoading = isLoadingWatchlist || authorDetailsQuery.isLoading;
    const error = watchlistError || authorDetailsQuery.error;

    const handleDeleteCompetitor = useCallback(
        async () => {
            const normalizedHandle = pendingDeleteHandle?.replace(/^@/, "").trim();
            if (!normalizedHandle || isDeletingCompetitor) {
                return;
            }

            try {
                setDeletingHandle(normalizedHandle.toLowerCase());
                await deleteCompetitors([normalizedHandle]);
                setPendingDeleteHandle(null);
                toast({
                    title: "Competitor removed",
                    description: `@${normalizedHandle} was removed from your competitor list.`,
                });
            } catch (deleteError) {
                toast({
                    title: "Could not remove competitor",
                    description:
                        deleteError instanceof Error
                            ? deleteError.message
                            : "Failed to remove competitor. Please try again.",
                    variant: "destructive",
                });
            } finally {
                setDeletingHandle(null);
            }
        },
        [deleteCompetitors, isDeletingCompetitor, pendingDeleteHandle, toast]
    );

    const columns = useMemo(
        () => [
            ...competitorColumns,
            competitorColumnBuilder.display({
                id: "actions",
                label: "",
                header: () => <span className="sr-only">Actions</span>,
                cell: (props) => {
                    const item = props.row.original;
                    if (item.isCurrentUser) {
                        return null;
                    }

                    const handle = item.handle?.replace(/^@/, "").trim() || "";
                    if (!handle) {
                        return null;
                    }

                    const isRowDeleting =
                        isDeletingCompetitor &&
                        deletingHandle === handle.toLowerCase();

                    return (
                        <div className="flex items-center justify-end">
                            <button
                                type="button"
                                onClick={(event) => {
                                    event.stopPropagation();
                                    setPendingDeleteHandle(handle);
                                }}
                                disabled={isDeletingCompetitor}
                                className="size-7 rounded-md flex items-center justify-center text-tertiary-text hover:text-red hover:bg-red/10 disabled:opacity-50 disabled:cursor-not-allowed"
                                title={`Remove @${handle}`}
                                aria-label={`Remove @${handle}`}
                            >
                                {isRowDeleting ? (
                                    <Loader2 className="size-3.5 animate-spin" />
                                ) : (
                                    <Trash2 className="size-3.5" />
                                )}
                            </button>
                        </div>
                    );
                },
            }),
        ],
        [deletingHandle, isDeletingCompetitor]
    );

    const table = useReactTable({
        columns,
        data: competitors,
        manualSorting: true,
        manualFiltering: true,
        state: {
            sorting: sort,
            columnFilters: filter,
        },
        onSortingChange: setSort,
        onColumnFiltersChange: setFilter,
    });

    useEffect(() => {
        onTableInstance?.(table);
        return () => onTableInstance?.(null);
    }, [onTableInstance, table]);

    const isEmpty = competitors.length === 0;
    const isInitialLoading = isLoading && !competitors.length;

    // ─── Selection ──────────────────────────────────────────────────────
    const router = useRouter();
    const getId = useCallback((c: Competitor) => c.handle?.replace(/^@/, "") || c.id, []);
    const allIds = useMemo(() => competitors.map((c) => c.handle?.replace(/^@/, "") || c.id), [competitors]);
    const selection = useTableSelection<Competitor>(getId, allIds);

    const selectedCompetitors = useMemo(
        () => selection.getSelectedItems(competitors),
        [selection, competitors]
    );

    const [saveModalOpen, setSaveModalOpen] = useState(false);
    const [contextMenu, setContextMenu] = useState<ContextMenuState>({ open: false, x: 0, y: 0 });
    const { addToAudience } = useAddSelectedToAudience();

    const handleRowMouseClick = useCallback(
        (data: Competitor, _row: Ttable.Row<Competitor>, event: React.MouseEvent) => {
            const target = event.target as HTMLElement;
            if (target.closest("a, button, [role=button]")) return;
            const id = data.handle?.replace(/^@/, "") || data.id;
            selection.handleRowClick(id, _row.index, event);
        },
        [selection]
    );

    const handleRowContextMenu = useCallback(
        (data: Competitor, row: Ttable.Row<Competitor>, event: React.MouseEvent) => {
            event.preventDefault();
            const id = data.handle?.replace(/^@/, "") || data.id;
            if (!selection.isSelected(id)) {
                selection.handleRowClick(id, row.index, {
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
        (data: Competitor, row: Ttable.Row<Competitor>) => {
            if (data.isCurrentUser) return "bg-red/5 border-red/20";
            const id = data.handle?.replace(/^@/, "") || data.id;
            if (!selection.isSelected(id)) return "";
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
            void addToAudience(selectedCompetitors, listShortId, listName);
        },
        [addToAudience, selectedCompetitors]
    );

    const handleTargetInCampaign = useCallback(() => {
        const handles = selectedCompetitors.map((c) => c.handle?.replace(/^@/, "") || "").filter(Boolean).join(",");
        router.push(`/studio/campaigns/new?handles=${encodeURIComponent(handles)}`);
    }, [selectedCompetitors, router]);

    const { isDragging, ghostPos, ghostCount, startDrag } = useSelectionDragDrop(
        selectedCompetitors,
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
                isLoading={isInitialLoading}
                error={error ? "Error loading competitors data." : undefined}
                className="table-viewport-scroll"
                defaultColumnTemplate="200px 0.8fr 1fr 1fr 1.1fr 1fr 1fr 1.2fr 1fr 72px"
                table={table}
                spacer={false}
                rowClassName={rowClassName}
                onRowMouseClick={handleRowMouseClick}
                onRowContextMenu={handleRowContextMenu}
                onMouseDown={selection.hasSelection ? startDrag : undefined}
                hasMore={!isInitialLoading && "hasNextPage" in authorDetailsQuery && Boolean(authorDetailsQuery.hasNextPage)}
                loadMoreRef={loadMoreRef}
            >
                {!isInitialLoading && isEmpty ? (
                    <li className="col-span-full pt-24 flex items-center justify-center text-xs text-primary-text">
                        Nothing here yet
                    </li>
                ) : null}
            </Table.Container>

            <RowContextMenuPortal
                state={contextMenu}
                onClose={() => setContextMenu({ open: false, x: 0, y: 0 })}
                selectedCompetitors={selectedCompetitors}
                onMoveToList={handleMoveToList}
                onTargetInCampaign={handleTargetInCampaign}
            />

            <DragGhost
                count={ghostCount}
                position={ghostPos}
                visible={isDragging}
            />

            <SaveToAudienceModalBatch
                competitors={selectedCompetitors}
                open={saveModalOpen}
                onOpenChange={setSaveModalOpen}
            />

            <AlertDialog
                open={pendingDeleteHandle !== null}
                onOpenChange={(open) => {
                    if (!open && !isDeletingCompetitor) {
                        setPendingDeleteHandle(null);
                    }
                }}
            >
                <AlertDialogContent className="bg-primary-card border-neutral-border">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-primary-text">
                            Remove competitor?
                        </AlertDialogTitle>
                        <AlertDialogDescription className="text-secondary-text">
                            {`Remove @${pendingDeleteHandle ?? ""} from your competitors list?`}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeletingCompetitor}>
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={() => void handleDeleteCompetitor()}
                            className="bg-red hover:bg-red/90"
                            disabled={isDeletingCompetitor}
                        >
                            {isDeletingCompetitor ? (
                                <>
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                    Removing...
                                </>
                            ) : (
                                "Remove"
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
