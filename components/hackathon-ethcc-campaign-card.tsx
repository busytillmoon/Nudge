"use client";

import { cn } from "@/lib/utils";

/** Activity rows: profile + quote variants matching Safari campaign card reference. */
export type EthccContributionRow =
  | {
      kind: "profile";
      rowAvatar: { initials: string; className: string };
      name: string;
      subtitle: string;
      bonusLabel: string;
      amount: string;
    }
  | {
      kind: "quote";
      quote: string;
      bonusLabel: string;
      amount: string;
    };

const DEMO_ROWS: EthccContributionRow[] = [
  {
    kind: "profile",
    rowAvatar: { initials: "PH", className: "bg-[#0d9488] text-white" },
    name: "Pulse Hydration",
    subtitle: "Collab on #MoveWithPulse",
    bonusLabel: "(+$12)",
    amount: "$12",
  },
  {
    kind: "quote",
    quote: "Our new hydration formula is game-changing for endurance...",
    bonusLabel: "(+$8)",
    amount: "$8",
  },
  {
    kind: "profile",
    rowAvatar: { initials: "FW", className: "bg-[#64748b] text-white" },
    name: "Pulse Hydration",
    subtitle: "Collab on #MoveWithPulse",
    bonusLabel: "(+$10)",
    amount: "$10",
  },
  {
    kind: "quote",
    quote: "Anyone tried the new Pulse electrolyte packs yet?",
    bonusLabel: "(+$6)",
    amount: "$6",
  },
];

const dmAllClass =
  "rounded-full bg-[#111827] px-4 py-2 font-body text-[10px] font-bold uppercase tracking-wide text-white dark:bg-[#f3f1ee] dark:text-[#111827]";

export type EthccCampaignCardProps = {
  className?: string;
  categoryTag: string;
  topRightLabel: string;
  /** Red countdown style (Safari reference). */
  topRightUrgent?: boolean;
  title: string;
  handleLine: string;
  profileImageUrl?: string | null;
  profileImageAlt?: string;
  initials: string;
  /** Tailwind classes for fallback avatar circle (no profile image). */
  identityAvatarClassName?: string;
  raised: number;
  goal: number;
  claimableUsd: number;
  rows: EthccContributionRow[];
  /** When true, DM All is a span (card wrapped in Next.js Link). */
  linkWrapped?: boolean;
};

export function EthccCampaignCard({
  className,
  categoryTag,
  topRightLabel,
  topRightUrgent = false,
  title,
  handleLine,
  profileImageUrl,
  profileImageAlt,
  initials,
  identityAvatarClassName = "bg-[#ea580c] text-white",
  raised,
  goal,
  claimableUsd,
  rows,
  linkWrapped = false,
}: EthccCampaignCardProps) {
  const pct = goal > 0 ? Math.min(100, Math.round((raised / goal) * 100)) : 0;
  const formattedRaised = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(raised);
  const formattedGoal = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(goal);
  const formattedClaimable = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(claimableUsd);

  return (
    <article
      className={cn(
        "w-full max-w-[380px] rounded-[24px] border border-[#e5e7eb] bg-white p-6 shadow-[0_12px_40px_rgba(15,23,42,0.08)] dark:border-white/[0.1] dark:bg-[#1b1d22] dark:shadow-[0_22px_44px_rgba(0,0,0,0.45)]",
        linkWrapped && "max-w-none",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="max-w-[min(100%,11rem)] truncate rounded-full bg-[#f3f4f6] px-2.5 py-1 font-body text-[11px] font-medium text-[#4b5563] dark:bg-white/[0.08] dark:text-[#b4b0bc]">
          {categoryTag}
        </span>
        <span
          className={cn(
            "shrink-0 font-body text-[12px] font-semibold tabular-nums",
            topRightUrgent
              ? "text-[#ef4444]"
              : "text-[#6b7280] dark:text-[#9c98a4]",
          )}
        >
          {topRightLabel}
        </span>
      </div>

      <div className="mt-5 flex gap-3">
        {profileImageUrl ? (
          <img
            src={profileImageUrl}
            alt={profileImageAlt ?? ""}
            className="h-12 w-12 shrink-0 rounded-full border border-black/10 object-cover dark:border-white/10"
            loading="lazy"
          />
        ) : (
          <div
            className={cn(
              "flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[14px] font-semibold",
              identityAvatarClassName,
            )}
            aria-hidden
          >
            {initials}
          </div>
        )}
        <div className="min-w-0 text-left">
          <h2 className="truncate font-body text-[16px] font-bold tracking-[-0.02em] text-black dark:text-[#f3f1ee]">
            {title}
          </h2>
          <p className="mt-0.5 truncate font-body text-[13px] text-[#6b7280] dark:text-[#9c98a4]">
            {handleLine}
          </p>
        </div>
      </div>

      <div className="mt-6 text-left">
        <p className="font-body text-[24px] font-bold tracking-[-0.03em] text-black dark:text-[#f3f1ee]">
          {formattedRaised}
          <span className="text-[16px] font-medium text-[#6b7280] dark:text-[#9c98a4]">
            {" "}
            / {formattedGoal}
          </span>
        </p>
        <div
          className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#e5e7eb] dark:bg-white/[0.12]"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Campaign funding progress"
        >
          <div
            className="h-full min-h-[8px] rounded-full bg-black dark:bg-[#f3f1ee]"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3">
        <p className="min-w-0 font-body text-[13px] leading-snug">
          <span className="font-semibold text-[#10b981]">{formattedClaimable}</span>
          <span className="text-[#6b7280] dark:text-[#9c98a4]">
            {" "}
            available to claim
          </span>
        </p>
        {linkWrapped ? (
          <span className={cn(dmAllClass, "shrink-0")} aria-hidden>
            DM All
          </span>
        ) : (
          <button type="button" className={cn(dmAllClass, "shrink-0")}>
            DM All
          </button>
        )}
      </div>

      <div className="mt-4 space-y-2">
        {rows.map((row, i) => (
          <div
            key={i}
            className="flex items-center gap-2.5 rounded-xl bg-[#f9fafb] px-3 py-2.5 dark:bg-white/[0.06]"
          >
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#9ca3af]"
              aria-hidden
            />
            {row.kind === "profile" ? (
              <>
                <div
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                    row.rowAvatar.className,
                  )}
                  aria-hidden
                >
                  {row.rowAvatar.initials}
                </div>
                <div className="min-w-0 flex-1 text-left">
                  <p className="truncate font-body text-[12px] font-bold text-black dark:text-[#f3f1ee]">
                    {row.name}
                  </p>
                  <p className="truncate font-body text-[11px] text-[#6b7280] dark:text-[#9c98a4]">
                    {row.subtitle}
                  </p>
                </div>
              </>
            ) : (
              <div className="min-w-0 flex-1 text-left">
                <p className="font-body text-[11px] italic leading-snug text-[#6b7280] dark:text-[#9c98a4]">
                  &ldquo;{row.quote}&rdquo;
                </p>
              </div>
            )}
            <span className="shrink-0 font-body text-[11px] tabular-nums text-[#9ca3af]">
              {row.bonusLabel}
            </span>
            <span className="shrink-0 font-body text-[12px] font-bold tabular-nums text-[#10b981]">
              {row.amount}
            </span>
          </div>
        ))}
      </div>
    </article>
  );
}

export function HackathonEthccCampaignCard({ className }: { className?: string }) {
  return (
    <EthccCampaignCard
      className={className}
      categoryTag="Fitness"
      topRightLabel="5h 59m"
      topRightUrgent
      title="Pulse Hydration"
      handleLine="@pulsehydration"
      initials="PU"
      raised={2400}
      goal={5000}
      claimableUsd={36}
      rows={DEMO_ROWS}
    />
  );
}
