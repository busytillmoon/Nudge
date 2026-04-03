"use client";

import { type ReactNode, useMemo } from "react";
import { useRouter } from "next/navigation";
import { AccountTable } from "@/components/account-table";
import { UserRoundIcon } from "@/components/icons";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { SaveToAudienceModal } from "@/features/audiences/components";
import { PopupContent } from "@/features/table/cell";
import { createColumnHelper } from "@/features/table/utils";
import { formatCompactNumber } from "@/lib/utils";
import { normalizeXHandle } from "@/lib/x-handle";
import { XIcon } from "@/public/icons/XIcon";

export interface AccountsTableRow {
  handle: string;
  title: string;
  profileImageUrl?: string | null;
  authorId?: number | null;
  followersCount?: number | null;
  smartFollowersCount?: number | null;
  smartFollowersPercent?: number | null;
  totalCampaigns: number;
  totalParticipants: number;
  totalRewardsUsd: number;
  href: string;
}

interface AccountsTableProps {
  rows: AccountsTableRow[];
  participantsLabel?: string;
  isLoading?: boolean;
  hasNextPage?: boolean;
  fetchNextPage?: () => void;
  emptyMessage?: string;
}

const columnBuilder = createColumnHelper<AccountsTableRow>();

const STUDIO_TABLE_WIDTHS: Record<string, string> = {
  entity: "minmax(220px, 1.38fr)",
  followers: "minmax(92px, 0.68fr)",
  smartFollowers: "minmax(112px, 0.8fr)",
  campaigns: "minmax(104px, 0.72fr)",
  participants: "minmax(124px, 0.84fr)",
  rewards: "minmax(120px, 0.82fr)",
  saveAction: "minmax(112px, 0.76fr)",
};

function formatUsdCompact(value: number) {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `$${formatCompactNumber(value, 1)}`;
  return `$${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value)}`;
}

function MetricCell({
  displayValue,
  tooltipValue,
}: {
  displayValue: string;
  tooltipValue?: ReactNode;
}) {
  if (!tooltipValue) {
    return <span>{displayValue}</span>;
  }

  return <PopupContent popup={tooltipValue}>{displayValue}</PopupContent>;
}

function EntityCell({
  title,
  handle,
  profileImageUrl,
}: Pick<AccountsTableRow, "title" | "handle" | "profileImageUrl">) {
  const displayTitle = title.trim() || handle;

  return (
    <div className="flex min-w-0 items-center gap-2">
      {profileImageUrl ? (
        <Avatar className="h-6 w-6">
          <AvatarImage src={profileImageUrl} alt="" />
          <AvatarFallback className="bg-subtle-bg text-tertiary-text">
            <UserRoundIcon className="h-3.5 w-3.5" />
          </AvatarFallback>
        </Avatar>
      ) : (
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-subtle-bg">
          <UserRoundIcon className="h-3.5 w-3.5 text-tertiary-text" />
        </span>
      )}

      <span className="block min-w-0">
        <span className="block truncate font-medium text-primary-text" title={displayTitle}>
          {displayTitle}
        </span>
      </span>
    </div>
  );
}

function StudioActionsCell({
  authorId,
  handle,
  name,
  onExpand,
}: {
  authorId: number | string;
  handle: string;
  name?: string;
  onExpand?: () => void;
}) {
  const fallbackHandle = handle?.replace("@", "") || name || "";
  if (!fallbackHandle) return null;

  const numericId = typeof authorId === "number" ? authorId : Number(authorId);
  const normalizedHandle = normalizeXHandle(handle);
  const profileUrl = normalizedHandle ? `https://x.com/${encodeURIComponent(normalizedHandle)}` : null;

  return (
    <div className="flex w-full items-center justify-end gap-1.5 pr-1">
      {profileUrl ? (
        <a
          href={profileUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(event) => event.stopPropagation()}
          className="pointer-events-none inline-flex h-5 w-5 shrink-0 items-center justify-center text-tertiary-text opacity-0 transition-[opacity,color] duration-150 group-hover/row:pointer-events-auto group-hover/row:opacity-100 group-focus-within/row:pointer-events-auto group-focus-within/row:opacity-100 hover:text-secondary-text focus-visible:pointer-events-auto focus-visible:opacity-100"
          aria-label={`Open @${normalizedHandle} on X`}
          title={`Open @${normalizedHandle} on X`}
        >
          <XIcon className="h-3.5 w-3.5" />
        </a>
      ) : (
        <span aria-hidden="true" className="h-5 w-5 shrink-0 opacity-0" />
      )}

      {onExpand ? (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onExpand();
          }}
          className="group/expand inline-flex h-5 w-5 items-center justify-center text-tertiary-text transition-colors hover:text-secondary-text"
          aria-label={`Expand ${name || handle}`}
        >
          <span
            aria-hidden="true"
            className="h-4 w-4 shrink-0 bg-current opacity-70 transition-opacity group-hover/expand:opacity-100"
            style={{
              maskImage: "url(/icons/arrow-up-right-circle-dotted.svg)",
              WebkitMaskImage: "url(/icons/arrow-up-right-circle-dotted.svg)",
              maskRepeat: "no-repeat",
              WebkitMaskRepeat: "no-repeat",
              maskPosition: "center",
              WebkitMaskPosition: "center",
              maskSize: "16px 16px",
              WebkitMaskSize: "16px 16px",
            }}
          />
        </button>
      ) : null}

      <SaveToAudienceModal
        profile={{ author_handle: fallbackHandle, author_id: numericId }}
        triggerVariant="icon"
        className="h-5 w-5"
      />
    </div>
  );
}

export function AccountsTable({
  rows,
  participantsLabel = "Participants",
  isLoading = false,
  hasNextPage = false,
  fetchNextPage,
  emptyMessage = "No accounts found.",
}: AccountsTableProps) {
  const router = useRouter();

  const columns = useMemo(
    () =>
      columnBuilder.build([
        columnBuilder.accessorFn((row) => row.title.trim() || row.handle, {
          id: "entity",
          label: "Account",
          header: "Account",
          cell: (props) => {
            const item = props.row.original;

            return (
              <EntityCell
                title={item.title}
                handle={item.handle}
                profileImageUrl={item.profileImageUrl}
              />
            );
          },
        }),
        columnBuilder.accessorFn((row) => row.followersCount ?? null, {
          id: "followers",
          label: "Followers",
          header: "Followers",
          cell: (props) => {
            const value = props.getValue();
            return (
              <MetricCell
                displayValue={value == null ? "-" : formatCompactNumber(value)}
                tooltipValue={
                  value == null
                    ? undefined
                    : new Intl.NumberFormat("en-US").format(value)
                }
              />
            );
          },
        }),
        columnBuilder.accessorFn((row) => row.smartFollowersCount ?? null, {
          id: "smartFollowers",
          label: "Smarts",
          header: "Smarts",
          cell: (props) => {
            const value = props.getValue();
            const smartFollowersPercent = props.row.original.smartFollowersPercent ?? null;

            return (
              <MetricCell
                displayValue={value == null ? "-" : formatCompactNumber(value)}
                tooltipValue={
                  value == null
                    ? undefined
                    : (
                        <div className="flex flex-col gap-0.5">
                          <span>{new Intl.NumberFormat("en-US").format(value)}</span>
                          {smartFollowersPercent != null ? (
                            <span className="text-xs text-secondary-text">
                              {smartFollowersPercent.toFixed(1)}% of followers
                            </span>
                          ) : null}
                        </div>
                      )
                }
              />
            );
          },
        }),
        columnBuilder.accessorFn((row) => row.totalCampaigns, {
          id: "campaigns",
          label: "Campaigns",
          header: "Campaigns",
          cell: (props) => {
            const value = props.getValue();
            return (
              <MetricCell
                displayValue={formatCompactNumber(value, 0)}
                tooltipValue={new Intl.NumberFormat("en-US").format(value)}
              />
            );
          },
        }),
        columnBuilder.accessorFn((row) => row.totalParticipants, {
          id: "participants",
          label: participantsLabel,
          header: participantsLabel,
          cell: (props) => {
            const value = props.getValue();
            return (
              <MetricCell
                displayValue={formatCompactNumber(value, 0)}
                tooltipValue={new Intl.NumberFormat("en-US").format(value)}
              />
            );
          },
        }),
        columnBuilder.accessorFn((row) => row.totalRewardsUsd, {
          id: "rewards",
          label: "Rewards",
          header: "Rewards",
          cell: (props) => {
            const value = props.getValue();
            return (
              <MetricCell
                displayValue={formatUsdCompact(value)}
                tooltipValue={`$${new Intl.NumberFormat("en-US", {
                  maximumFractionDigits: 2,
                }).format(value)}`}
              />
            );
          },
        }),
        columnBuilder.display({
          id: "saveAction",
          enableHiding: false,
          enableResizing: false,
          label: "",
          header: () => <span className="sr-only">Actions</span>,
          cell: (props) => {
            const item = props.row.original;
            const displayTitle = item.title.trim() || item.handle;

            return (
              <StudioActionsCell
                authorId={item.authorId ?? 0}
                handle={item.handle}
                name={displayTitle}
                onExpand={() => router.push(item.href)}
              />
            );
          },
        }),
      ]).columns,
    [participantsLabel, router]
  );

  return (
    <AccountTable
      data={rows}
      columns={columns}
      isLoading={isLoading}
      hasNextPage={hasNextPage}
      fetchNextPage={() => {
        fetchNextPage?.();
      }}
      defaultColumnWidths={STUDIO_TABLE_WIDTHS}
      measureInitialColumnWidths={false}
      className="table-viewport-scroll h-full"
      emptyMessage={emptyMessage}
      virtualize
      virtualRowHeight={44}
      virtualOverscan={20}
    />
  );
}
