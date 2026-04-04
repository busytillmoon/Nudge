"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ChevronDown, Eye, Heart, Loader2, MessageCircle, Repeat2 } from "@/components/icons";
import { useUser } from "@/lib/auth/context/user-context";
import { cn } from "@/lib/utils";

const DEMO_VERIFY_MS = 1_600;

function replyComposerInitials(xHandle: string | undefined | null): string {
  if (!xHandle?.trim()) return "YO";
  const cleaned = xHandle.replace(/^@/, "").trim();
  if (!cleaned) return "YO";
  return cleaned.slice(0, 2).toUpperCase();
}

type DemoRow = {
  id: string;
  handle: string;
  displayName: string;
  initials: string;
  message: string;
  rewardLabel: string;
  timerLabel: string;
  rowStatus: "sent" | "sending" | "cta";
  /** Original post you are replying to (CTA rows only). */
  tweetBody?: string;
  metrics?: { replies: string; reposts: string; likes: string; views: string };
};

type DemoCampaign = {
  id: string;
  title: string;
  projectHandle: string;
  rows: DemoRow[];
};

/** Reply-only sample rows — no DM tasks; use `/studio/dm-actions` for DM workflows. */
const DEMO_ROWS: DemoRow[] = [
  {
    id: "1",
    handle: "@jessepollak",
    displayName: "Jesse Pollak",
    initials: "JP",
    message:
      "Public reply idea: congrats on Base Season — adding one sentence on why builders should opt in early.",
    rewardLabel: "1.25 USDC",
    timerLabel: "6d 23h remaining",
    rowStatus: "sent",
  },
  {
    id: "2",
    handle: "@naval",
    displayName: "Naval",
    initials: "NV",
    message: "Great thread on AI infra — suggested reply shares a link that matches your take.",
    rewardLabel: "2.00 USDC",
    timerLabel: "5d 12h remaining",
    rowStatus: "sending",
  },
  {
    id: "3",
    handle: "@balajis",
    displayName: "Balaji Srinivasan",
    initials: "BS",
    message: "Suggested quote-tweet angle on network upgrades + offer to DM the one-pager if they reply.",
    rewardLabel: "1.50 USDC",
    timerLabel: "4d 2h remaining",
    rowStatus: "sent",
  },
  {
    id: "4",
    handle: "@pmarca",
    displayName: "Marc Andreessen",
    initials: "MA",
    message: "Reply hook on distribution: short agreement + one concrete takeaway from our campaign brief.",
    rewardLabel: "3.00 USDC",
    timerLabel: "2d 8h remaining",
    rowStatus: "cta",
    tweetBody:
      "Distribution is the hardest unsolved problem in tech. Everyone builds; almost nobody ships distribution that compounds. Thread on what actually worked for us ↓",
    metrics: { replies: "189", reposts: "412", likes: "3.4K", views: "128K" },
  },
  {
    id: "5",
    handle: "@garrytan",
    displayName: "Garry Tan",
    initials: "GT",
    message: "Founder-led GTM thread — reply with a one-liner they can riff on for a launch announcement.",
    rewardLabel: "1.00 USDC",
    timerLabel: "18h remaining",
    rowStatus: "cta",
    tweetBody:
      "If you are pre-PMF, the CEO should still be in sales calls. Not because no one else can do it — because you learn 10x faster when you hear “no” yourself.",
    metrics: { replies: "94", reposts: "198", likes: "2.1K", views: "89K" },
  },
];

const ALL_REPLY_CAMPAIGNS: DemoCampaign[] = [
  {
    id: "base-season",
    title: "Announce Base Season Launch",
    projectHandle: "dopamyn_fun",
    rows: DEMO_ROWS,
  },
  {
    id: "aave-summer",
    title: "Aave DeFi Summer Reboot",
    projectHandle: "aaveaave",
    rows: [
      {
        id: "aave-r1",
        handle: "@whale_watch_eth",
        displayName: "Whale Watcher",
        initials: "WW",
        message: "Reply to their DeFi thread with a stat on Aave's TVL growth — adds credibility to our narrative.",
        rewardLabel: "2.50 USDC",
        timerLabel: "5d 4h remaining",
        rowStatus: "cta",
        tweetBody: "DeFi is back. TVL across the top 5 protocols just hit a 2-year high. The question isn't if — it's which protocols survive the next cycle.",
        metrics: { replies: "241", reposts: "580", likes: "4.1K", views: "210K" },
      },
      {
        id: "aave-r2",
        handle: "@token_maxi_alex",
        displayName: "Token Maxi Alex",
        initials: "TA",
        message: "Quote-tweet with a one-liner on yield opportunities — ties directly into the Aave Summer campaign angle.",
        rewardLabel: "2.00 USDC",
        timerLabel: "3d 18h remaining",
        rowStatus: "sent",
      },
      {
        id: "aave-r3",
        handle: "@dex_trader_mia",
        displayName: "Mia DEX",
        initials: "DM",
        message: "Reply with how Aave v3 integrations changed your DEX routing — personal angle converts well here.",
        rewardLabel: "1.50 USDC",
        timerLabel: "2d 6h remaining",
        rowStatus: "cta",
        tweetBody: "Gas fees on mainnet are actually reasonable again. Haven't said that since 2021. Something has shifted.",
        metrics: { replies: "132", reposts: "304", likes: "2.8K", views: "94K" },
      },
    ],
  },
  {
    id: "uniswap-hooks",
    title: "Uniswap v4 Hook Builders",
    projectHandle: "uniswap",
    rows: [
      {
        id: "uni-r1",
        handle: "@zk_researcher",
        displayName: "ZK Researcher",
        initials: "ZR",
        message: "Reply to their hooks thread with your take on composability — Uniswap v4 angle fits perfectly.",
        rewardLabel: "3.00 USDC",
        timerLabel: "7d remaining",
        rowStatus: "sending",
      },
      {
        id: "uni-r2",
        handle: "@l2_rotator",
        displayName: "L2 Rotator",
        initials: "LR",
        message: "Add a concrete example of a hook use case in the reply — keeps it specific and rewarded.",
        rewardLabel: "1.75 USDC",
        timerLabel: "4d 12h remaining",
        rowStatus: "cta",
        tweetBody: "The composability argument for L2s just got a lot stronger. Once hooks launch on Uniswap v4, the whole liquidity game changes.",
        metrics: { replies: "88", reposts: "201", likes: "1.6K", views: "67K" },
      },
    ],
  },
  {
    id: "ethcc-main",
    title: "ETHCC Community Buzz",
    projectHandle: "ethcc_official",
    rows: [
      {
        id: "ethcc-r1",
        handle: "@balajis",
        displayName: "Balaji Srinivasan",
        initials: "BS",
        message: "Quote-tweet their ETHCC prediction thread — add a stat on attendee growth and link the campaign.",
        rewardLabel: "4.00 USDC",
        timerLabel: "6d 2h remaining",
        rowStatus: "cta",
        tweetBody: "ETHCC is the one conference where the ratio of builders to speculators actually flips. That's rare. That's why it matters.",
        metrics: { replies: "312", reposts: "720", likes: "5.9K", views: "340K" },
      },
      {
        id: "ethcc-r2",
        handle: "@pmarca",
        displayName: "Marc Andreessen",
        initials: "MA",
        message: "Short reply affirming the network effects point — tie in why ETHCC specifically accelerates coordination.",
        rewardLabel: "3.00 USDC",
        timerLabel: "2d 8h remaining",
        rowStatus: "sent",
      },
    ],
  },
];

function ReplyCampaignIcon({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("h-4 w-4 shrink-0 bg-current text-red", className)}
      style={{
        maskImage: "url(/icons/dopamyn-sidebar-04.svg)",
        WebkitMaskImage: "url(/icons/dopamyn-sidebar-04.svg)",
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
        maskPosition: "center",
        WebkitMaskPosition: "center",
        maskSize: "16px 16px",
        WebkitMaskSize: "16px 16px",
      }}
    />
  );
}

function DemoRowAction({
  row,
  verified,
  submitting,
  onOpenCompose,
}: {
  row: DemoRow;
  verified: boolean;
  submitting: boolean;
  onOpenCompose: () => void;
}) {
  if (row.rowStatus === "sent") {
    return (
      <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-subtle-border bg-secondary-card px-3 text-sm font-medium leading-none text-secondary-text">
        <span className="h-1.5 w-1.5 rounded-full bg-tertiary-text" />
        Sent
      </span>
    );
  }
  if (row.rowStatus === "sending") {
    return (
      <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-red/25 bg-red-bg px-3 text-sm font-medium leading-none text-red">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red" />
        Posting reply
      </span>
    );
  }
  if (verified) {
    return (
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled
        className="h-9 px-3 text-[12px] font-medium"
        aria-label={`Reply verified for ${row.handle}`}
      >
        Verified
      </Button>
    );
  }
  if (submitting) {
    return (
      <Button
        type="button"
        size="sm"
        variant="default"
        disabled
        className="h-9 min-w-[7.5rem] px-3 text-[12px] font-medium"
        aria-busy="true"
      >
        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden />
        Posting…
      </Button>
    );
  }
  return (
    <Button
      type="button"
      size="sm"
      variant="default"
      onClick={onOpenCompose}
      className="h-9 px-3 text-[12px] font-medium"
      aria-label={`Reply now to ${row.handle}`}
    >
      Reply now
    </Button>
  );
}

function ReplyGuyTasksDemoGroup({
  campaign,
  verifiedIds,
  submittingRowId,
  onOpenCompose,
}: {
  campaign: DemoCampaign;
  verifiedIds: Set<string>;
  submittingRowId: string | null;
  onOpenCompose: (rowId: string) => void;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const sentCount = campaign.rows.filter((r) => r.rowStatus === "sent" || r.rowStatus === "sending" || verifiedIds.has(r.id)).length;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-subtle-border bg-floating-surface-soft-bg shadow-[0_10px_30px_rgba(25,28,29,0.05),0_2px_8px_rgba(25,28,29,0.04)] dark:shadow-[0_20px_48px_rgba(0,0,0,0.42),0_2px_10px_rgba(0,0,0,0.28),inset_0_1px_0_rgba(255,255,255,0.04)]">
      <div className="flex flex-wrap items-center gap-3 px-4 py-3">
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-expanded={!collapsed}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center">
            <ReplyCampaignIcon />
          </span>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <p className="truncate text-base font-semibold text-primary-text">{campaign.title}</p>
            <span className="inline-flex h-7 shrink-0 items-center rounded-full border border-table-chip-border bg-table-chip-bg px-2.5 text-sm font-medium leading-4 text-secondary-text shadow-[var(--table-chip-shadow)]">
              {campaign.rows.length} tasks
            </span>
            <span className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-red/20 bg-red-bg px-2.5 text-sm font-medium leading-4 text-red">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-red" />
              </span>
              Live now {sentCount}/{campaign.rows.length} sent
            </span>
            <span className="text-xs text-tertiary-text">@{campaign.projectHandle}</span>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? "Expand demo campaign" : "Collapse demo campaign"}
          className="shrink-0 text-tertiary-text"
        >
          <ChevronDown className={cn("h-4 w-4 transition-transform duration-200", !collapsed && "rotate-180")} />
        </button>
      </div>

      {!collapsed && (
        <div className="px-4 pb-4">
          <div className="space-y-4">
            {campaign.rows.map((row) => (
              <div
                key={row.id}
                data-testid="reply-demo-task-row"
                className="overflow-hidden rounded-xl border border-subtle-border bg-primary-card shadow-[0_2px_8px_rgba(0,0,0,0.07),0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.35),0_1px_0_rgba(255,255,255,0.03)_inset]"
              >
                <div className="grid grid-cols-[19%_31%_15%_17%_18%] items-center">
                  <div className="min-w-0 px-4 py-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar className="h-6 w-6 shrink-0">
                        <AvatarFallback className="bg-secondary-card text-[11px] font-semibold text-primary-text">
                          {row.initials}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium leading-none text-primary-text">{row.handle}</p>
                      </div>
                    </div>
                  </div>
                  <div className="min-w-0 px-4 py-2.5">
                    <p className="line-clamp-2 whitespace-pre-wrap break-words text-[13px] font-medium italic leading-5 text-secondary-text">
                      {row.message}
                    </p>
                  </div>
                  <div className="px-4 py-2.5">
                    <div className="inline-flex items-center gap-2 whitespace-nowrap">
                      <img src="/usd_base.svg" alt="USDC" className="h-5 w-5 shrink-0 object-contain" />
                      <p className="text-[13px] font-medium leading-none text-primary-text">{row.rewardLabel}</p>
                    </div>
                  </div>
                  <div className="px-4 py-2.5">
                    <span className="text-[13px] font-medium leading-none text-secondary-text">{row.timerLabel}</span>
                  </div>
                  <div className="px-4 py-2.5 text-right">
                    <div className="ml-auto flex justify-end">
                      <DemoRowAction
                        row={row}
                        verified={verifiedIds.has(row.id)}
                        submitting={submittingRowId === row.id}
                        onOpenCompose={() => onOpenCompose(row.id)}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Placeholder UI for Reply Actions while the reply feed is empty.
 * Supports multiple campaign groups; pass singleProject=true to show only the first campaign.
 */
export function ReplyGuyTasksDemo({ singleProject = false }: { singleProject?: boolean }) {
  const { user } = useUser();
  const [composeRowId, setComposeRowId] = useState<string | null>(null);
  const [draftReply, setDraftReply] = useState("");
  const [verifiedIds, setVerifiedIds] = useState<Set<string>>(() => new Set());
  const [submittingRowId, setSubmittingRowId] = useState<string | null>(null);
  const verifyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const campaigns = singleProject ? ALL_REPLY_CAMPAIGNS.slice(0, 1) : ALL_REPLY_CAMPAIGNS;
  const allRows = campaigns.flatMap((c) => c.rows);
  const activeRow = composeRowId ? allRows.find((r) => r.id === composeRowId) : null;

  useEffect(() => {
    if (composeRowId) {
      setDraftReply("");
    }
  }, [composeRowId]);

  useEffect(() => {
    return () => {
      if (verifyTimerRef.current) clearTimeout(verifyTimerRef.current);
    };
  }, []);

  const handleOpenChange = useCallback((open: boolean) => {
    if (!open && submittingRowId) return;
    if (!open) setComposeRowId(null);
  }, [submittingRowId]);

  const handlePostReply = useCallback(() => {
    const row = activeRow;
    if (!row || !draftReply.trim() || submittingRowId) return;

    setSubmittingRowId(row.id);

    if (verifyTimerRef.current) clearTimeout(verifyTimerRef.current);
    verifyTimerRef.current = setTimeout(() => {
      verifyTimerRef.current = null;
      setVerifiedIds((prev) => new Set(prev).add(row.id));
      setSubmittingRowId(null);
      setComposeRowId(null);
      setDraftReply("");
    }, DEMO_VERIFY_MS);
  }, [activeRow, draftReply, submittingRowId]);

  return (
    <div
      data-testid="reply-actions-tasks-demo"
      className="space-y-4"
      aria-label="Reply Actions sample tasks (demo data)"
    >
      {campaigns.map((campaign) => (
        <ReplyGuyTasksDemoGroup
          key={campaign.id}
          campaign={campaign}
          verifiedIds={verifiedIds}
          submittingRowId={submittingRowId}
          onOpenCompose={(rowId) => setComposeRowId(rowId)}
        />
      ))}

      <Dialog open={composeRowId !== null} onOpenChange={handleOpenChange}>
        <DialogContent
          bgBlur
          className={cn(
            "max-h-[min(90vh,760px)] max-w-lg gap-6 overflow-y-auto px-7 py-5 sm:max-w-[540px]",
            "rounded-[28px] border border-subtle-border bg-primary-card",
            "shadow-[0_24px_56px_rgba(25,28,29,0.12),0_8px_24px_rgba(25,28,29,0.06)]",
            "dark:shadow-[0_28px_64px_rgba(0,0,0,0.45)]",
            "sm:rounded-[28px]"
          )}
          data-testid="reply-demo-compose-dialog"
          aria-describedby={undefined}
          onPointerDownOutside={(e) => {
            if (submittingRowId) e.preventDefault();
          }}
          onEscapeKeyDown={(e) => {
            if (submittingRowId) e.preventDefault();
          }}
        >
          {activeRow && activeRow.tweetBody ? (
            <>
              <DialogHeader className="space-y-3">
                <DialogTitle className="text-xl font-semibold tracking-tight text-primary-text">
                  Reply to post and win {activeRow.rewardLabel}
                </DialogTitle>
                <section aria-label="Reply rules" className="space-y-1.5 text-left">
                  <p className="text-xs font-semibold uppercase tracking-wide text-tertiary-text">
                    Reply rules
                  </p>
                  <p className="text-sm italic leading-relaxed text-secondary-text">{activeRow.message}</p>
                </section>
              </DialogHeader>

              <div className="space-y-5">
                <section className="h-fit" aria-label="X post summary">
                  <div className="flex items-center gap-2">
                    <Avatar className="h-fit w-fit shrink-0">
                      <AvatarFallback className="h-7 w-7 bg-gradient-to-br from-neutral-100 to-neutral-200 text-xs font-semibold text-neutral-700 dark:from-neutral-700 dark:to-neutral-800 dark:text-neutral-200">
                        {activeRow.initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-primary-text">{activeRow.displayName}</p>
                    </div>
                  </div>
                  <p className="mt-4 text-[15px] leading-relaxed text-primary-text">{activeRow.tweetBody}</p>
                  {activeRow.metrics ? (
                    <div
                      className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-subtle-border pt-3 text-[13px] text-secondary-text"
                      role="group"
                      aria-label="Post engagement"
                      data-testid="reply-demo-post-engagement"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <MessageCircle className="h-4 w-4 shrink-0" aria-hidden />
                        <span className="font-medium tabular-nums">{activeRow.metrics.replies}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Repeat2 className="h-4 w-4 shrink-0" aria-hidden />
                        <span className="font-medium tabular-nums">{activeRow.metrics.reposts}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Heart className="h-4 w-4 shrink-0" aria-hidden />
                        <span className="font-medium tabular-nums">{activeRow.metrics.likes}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Eye className="h-4 w-4 shrink-0" aria-hidden />
                        <span className="font-medium tabular-nums">{activeRow.metrics.views}</span>
                      </span>
                    </div>
                  ) : null}
                </section>

                <div
                  className={cn(
                    "overflow-hidden rounded-2xl border border-subtle-border bg-secondary-card text-primary-text",
                    "shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.25)]"
                  )}
                  data-testid="reply-demo-x-composer"
                >
                  <div className="flex items-start gap-3 px-4 pb-1 pt-3">
                    <Avatar className="h-10 w-10 shrink-0">
                      {user?.profile_image_url ? (
                        <AvatarImage src={user.profile_image_url} alt="" />
                      ) : null}
                      <AvatarFallback className="bg-secondary-bg text-sm font-semibold text-primary-text">
                        {replyComposerInitials(user?.x_handle)}
                      </AvatarFallback>
                    </Avatar>
                    <textarea
                      id="reply-demo-draft"
                      aria-label="Your reply"
                      value={draftReply}
                      onChange={(e) => setDraftReply(e.target.value)}
                      placeholder="Post your reply"
                      disabled={Boolean(submittingRowId)}
                      rows={3}
                      className={cn(
                        "min-h-[72px] w-full resize-none bg-transparent text-[15px] leading-relaxed text-primary-text",
                        "placeholder:text-secondary-text",
                        "focus-visible:outline-none",
                        "disabled:cursor-not-allowed disabled:opacity-50"
                      )}
                    />
                  </div>
                  <div className="flex items-center justify-end gap-3 border-t border-subtle-border px-2 py-2 sm:px-3">
                    <button
                      type="button"
                      disabled={!draftReply.trim() || Boolean(submittingRowId)}
                      onClick={handlePostReply}
                      data-testid="reply-demo-post-button"
                      aria-busy={submittingRowId === activeRow.id}
                      className={cn(
                        "inline-flex h-9 shrink-0 items-center justify-center rounded-full px-4 text-[15px] font-bold transition-colors",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red/30 focus-visible:ring-offset-2 focus-visible:ring-offset-primary-card",
                        draftReply.trim() && !submittingRowId
                          ? "bg-red text-inverse-text shadow-[var(--surface-shadow-sm)] hover:bg-dark-red"
                          : "cursor-not-allowed bg-tertiary-text/20 text-secondary-text"
                      )}
                    >
                      {submittingRowId === activeRow.id ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 shrink-0 animate-spin text-inverse-text" aria-hidden />
                          Posting…
                        </>
                      ) : (
                        "Reply"
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
