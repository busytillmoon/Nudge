"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  useDeleteUserWatchlist,
  useUserWatchlists,
  type UserWatchlistListResponse,
} from "@/features/competitors/api";
import { CreateListDialog } from "@/features/common-followers/components/CreateListDialog";
import { EditListDialog } from "@/features/common-followers/components/EditListDialog";
import {
  Loader2,
  Pencil,
  Play,
  Plus,
  Trash2,
  UsersRound,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { PageHeader, PageHeaderIconChip } from "@/components/ui/page-header";
import { createColumnHelper } from "@/features/table/utils";
import { useReactTable } from "@/features/table/hook";
import * as Table from "@/features/table/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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

type WatchlistSummary = UserWatchlistListResponse["watchlists"][number];

function CommonFollowersNameCell({ watchlist }: { watchlist: WatchlistSummary }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center justify-center w-8 h-8 rounded bg-red/20">
        <UsersRound className="h-4 w-4 text-red" />
      </div>
      <span className="text-sm font-medium text-primary-text">{watchlist.watchlist_name}</span>
    </div>
  );
}

function CommonFollowersTable({
  watchlists,
  isLoading,
  error,
  deletingWatchlistId,
  isDeleting,
  onOpen,
  onEdit,
  onDelete,
}: {
  watchlists: WatchlistSummary[];
  isLoading: boolean;
  error: unknown;
  deletingWatchlistId: string | null;
  isDeleting: boolean;
  onOpen: (watchlist: WatchlistSummary) => void;
  onEdit: (watchlist: WatchlistSummary) => void;
  onDelete: (watchlist: WatchlistSummary) => void;
}) {
  const columnBuilder = createColumnHelper<WatchlistSummary>();

  const { columns } = columnBuilder.build([
    columnBuilder.accessorFn((row) => row, {
      id: "list",
      label: "List",
      enableHiding: false,
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-tertiary-text uppercase">
          List
        </span>
      ),
      cell: (props) => <CommonFollowersNameCell watchlist={props.getValue()} />,
    }),
    columnBuilder.accessorFn((row) => row.items_count, {
      id: "accounts",
      label: "Accounts",
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-tertiary-text uppercase">
          Accounts
        </span>
      ),
      cell: (props) => <span className="text-sm">{props.getValue().toLocaleString()}</span>,
    }),
    columnBuilder.accessorFn((row) => row.created_at, {
      id: "created_on",
      label: "Created on",
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-tertiary-text uppercase">
          Created on
        </span>
      ),
      cell: (props) => {
        const createdAt = props.getValue();
        const date = createdAt ? new Date(createdAt) : null;
        const formatted = date
          ? date.toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })
          : "—";
        return <span className="text-sm">{formatted}</span>;
      },
    }),
    columnBuilder.accessorFn((row) => row, {
      id: "actions",
      label: "",
      header: () => null,
      cell: (props) => {
        const watchlist = props.getValue();
        const isDeletingThis =
          isDeleting && deletingWatchlistId === watchlist.short_id;

        return (
          <div className="flex items-center gap-1 ml-auto">
            <TooltipProvider delayDuration={200}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    className="h-8 w-8 p-0 text-secondary-text hover:text-primary-text"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpen(watchlist);
                    }}
                  >
                    <Play className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="left">
                  <p>Open list</p>
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    className="h-8 w-8 p-0 text-secondary-text hover:text-primary-text"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEdit(watchlist);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="left">
                  <p>Edit</p>
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    className="h-8 w-8 p-0 text-secondary-text hover:text-red"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(watchlist);
                    }}
                    disabled={isDeleting}
                  >
                    {isDeletingThis ? (
                      <Loader2 className="h-4 w-4 animate-spin text-secondary-text" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="left">
                  <p>Delete</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        );
      },
    }),
  ]);

  const table = useReactTable({
    columns,
    data: watchlists,
    manualSorting: true,
    manualFiltering: true,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-sm text-secondary-text">Loading lists...</p>
      </div>
    );
  }

  if (error) {
    const message = error instanceof Error ? error.message : "Failed to load lists.";
    return (
      <div className="p-6">
        <p className="text-sm text-red">Error loading lists: {message}</p>
      </div>
    );
  }

  if (watchlists.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <p className="text-sm text-secondary-text mb-2">No lists found</p>
          <p className="text-xs text-tertiary-text">
            Create a new list using the button above
          </p>
        </div>
      </div>
    );
  }

  return (
    <Table.Container
      isLoading={false}
      error={undefined}
      className="table-viewport-scroll h-full"
      defaultColumnTemplate="1fr 120px 140px 120px"
      table={table}
      rowClassName="hover:bg-subtle-bg transition-colors"
      onRowClick={(data) => onOpen(data)}
      spacer={false}
    />
  );
}

function CommonFollowersContent() {
  const router = useRouter();
  const { toast } = useToast();
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingWatchlist, setEditingWatchlist] = useState<{
    short_id: string;
    watchlist_name: string;
  } | null>(null);
  const [deletingWatchlist, setDeletingWatchlist] = useState<{
    short_id: string;
    watchlist_name: string;
  } | null>(null);

  const {
    data: listData,
    isLoading: watchlistsLoading,
    error: watchlistsError,
  } = useUserWatchlists();
  const deleteWatchlist = useDeleteUserWatchlist();

  const watchlists = listData?.watchlists ?? [];
  const totalLists = watchlists.length;
  const totalAccounts = watchlists.reduce(
    (sum, watchlist) => sum + watchlist.items_count,
    0
  );

  const handleCreateSuccess = (shortId: string) => {
    router.push(`/common-followers/${shortId}`);
  };

  const handleOpenWatchlist = (watchlist: WatchlistSummary) => {
    router.push(`/common-followers/${watchlist.short_id}`);
  };

  const handleConfirmDelete = async () => {
    if (!deletingWatchlist) return;

    try {
      await deleteWatchlist.mutateAsync({ short_id: deletingWatchlist.short_id });
      toast({
        title: "List deleted",
        description: `"${deletingWatchlist.watchlist_name}" has been deleted.`,
      });
      setDeletingWatchlist(null);
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to delete list. Please try again.";
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="flex flex-col min-h-screen-minus-header overflow-hidden">
      <div className="!pt-0">
        <section className="section-heading !mb-0 !space-y-0">
          <PageHeader
            title={
              <span className="flex items-center gap-2.5">
                <PageHeaderIconChip iconSrc="/icons/camera-filters.svg" />
                Common Followers
              </span>
            }
            description={`${totalLists} lists • ${totalAccounts.toLocaleString()} accounts`}
            className="mb-0"
            action={
              <Button
                variant="secondary"
                size="xs"
                onClick={() => setShowCreateDialog(true)}
              >
                <Plus className="h-4 w-4 mr-1" />
                Create new list
              </Button>
            }
          />
        </section>
      </div>

      <div className="table-region-fill min-h-0 flex-1 overflow-hidden pt-2 pb-4">
        <CommonFollowersTable
          watchlists={watchlists}
          isLoading={watchlistsLoading}
          error={watchlistsError}
          deletingWatchlistId={deletingWatchlist?.short_id ?? null}
          isDeleting={deleteWatchlist.isPending}
          onOpen={handleOpenWatchlist}
          onEdit={(watchlist) =>
            setEditingWatchlist({
              short_id: watchlist.short_id,
              watchlist_name: watchlist.watchlist_name,
            })
          }
          onDelete={(watchlist) =>
            setDeletingWatchlist({
              short_id: watchlist.short_id,
              watchlist_name: watchlist.watchlist_name,
            })
          }
        />
      </div>

      <CreateListDialog
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        onSuccess={handleCreateSuccess}
      />

      {editingWatchlist && (
        <EditListDialog
          open={!!editingWatchlist}
          onOpenChange={(open) => !open && setEditingWatchlist(null)}
          shortId={editingWatchlist.short_id}
          currentName={editingWatchlist.watchlist_name}
          onSuccess={() => setEditingWatchlist(null)}
        />
      )}

      <AlertDialog
        open={deletingWatchlist !== null}
        onOpenChange={(open) => !open && setDeletingWatchlist(null)}
      >
        <AlertDialogContent className="bg-primary-card border-neutral-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-primary-text">
              Delete List
            </AlertDialogTitle>
            <AlertDialogDescription className="text-secondary-text">
              Are you sure you want to delete &quot;{deletingWatchlist?.watchlist_name}&quot;?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeletingWatchlist(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-red hover:bg-red/90"
              disabled={deleteWatchlist.isPending}
            >
              {deleteWatchlist.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function CommonFollowersPage() {
  return (
    // <SubscriptionGatedPage mockContent={<MockCommonAudiencePage />}>
      <CommonFollowersContent />
    // </SubscriptionGatedPage>
  );
}
