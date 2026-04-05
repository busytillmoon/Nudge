"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ChevronDown, Loader2 } from "@/components/icons";
import { useUser } from "@/lib/auth/context/user-context";
import { cn } from "@/lib/utils";

const DEMO_VERIFY_MS = 1_600;

type DmDemoRow = {
  id: string;
  handle: string;
  initials: string;
  followers: string;
  matchPct: number;
  message: string;
  rewardLabel: string;
  timerLabel: string;
  rowStatus: "pending" | "sending" | "sent";
};

type DmDemoCampaign = {
  id: string;
  title: string;
  projectHandle: string;
  projectInitials: string;
  totalRewardLabel: string;
  rows: DmDemoRow[];
};

const ALL_CAMPAIGNS: DmDemoCampaign[] = [
  {
    id: "ethcc-ambassador",
    title: "ETHCC Ambassador Outreach",
    projectHandle: "dopamyn_fun",
    projectInitials: "DP",
    totalRewardLabel: "1.0 USDC",
    rows: [
      {
        id: "ethcc-1",
        handle: "@vitalik_dev",
        initials: "VD",
        followers: "142K",
        matchPct: 98,
        message: "Hey @vitalik_dev, noticed you're building in Web3 — we're running an ETHCC campaign that could be a great fit. Mind if I share more?",
        rewardLabel: "0.2 USDC",
        timerLabel: "6d 23h remaining",
        rowStatus: "pending",
      },
      {
        id: "ethcc-2",
        handle: "@solana_builder",
        initials: "SB",
        followers: "89K",
        matchPct: 96,
        message: "Hey @solana_builder, love what you're doing in the ecosystem. We have an ETHCC ambassador campaign you'd be perfect for — interested?",
        rewardLabel: "0.2 USDC",
        timerLabel: "5d 12h remaining",
        rowStatus: "sending",
      },
      {
        id: "ethcc-3",
        handle: "@defi_analyst",
        initials: "DA",
        followers: "54K",
        matchPct: 94,
        message: "Hey @defi_analyst, your DeFi coverage is top notch. We're running a campaign around ETHCC and think you'd be an ideal fit.",
        rewardLabel: "0.2 USDC",
        timerLabel: "4d 2h remaining",
        rowStatus: "pending",
      },
      {
        id: "ethcc-4",
        handle: "@growth_ops_maya",
        initials: "MG",
        followers: "32K",
        matchPct: 92,
        message: "Hey @growth_ops_maya, we're building AmbassadorFi for ETHCC and you'd be a great fit. Would love to connect.",
        rewardLabel: "0.2 USDC",
        timerLabel: "2d 8h remaining",
        rowStatus: "sent",
      },
      {
        id: "ethcc-5",
        handle: "@nft_strategist",
        initials: "NS",
        followers: "28K",
        matchPct: 91,
        message: "Hey @nft_strategist, saw your work in the NFT strategy space — we're running an ETHCC ambassador program that seems right up your alley.",
        rewardLabel: "0.2 USDC",
        timerLabel: "18h remaining",
        rowStatus: "pending",
      },
    ],
  },
  {
    id: "base-season",
    title: "Base Season Growth Push",
    projectHandle: "base_protocol",
    projectInitials: "BS",
    totalRewardLabel: "1.5 USDC",
    rows: [
      {
        id: "base-1",
        handle: "@zk_researcher",
        initials: "ZR",
        followers: "19K",
        matchPct: 95,
        message: "Hey @zk_researcher, Base is onboarding the next wave of ZK builders. Your profile is a great match for our ambassador program — want in?",
        rewardLabel: "0.5 USDC",
        timerLabel: "3d 4h remaining",
        rowStatus: "pending",
      },
      {
        id: "base-2",
        handle: "@l2_ops_dao",
        initials: "LO",
        followers: "44K",
        matchPct: 93,
        message: "Hey @l2_ops_dao, we're expanding the Base ecosystem community for season launch. Your DAO fits the profile perfectly.",
        rewardLabel: "0.5 USDC",
        timerLabel: "2d 12h remaining",
        rowStatus: "pending",
      },
      {
        id: "base-3",
        handle: "@onchain_maya",
        initials: "OM",
        followers: "31K",
        matchPct: 90,
        message: "Hey @onchain_maya, Base Season is live and we think you'd be an ideal voice. Can I share the brief?",
        rewardLabel: "0.5 USDC",
        timerLabel: "1d 6h remaining",
        rowStatus: "sent",
      },
    ],
  },
  {
    id: "aave-defi",
    title: "Aave DeFi Summer Reboot",
    projectHandle: "aaveaave",
    projectInitials: "AV",
    totalRewardLabel: "2.0 USDC",
    rows: [
      {
        id: "aave-1",
        handle: "@whale_watch_eth",
        initials: "WW",
        followers: "210K",
        matchPct: 99,
        message: "Hey @whale_watch_eth, Aave's DeFi Summer campaign is back and we'd love you as an ambassador. The numbers on your profile speak for themselves.",
        rewardLabel: "1.0 USDC",
        timerLabel: "5d 18h remaining",
        rowStatus: "pending",
      },
      {
        id: "aave-2",
        handle: "@token_maxi_alex",
        initials: "TA",
        followers: "76K",
        matchPct: 97,
        message: "Hey @token_maxi_alex, we're looking for DeFi voices for the Aave Summer Reboot. Your audience is exactly the segment we want to reach.",
        rewardLabel: "1.0 USDC",
        timerLabel: "4d 3h remaining",
        rowStatus: "sending",
      },
    ],
  },
  {
    id: "uniswap-v4",
    title: "Uniswap v4 Hook Builders",
    projectHandle: "uniswap",
    projectInitials: "UN",
    totalRewardLabel: "3.0 USDC",
    rows: [
      {
        id: "uni-1",
        handle: "@dex_trader_mia",
        initials: "DM",
        followers: "48K",
        matchPct: 96,
        message: "Hey @dex_trader_mia, Uniswap v4 hooks are live and we're recruiting builders for our ambassador cohort. Interested?",
        rewardLabel: "1.5 USDC",
        timerLabel: "7d remaining",
        rowStatus: "pending",
      },
      {
        id: "uni-2",
        handle: "@perps_sam",
        initials: "PS",
        followers: "22K",
        matchPct: 90,
        message: "Hey @perps_sam, we're building out Uniswap's hook builder community ahead of the v4 launch push. Would love to have you involved.",
        rewardLabel: "1.5 USDC",
        timerLabel: "6d 11h remaining",
        rowStatus: "pending",
      },
    ],
  },
];

function DmCampaignIcon({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("h-4 w-4 shrink-0 bg-current text-red", className)}
      style={{
        maskImage: "url(/icons/dopamyn-sidebar-03.svg)",
        WebkitMaskImage: "url(/icons/dopamyn-sidebar-03.svg)",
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

function DemoRowStatus({
  row,
  sent,
  submitting,
  onOpenCompose,
}: {
  row: DmDemoRow;
  sent: boolean;
  submitting: boolean;
  onOpenCompose: () => void;
}) {
  if (row.rowStatus === "sent" || sent) {
    return (
      <span className="inline-flex h-8 items-center gap-2 rounded-full border border-subtle-border bg-secondary-card px-3 text-[13px] font-medium leading-none text-secondary-text">
        <span
          className="h-[13px] w-[13px] shrink-0 bg-tertiary-text"
          style={{
            maskImage: "url(/icons/checkmark.svg)",
            WebkitMaskImage: "url(/icons/checkmark.svg)",
            maskSize: "contain",
            WebkitMaskSize: "contain",
            maskRepeat: "no-repeat",
            WebkitMaskRepeat: "no-repeat",
            maskPosition: "center",
            WebkitMaskPosition: "center",
          }}
        />
        Sent
      </span>
    );
  }
  if (row.rowStatus === "sending" || submitting) {
    return (
      <span className="inline-flex h-8 items-center gap-2 rounded-full border border-subtle-border bg-secondary-card px-3 text-[13px] font-medium leading-none text-secondary-text">
        <svg className="h-3.5 w-3.5 animate-spin text-tertiary-text" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden>
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        Sending
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={onOpenCompose}
      className="inline-flex h-8 items-center gap-2 rounded-full bg-red px-3.5 text-[13px] font-semibold text-white transition-opacity hover:opacity-90"
    >
      <span
        className="h-[15px] w-[15px] shrink-0 bg-white"
        style={{
          maskImage: "url(/icons/plus.bubble.fill.svg)",
          WebkitMaskImage: "url(/icons/plus.bubble.fill.svg)",
          maskSize: "contain",
          WebkitMaskSize: "contain",
          maskRepeat: "no-repeat",
          WebkitMaskRepeat: "no-repeat",
          maskPosition: "center",
          WebkitMaskPosition: "center",
        }}
      />
      Send DM
    </button>
  );
}

function DmCampaignGroup({
  campaign,
  sentIds,
  submittingRowId,
  onOpenCompose,
}: {
  campaign: DmDemoCampaign;
  sentIds: Set<string>;
  submittingRowId: string | null;
  onOpenCompose: (rowId: string, campaignId: string) => void;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const sentCount = campaign.rows.filter((r) => r.rowStatus === "sent" || sentIds.has(r.id)).length;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-subtle-border bg-floating-surface-soft-bg shadow-[0_10px_30px_rgba(25,28,29,0.05),0_2px_8px_rgba(25,28,29,0.04)] dark:shadow-[0_20px_48px_rgba(0,0,0,0.42),0_2px_10px_rgba(0,0,0,0.28),inset_0_1px_0_rgba(255,255,255,0.04)]">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-3 px-4 py-3">
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-expanded={!collapsed}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center">
            <DmCampaignIcon />
          </span>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <p className="truncate text-base font-semibold text-primary-text">{campaign.title}</p>
            <span className="inline-flex h-7 shrink-0 items-center rounded-full border border-table-chip-border bg-table-chip-bg px-2.5 text-sm font-medium leading-4 text-secondary-text shadow-[var(--table-chip-shadow)]">
              {campaign.rows.length} tasks
            </span>
            <span className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full bg-red/[0.08] px-2.5 text-sm font-medium leading-4 text-red">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-red" />
              </span>
              Live · {sentCount}/{campaign.rows.length} sent
            </span>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? "Expand" : "Collapse"}
          className="shrink-0 text-tertiary-text"
        >
          <ChevronDown className={cn("h-4 w-4 transition-transform duration-200", !collapsed && "rotate-180")} />
        </button>
      </div>

      {/* Rows */}
      {!collapsed && (
        <div className="px-4 pb-4">
          <div className="space-y-4">
            {campaign.rows.map((row) => (
              <div
                key={row.id}
                className="overflow-hidden rounded-xl border border-subtle-border bg-primary-card shadow-[0_2px_8px_rgba(0,0,0,0.07),0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.35),0_1px_0_rgba(255,255,255,0.03)_inset]"
              >
                <div className="grid grid-cols-[19%_31%_15%_17%_18%] items-start">
                  <div className="min-w-0 px-4 py-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar className="h-6 w-6 shrink-0">
                        <AvatarFallback className="bg-secondary-card text-[13px] font-semibold text-primary-text">
                          {row.initials}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium leading-none text-primary-text">{row.handle}</p>
                        <p className="mt-0.5 truncate text-[13px] text-tertiary-text">{row.followers} · {row.matchPct}%</p>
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
                      <DemoRowStatus
                        row={row}
                        sent={sentIds.has(row.id)}
                        submitting={submittingRowId === row.id}
                        onOpenCompose={() => onOpenCompose(row.id, campaign.id)}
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

export function DmTasksDemo({ singleProject = false }: { singleProject?: boolean }) {
  const { user } = useUser();
  const [composeKey, setComposeKey] = useState<{ rowId: string; campaignId: string } | null>(null);
  const [draftMessage, setDraftMessage] = useState("");
  const [sentIds, setSentIds] = useState<Set<string>>(() => new Set());
  const [submittingRowId, setSubmittingRowId] = useState<string | null>(null);
  const verifyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const campaigns = singleProject ? ALL_CAMPAIGNS.slice(0, 1) : ALL_CAMPAIGNS;

  const activeRow = composeKey
    ? campaigns.find((c) => c.id === composeKey.campaignId)?.rows.find((r) => r.id === composeKey.rowId) ?? null
    : null;

  useEffect(() => {
    if (composeKey && activeRow) setDraftMessage(activeRow.message);
  }, [composeKey, activeRow]);

  useEffect(() => () => { if (verifyTimerRef.current) clearTimeout(verifyTimerRef.current); }, []);

  const handleOpenChange = useCallback((open: boolean) => {
    if (!open && submittingRowId) return;
    if (!open) setComposeKey(null);
  }, [submittingRowId]);

  const handleSendDm = useCallback(() => {
    if (!activeRow || !draftMessage.trim() || submittingRowId) return;
    setSubmittingRowId(activeRow.id);
    if (verifyTimerRef.current) clearTimeout(verifyTimerRef.current);
    verifyTimerRef.current = setTimeout(() => {
      verifyTimerRef.current = null;
      setSentIds((prev) => new Set(prev).add(activeRow.id));
      setSubmittingRowId(null);
      setComposeKey(null);
      setDraftMessage("");
    }, DEMO_VERIFY_MS);
  }, [activeRow, draftMessage, submittingRowId]);

  const totalTasks = campaigns.reduce((sum, c) => sum + c.rows.length, 0);
  const totalReward = singleProject ? "1.0 USDC" : "7.5 USDC";
  const userInitials = user?.x_handle ? user.x_handle.replace(/^@/, "").slice(0, 2).toUpperCase() : "YO";

  return (
    <div data-testid="dm-actions-tasks-demo" className="space-y-4">
      {/* Summary */}
      <div className="inline-flex min-h-8 items-center gap-3 text-[13px] font-normal text-secondary-text">
        <span><span className="font-semibold text-secondary-text">{totalTasks}</span> tasks available</span>
        <span className="text-tertiary-text">&bull;</span>
        <span><span className="font-semibold text-secondary-text">{totalReward}</span> waiting to be claimed</span>
      </div>

      {/* Campaign groups */}
      <div className="space-y-4">
        {campaigns.map((campaign) => (
          <DmCampaignGroup
            key={campaign.id}
            campaign={campaign}
            sentIds={sentIds}
            submittingRowId={submittingRowId}
            onOpenCompose={(rowId, campaignId) => setComposeKey({ rowId, campaignId })}
          />
        ))}
      </div>

      {/* DM Compose Dialog */}
      <Dialog open={composeKey !== null} onOpenChange={handleOpenChange}>
        <DialogContent
          bgBlur
          className={cn(
            "max-h-[min(90vh,760px)] max-w-lg gap-6 overflow-y-auto px-7 py-5 sm:max-w-[540px]",
            "rounded-[28px] border border-subtle-border bg-primary-card",
            "shadow-[0_24px_56px_rgba(25,28,29,0.12),0_8px_24px_rgba(25,28,29,0.06)]",
            "dark:shadow-[0_28px_64px_rgba(0,0,0,0.45)] sm:rounded-[28px]"
          )}
          aria-describedby={undefined}
          onPointerDownOutside={(e) => { if (submittingRowId) e.preventDefault(); }}
          onEscapeKeyDown={(e) => { if (submittingRowId) e.preventDefault(); }}
        >
          {activeRow && (
            <>
              <DialogHeader className="space-y-3">
                <DialogTitle className="text-xl font-semibold tracking-tight text-primary-text">
                  DM {activeRow.handle} · earn {activeRow.rewardLabel}
                </DialogTitle>
                <div className="flex items-center gap-2 text-sm text-secondary-text">
                  <Avatar className="h-6 w-6 shrink-0">
                    <AvatarFallback className="bg-secondary-card text-[11px] font-semibold text-primary-text">{activeRow.initials}</AvatarFallback>
                  </Avatar>
                  <span>{activeRow.followers} followers · {activeRow.matchPct}% ICP match</span>
                </div>
              </DialogHeader>

              <div className={cn(
                "overflow-hidden rounded-2xl border border-subtle-border bg-secondary-card",
                "shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.25)]"
              )}>
                <div className="flex items-start gap-3 px-4 pb-1 pt-3">
                  <Avatar className="h-10 w-10 shrink-0">
                    <AvatarFallback className="bg-secondary-bg text-sm font-semibold text-primary-text">{userInitials}</AvatarFallback>
                  </Avatar>
                  <textarea
                    aria-label="Your DM message"
                    value={draftMessage}
                    onChange={(e) => setDraftMessage(e.target.value)}
                    placeholder="Write your DM..."
                    disabled={Boolean(submittingRowId)}
                    rows={4}
                    className={cn(
                      "min-h-[96px] w-full resize-none bg-transparent text-[15px] leading-relaxed text-primary-text",
                      "placeholder:text-secondary-text focus-visible:outline-none",
                      "disabled:cursor-not-allowed disabled:opacity-50"
                    )}
                  />
                </div>
                <div className="flex items-center justify-end gap-3 border-t border-subtle-border px-2 py-2 sm:px-3">
                  <button
                    type="button"
                    disabled={!draftMessage.trim() || Boolean(submittingRowId)}
                    onClick={handleSendDm}
                    className={cn(
                      "inline-flex h-9 shrink-0 items-center justify-center rounded-full px-4 text-[15px] font-bold transition-colors focus-visible:outline-none",
                      draftMessage.trim() && !submittingRowId
                        ? "bg-red text-inverse-text hover:bg-dark-red"
                        : "cursor-not-allowed bg-tertiary-text/20 text-secondary-text"
                    )}
                  >
                    {submittingRowId === activeRow.id ? (
                      <><Loader2 className="mr-2 h-4 w-4 shrink-0 animate-spin text-inverse-text" aria-hidden />Sending…</>
                    ) : "Send DM"}
                  </button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
