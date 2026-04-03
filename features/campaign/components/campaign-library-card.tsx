"use client";

import type { MouseEvent, ReactNode } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Trash2,
} from "@/components/icons";
import { chainIcon } from "@/lib/helper";

type RewardSystem = "Raffle" | "Targeted" | "First Come";

interface CardAction {
  label: string;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
  icon?: ReactNode;
}

interface CampaignLibraryCardProps {
  title: string;
  description?: string;
  rewardPool: number;
  winners: number;
  rewardSystem: RewardSystem;
  topBadgeLabel: string;
  taskCount: number;
  taskSummary: string;
  chain?: string;
  requirements?: string[];
  footerLabel?: string;
  onClick: () => void;
  action?: CardAction;
  compactTitleSpacing?: boolean;
  stackedDetails?: boolean;
}

const numberFormatter = new Intl.NumberFormat("en-US");

const formatCount = (value: number) => numberFormatter.format(value || 0);

const getRewardSystemMeta = (rewardSystem: RewardSystem) => {
  if (rewardSystem === "Raffle") {
    return { icon: "/raffleIcon.png", label: "Raffle" };
  }

  if (rewardSystem === "Targeted") {
    return { icon: "/targetedIcon.png", label: "Targeted" };
  }

  return { icon: "/fcfsIcon.png", label: "FCFS" };
};

export function CampaignLibraryCard({
  title,
  description,
  rewardPool,
  winners,
  rewardSystem,
  topBadgeLabel,
  taskCount,
  taskSummary,
  chain,
  requirements = [],
  footerLabel,
  onClick,
  action,
  compactTitleSpacing = false,
  stackedDetails = false,
}: CampaignLibraryCardProps) {
  const rewardSystemMeta = getRewardSystemMeta(rewardSystem);
  const rewardPoolLabel = `${rewardPool % 1 === 0 ? rewardPool.toFixed(0) : rewardPool.toFixed(1)} USDC`;

  return (
    <div
      onClick={onClick}
      className="group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-[20px] border border-card-border/60 bg-[rgba(255,255,255,0.74)] backdrop-blur-[2px] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:border-red/40 hover:shadow-[0_14px_28px_rgba(0,0,0,0.14)] dark:border-[rgba(146,164,187,0.14)] dark:bg-[rgba(20,22,26,0.92)] dark:hover:shadow-[0_16px_34px_rgba(0,0,0,0.42)]"
    >
      <div className="relative mx-[2px] mt-[2px] h-[184px] overflow-hidden rounded-[18px] border border-black/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.58),0_10px_20px_rgba(15,23,42,0.08)] dark:border-white/[0.06] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.04),0_12px_24px_rgba(0,0,0,0.34)]">
        <div className="absolute inset-0 bg-[linear-gradient(180deg,#ffffff_0%,#f7f9fc_100%)] dark:bg-[linear-gradient(180deg,#1a1f27_0%,#141920_100%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_18%,rgba(255,221,221,0.6),transparent_38%),radial-gradient(circle_at_72%_74%,rgba(235,240,247,0.82),transparent_42%),linear-gradient(135deg,rgba(255,255,255,0.22),rgba(255,255,255,0))] dark:bg-[radial-gradient(circle_at_18%_18%,rgba(109,38,52,0.28),transparent_38%),radial-gradient(circle_at_72%_74%,rgba(42,50,64,0.38),transparent_42%),linear-gradient(135deg,rgba(255,255,255,0.03),rgba(255,255,255,0))]" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="absolute h-[256px] w-[256px] rounded-full border border-black/[0.04] bg-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.38)] dark:border-white/[0.04] dark:bg-white/[0.015]" />
          <div className="absolute h-[208px] w-[208px] rounded-full border border-black/[0.06] bg-white/[0.12] shadow-[inset_0_1px_0_rgba(255,255,255,0.36),0_6px_14px_rgba(15,23,42,0.06)] dark:border-white/[0.05] dark:bg-white/[0.02] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_8px_16px_rgba(0,0,0,0.26)]" />
          <div className="absolute h-[160px] w-[160px] rounded-full border border-black/[0.07] bg-white/[0.16] shadow-[inset_0_1px_0_rgba(255,255,255,0.34)] dark:border-white/[0.055] dark:bg-white/[0.026]" />
          <div className="absolute h-[112px] w-[112px] rounded-full border border-black/[0.10] bg-white/[0.34] shadow-[inset_0_1px_10px_rgba(255,255,255,0.3),0_8px_18px_rgba(15,23,42,0.12)] dark:border-white/[0.07] dark:bg-white/[0.04] dark:shadow-[inset_0_1px_10px_rgba(255,255,255,0.08),0_10px_20px_rgba(0,0,0,0.32)]" />
          <div className="relative z-10 flex h-[66px] w-[66px] items-center justify-center rounded-full border border-white/65 bg-white/78 shadow-[0_10px_24px_rgba(10,10,16,0.16)] dark:border-white/[0.12] dark:bg-white/[0.06] dark:shadow-[0_10px_24px_rgba(0,0,0,0.5)]">
            <img
              src="/favicon-dope.svg"
              alt=""
              className="h-8 w-8 object-contain opacity-90"
            />
          </div>
          {chain ? (
            <div className="absolute bottom-8 left-1/2 z-10 flex -translate-x-1/2 translate-y-9 items-center gap-1 rounded-full border border-black/10 bg-white/92 px-2.5 py-1 text-[12px] font-medium text-[#0c121c] shadow-[0_8px_18px_rgba(0,0,0,0.12)] dark:border-white/[0.06] dark:bg-[#171c23] dark:text-[#e8e9ec]">
              <img
                src={chainIcon(chain)}
                alt={chain}
                className="h-4 w-4 rounded-full object-contain"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
              <span className="capitalize">{chain}</span>
            </div>
          ) : null}
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/0 via-white/8 to-white/36 dark:from-transparent dark:via-black/8 dark:to-black/30" />
        <div className="absolute left-3 right-3 top-3 flex items-start justify-between gap-1.5">
          <div className="inline-flex min-h-[30px] shrink-0 items-center gap-1.5 rounded-full border border-neutral-border bg-[color-mix(in_srgb,var(--primary-card)_88%,var(--tertiary-bg)_12%)] px-2.5 py-1 text-[12px] font-bold leading-none text-[#0c121c] shadow-[0_8px_20px_rgba(0,0,0,0.14)] backdrop-blur-xl dark:bg-[#171c23]/90 dark:text-[#e8e9ec]">
            <img
              src="/usdc.svg"
              alt="USDC"
              className="h-[18px] w-[18px] object-contain"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
            {rewardPoolLabel}
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex min-h-[30px] shrink-0 items-center gap-1.5 rounded-full border border-neutral-border bg-[color-mix(in_srgb,var(--primary-card)_88%,var(--tertiary-bg)_12%)] px-2.5 py-1 text-[12px] font-bold leading-none tracking-[0.03em] text-red shadow-[0_8px_20px_rgba(0,0,0,0.14)] backdrop-blur-xl dark:bg-[#171c23]/90">
              <Clock className="h-3.5 w-3.5" />
              {topBadgeLabel}
            </div>
            {action ? (
              <button
                type="button"
                onClick={action.onClick}
                aria-label={action.label}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white/92 text-red shadow-[0_8px_20px_rgba(0,0,0,0.14)] transition-colors hover:bg-red/8 dark:border-white/[0.06] dark:bg-[#171c23]/90"
              >
                {action.icon ?? <Trash2 className="h-4 w-4" />}
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col px-5 pb-4 pt-4">
        <div className="mb-3 flex flex-wrap gap-2">
          <span className="inline-flex items-center rounded-[12px] border border-black/10 bg-white/88 px-3 py-1 text-[13px] font-medium leading-none text-[#0c121c] dark:border-white/[0.06] dark:bg-[#171c23] dark:text-[#e8e9ec]">
            {formatCount(taskCount)} task{taskCount === 1 ? "" : "s"}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-[12px] border border-black/10 bg-white/88 px-3 py-1 text-[13px] font-medium leading-none text-[#0c121c] dark:border-white/[0.06] dark:bg-[#171c23] dark:text-[#e8e9ec]">
            <img
              src={rewardSystemMeta.icon}
              alt={rewardSystemMeta.label}
              className="h-4 w-4 object-contain"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
            {rewardSystemMeta.label}
          </span>
        </div>

        <h3
          className={`line-clamp-2 font-sans text-[17px] font-medium leading-[1.5] text-[#121822] dark:text-[#e8e9ec] ${
            compactTitleSpacing ? "" : "h-[3em]"
          }`}
        >
          {title}
        </h3>

        {description ? (
          <p className="mt-2 line-clamp-2 min-h-[2.75rem] text-[14px] leading-[1.45] text-[#5f6a78] dark:text-[#9ca3af]">
            {description}
          </p>
        ) : null}

        {stackedDetails ? (
          <div className="mt-4 overflow-hidden rounded-[16px] border border-black/8 bg-white/68 dark:border-white/[0.06] dark:bg-white/[0.03]">
            <div className="flex items-center justify-between gap-3 border-b border-black/8 px-4 py-3 dark:border-white/[0.06]">
              <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-[#8d96a3] dark:text-[#8d96a3]">
                Reward Pool
              </p>
              <div className="inline-flex min-h-[30px] shrink-0 items-center gap-1.5 rounded-full border border-black/10 bg-white/92 px-2.5 py-1 text-[12px] font-bold leading-none text-[#0c121c] shadow-[0_8px_20px_rgba(0,0,0,0.08)] dark:border-white/[0.06] dark:bg-[#171c23] dark:text-[#e8e9ec]">
                <img
                  src="/usdc.svg"
                  alt="USDC"
                  className="h-[18px] w-[18px] object-contain"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />
                {rewardPoolLabel}
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-black/8 px-4 py-3 dark:border-white/[0.06]">
              <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-[#8d96a3] dark:text-[#8d96a3]">
                Maximum Winners
              </p>
              <p className="text-[16px] font-semibold text-[#121822] dark:text-[#e8e9ec]">
                {formatCount(winners)}
              </p>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-[#8d96a3] dark:text-[#8d96a3]">
                Reward Is
              </p>
              <div className="inline-flex items-center gap-1.5 rounded-[12px] border border-black/10 bg-white/92 px-3 py-1 text-[13px] font-medium leading-none text-[#0c121c] dark:border-white/[0.06] dark:bg-[#171c23] dark:text-[#e8e9ec]">
                <img
                  src={rewardSystemMeta.icon}
                  alt={rewardSystemMeta.label}
                  className="h-4 w-4 object-contain"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />
                {rewardSystemMeta.label}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-3 gap-3 rounded-[16px] border border-black/8 bg-white/68 p-3 dark:border-white/[0.06] dark:bg-white/[0.03]">
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#8d96a3] dark:text-[#8d96a3]">
                Reward Pool
              </p>
              <p className="mt-1 truncate text-[16px] font-semibold text-[#121822] dark:text-[#e8e9ec]">
                {formatCount(rewardPool)}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#8d96a3] dark:text-[#8d96a3]">
                Winners
              </p>
              <p className="mt-1 truncate text-[16px] font-semibold text-[#121822] dark:text-[#e8e9ec]">
                {formatCount(winners)}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#8d96a3] dark:text-[#8d96a3]">
                Reward System
              </p>
              <p className="mt-1 truncate text-[16px] font-semibold text-[#121822] dark:text-[#e8e9ec]">
                {rewardSystem}
              </p>
            </div>
          </div>
        )}

        <div className="mt-4 space-y-2.5">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-red" />
            <p className="text-[14px] leading-[1.5] text-[#5f6a78] dark:text-[#9ca3af]">
              {taskSummary}
            </p>
          </div>

          {requirements.length > 0 ? (
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-red" />
              <p className="text-[14px] leading-[1.5] text-[#5f6a78] dark:text-[#9ca3af]">
                {requirements.join(" • ")}
              </p>
            </div>
          ) : null}
        </div>

        <div className="mt-auto flex items-center justify-between pt-5 text-[#394353] dark:text-[#8e929b]">
          <p className="text-[13px] font-medium tracking-[0.01em]">
            {footerLabel || ""}
          </p>
          <ArrowUpRight className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </div>
      </div>
    </div>
  );
}
