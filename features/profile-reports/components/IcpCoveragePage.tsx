"use client";

import Link from "next/link";
import { useMemo } from "react";
import { MessageCircle } from "@/components/icons";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  ICP_COVERAGE_SNAPSHOT,
  ICP_COVERAGE_TOP_MATCHES,
  buildIcpCoverageActions,
  formatFull,
  type IcpCoverageTopMatch,
} from "@/features/profile-reports/demo-state";
import { cn } from "@/lib/utils";

const PREVIEW_COUNT = 5;

function IcpFunnelBarRow({
  label,
  value,
  barWidthPct,
  barClassName,
  trackOnly = false,
}: {
  label: string;
  value: number;
  barWidthPct: number;
  /** Tailwind fill color classes; omit when `trackOnly` (Warm row — grey track only). */
  barClassName?: string;
  /** When true, only the grey track is shown (original ICP card — Warm stage). */
  trackOnly?: boolean;
}) {
  const w = Math.min(100, Math.max(2, barWidthPct));
  return (
    <div className="contents">
      <span className="text-sm font-medium text-primary-text leading-none">{label}</span>
      <span className="tabular-nums text-sm font-semibold text-primary-text text-right leading-none">
        {formatFull(value)}
      </span>
      <div className="col-span-2 mt-1.5">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary-bg">
          {!trackOnly && barClassName ? (
            <div
              className={cn("h-full min-w-[2px] rounded-full", barClassName)}
              style={{ width: `${w}%` }}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** Warm ICP summary + funnel bars + primary CTA — project hero and standalone ICP page. */
export function IcpCoverageSummaryCardWithCta({
  className,
  ctaTestId = "icp-primary-cta",
}: {
  className?: string;
  ctaTestId?: string;
}) {
  const selectedAction = useMemo(
    () => buildIcpCoverageActions(ICP_COVERAGE_SNAPSHOT)[0],
    [],
  );

  const snap = ICP_COVERAGE_SNAPSHOT;
  const warm = snap.warmAccounts;
  const contacted = snap.contactedAccounts;
  const replied = snap.repliedAccounts;
  const engaged = snap.engagedAccounts;
  const followers = snap.totalFollowers;
  const addressable = snap.totalAddressableUsers;
  const untouchedGap = Math.max(0, addressable - warm);

  const icpFollowerPct = (warm / Math.max(followers, 1)) * 100;
  const icpFollowerPctLabel =
    icpFollowerPct >= 10 ? icpFollowerPct.toFixed(1) : icpFollowerPct.toFixed(2);

  const funnelMax = Math.max(warm, 1);
  const contactedBarPct = (contacted / funnelMax) * 100;
  const repliedBarPct = (replied / funnelMax) * 100;
  const engagedBarPct = (engaged / funnelMax) * 100;

  const summaryAria = `Warm ICP accounts ${formatFull(warm)}, ${icpFollowerPctLabel} percent of ${formatFull(followers)} followers. Untouched ICP gap ${formatFull(untouchedGap)} accounts. Funnel: warm ${formatFull(warm)}, contacted ${formatFull(contacted)}, replied ${formatFull(replied)}, engaged ${formatFull(engaged)}.`;

  return (
    <div className={cn("flex w-full max-w-[min(100vw-1.5rem,400px)] flex-col gap-5", className)} data-testid="icp-coverage-summary-card">
      <div
        className="rounded-[28px] border border-subtle-border bg-primary-card p-6 shadow-[0_8px_32px_rgba(25,28,29,0.08)] sm:p-8 dark:shadow-[0_12px_36px_rgba(0,0,0,0.28)]"
        role="region"
        aria-label={summaryAria}
      >
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 items-start">
          {/* Top summary rows */}
          <div className="col-span-2 grid grid-cols-subgrid gap-x-4 gap-y-5">
            <div className="contents">
              <div className="min-w-0">
                <p className="text-xs font-medium text-tertiary-text">Warm ICP accounts</p>
                <p className="mt-1.5 text-sm leading-snug text-secondary-text">
                  {icpFollowerPctLabel}% of the current follower base matches the ICP.
                </p>
              </div>
              <p className="font-seasonMix text-3xl font-medium tabular-nums tracking-tight text-primary-text text-right leading-none pt-0.5">
                {formatFull(warm)}
              </p>
            </div>
            <div className="contents">
              <div className="min-w-0">
                <p className="text-xs font-medium text-tertiary-text">Untouched ICP gap</p>
                <p className="mt-1.5 text-sm leading-snug text-secondary-text">
                  Accounts still outside your current reach.
                </p>
              </div>
              <p className="font-seasonMix text-3xl font-medium tabular-nums tracking-tight text-primary-text text-right leading-none pt-0.5">
                {formatFull(untouchedGap)}
              </p>
            </div>
          </div>

          {/* Funnel rows */}
          <div className="col-span-2 grid grid-cols-subgrid gap-x-4 gap-y-4 border-t border-subtle-border pt-5 mt-5">
            <IcpFunnelBarRow label="Warm" value={warm} barWidthPct={0} trackOnly />
            <IcpFunnelBarRow
              label="Contacted"
              value={contacted}
              barWidthPct={contactedBarPct}
              barClassName="bg-orange-500"
            />
            <IcpFunnelBarRow
              label="Replied"
              value={replied}
              barWidthPct={repliedBarPct}
              barClassName="bg-amber-400"
            />
            <IcpFunnelBarRow
              label="Engaged"
              value={engaged}
              barWidthPct={engagedBarPct}
              barClassName="bg-green-600"
            />
          </div>
        </div>
      </div>

      <Button
        asChild
        size="default"
        variant="default"
        className="h-12 w-full rounded-full px-4 text-[14px] font-medium"
      >
        <Link data-testid={ctaTestId} href={selectedAction.ctaHref}>
          Start outreach
        </Link>
      </Button>
    </div>
  );
}

const titleClassName =
  "text-3xl font-semibold tracking-tight text-primary-text sm:text-4xl";

/** Short demo openers aligned to DM task row copy weight. */
const SUGGESTED_DM_SNIPPETS: string[] = [
  "Warm intro on your latest roadmap and one question about distribution partners.",
  "Congrats on the launch thread — quick note on how we help teams like yours scale reach.",
  "Saw your take on infra costs; sharing a tight one-pager if you are open to a DM.",
  "Following your GTM posts — would love a short async read on our ICP overlap.",
  "Quick ask: who owns growth tooling on your side? Happy to keep this to two lines.",
];

export const TOKEN_BUYER_DM_SNIPPETS: string[] = [
  "Open with their last trade thesis — offer a tight read on liquidity and listing cadence.",
  "Reference the token they boosted last month; ask if they want early allocation context.",
  "Short congrats on the vault milestone, then one line on how you support active holders.",
  "They post charts daily — lead with a specific indicator callout, not a generic pitch.",
  "Ask how they think about vesting cliffs this quarter; share your buyer FAQ if they reply.",
];

function suggestedDmFromSnippets(
  snippets: string[],
  row: IcpCoverageTopMatch,
  index: number,
): string {
  return (
    snippets[index % snippets.length] ??
    `High-fit match (${row.matchPct}%) — open with a specific compliment on their recent work.`
  );
}

/** Same grid as project DM rows; pass alternate `suggestedDmSnippets` for token-buyer copy. */
export function IcpCoverageDmTable({
  rows,
  suggestedDmSnippets = SUGGESTED_DM_SNIPPETS,
}: {
  rows: IcpCoverageTopMatch[];
  suggestedDmSnippets?: string[];
}) {
  return (
    <div
      className="overflow-hidden rounded-xl border border-subtle-border bg-primary-card"
      aria-label="Suggested DM outreach rows"
    >
      <div
        className={cn(
          "hidden border-b border-[var(--table-row-border)] bg-secondary-bg/50 px-4 py-2 sm:grid",
          "grid-cols-[18%_34%_14%_14%_20%] text-xs font-medium uppercase tracking-wide text-tertiary-text",
        )}
      >
        <span>Account</span>
        <span>Suggested DM</span>
        <span className="text-center">Match</span>
        <span className="text-center">Audience</span>
        <span className="text-right">Action</span>
      </div>
      <div>
        {rows.map((row, index) => {
          const isLast = index === rows.length - 1;
          return (
            <div
              key={row.handle}
              className={cn(
                "group border-subtle-border sm:grid sm:grid-cols-[18%_34%_14%_14%_20%] sm:items-center sm:gap-0",
                !isLast && "border-b border-[var(--table-row-border)]",
              )}
            >
              <div className="flex items-center gap-2.5 px-4 py-3 sm:py-2.5">
                <Avatar className="h-7 w-7 shrink-0 sm:h-6 sm:w-6">
                  <AvatarFallback className="bg-secondary-card text-[11px] font-semibold text-primary-text">
                    {row.avatarInitial}
                  </AvatarFallback>
                </Avatar>
                <p className="truncate text-sm font-medium leading-none text-primary-text sm:text-[13px]">
                  @{row.handle}
                </p>
              </div>
              <div className="px-4 pb-3 sm:py-2.5 sm:pb-2.5">
                <p className="line-clamp-2 text-sm font-medium italic leading-snug text-secondary-text sm:text-[13px] sm:leading-5">
                  {suggestedDmFromSnippets(suggestedDmSnippets, row, index)}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 px-4 pb-2 sm:contents sm:p-0">
                <div className="sm:px-4 sm:py-2.5">
                  <p className="text-xs text-tertiary-text sm:hidden">Match</p>
                  <p className="text-sm font-medium tabular-nums text-primary-text sm:text-center sm:text-[13px]">
                    {row.matchPct}%
                  </p>
                </div>
                <div className="sm:px-4 sm:py-2.5">
                  <p className="text-xs text-tertiary-text sm:hidden">Audience</p>
                  <p className="text-sm font-medium text-primary-text sm:text-center sm:text-[13px]">
                    {row.followersLabel}
                  </p>
                </div>
              </div>
              <div
                className={cn(
                  "flex justify-end px-4 pb-3 sm:py-2.5 sm:pb-2.5",
                  "opacity-100 sm:opacity-0 sm:transition-opacity sm:duration-150",
                  "sm:group-hover:opacity-100 sm:group-focus-within:opacity-100",
                )}
              >
                <Button
                  asChild
                  size="icon"
                  variant="default"
                  className="h-9 w-9 shrink-0 sm:hidden"
                >
                  <Link href="/studio/dm-actions" aria-label="Open DM workflow">
                    <MessageCircle className="h-4 w-4" aria-hidden />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="sm"
                  variant="default"
                  className="hidden h-9 px-3 text-[12px] font-medium sm:ml-auto sm:inline-flex"
                >
                  <Link href="/studio/dm-actions">DM</Link>
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function IcpCoveragePage({
  handle: _handle,
}: {
  handle?: string | null;
}) {
  const total = ICP_COVERAGE_SNAPSHOT.totalAddressableUsers;
  const contacted = ICP_COVERAGE_SNAPSHOT.contactedAccounts;
  const reachedPct = Math.max(
    0,
    Math.round((contacted / Math.max(total, 1)) * 100),
  );

  const previewRows = ICP_COVERAGE_TOP_MATCHES.slice(0, PREVIEW_COUNT);

  return (
    <div className="page-stack mx-auto max-w-3xl px-4 py-8 sm:py-10">
      <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:justify-between lg:gap-12">
        <div className="min-w-0 flex-1 text-center lg:text-left">
          <h1 className={titleClassName}>
            You have {formatFull(total)} accounts to reach
          </h1>
          <p className="mt-2 text-sm text-secondary-text sm:text-base">They match your target</p>
          <p className="mt-6 text-sm text-secondary-text">
            ~{reachedPct}% of your audience reached
          </p>
        </div>
        <IcpCoverageSummaryCardWithCta className="shrink-0 self-center lg:self-start" />
      </div>

      <ul className="mt-10 space-y-2.5 text-left text-sm" aria-label="Sample accounts">
          {previewRows.map((row) => (
            <li
              key={row.handle}
              className="flex items-center justify-between gap-4 border-b border-subtle-border/70 py-2.5 first:pt-0 last:border-0"
            >
              <span className="font-medium text-primary-text">@{row.handle}</span>
              <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-tertiary-text">
                DM
              </span>
            </li>
          ))}
      </ul>
    </div>
  );
}
