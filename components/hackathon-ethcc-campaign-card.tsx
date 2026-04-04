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
        "flex w-full max-w-[380px] flex-col overflow-hidden rounded-[24px] border border-card-border/70 bg-white px-5 py-5 transition-all duration-200 dark:border-[rgba(146,164,187,0.14)] dark:bg-[#1c1f26] hover:-translate-y-px hover:shadow-[0_14px_36px_rgba(15,23,42,0.10)] dark:hover:shadow-[0_14px_36px_rgba(0,0,0,0.35)]",
        linkWrapped && "max-w-none",
        className,
      )}
    >
      {/* Top row: category tag + countdown */}
      <div className="flex shrink-0 items-center justify-between gap-2">
        <span className="inline-flex h-6 items-center rounded-full bg-[#f4f4f6] px-2.5 font-body text-[12px] font-semibold text-secondary-text dark:bg-white/[0.10] dark:text-white/60">
          {categoryTag}
        </span>
        <span
          className={cn(
            "shrink-0 font-body text-[12px] font-medium tabular-nums",
            topRightUrgent ? "text-red" : "text-secondary-text dark:text-white/50",
          )}
        >
          {topRightLabel}
        </span>
      </div>

      {/* Identity: avatar + name + handle */}
      <div className="mt-3 flex items-center gap-3">
        {profileImageUrl ? (
          <img
            src={profileImageUrl}
            alt={profileImageAlt ?? ""}
            className="h-10 w-10 shrink-0 rounded-2xl border border-black/10 object-cover dark:border-white/10"
            loading="lazy"
          />
        ) : (
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[12px] font-bold text-white",
              identityAvatarClassName,
            )}
            aria-hidden
          >
            {initials}
          </div>
        )}
        <div className="min-w-0">
          <p className="truncate font-body text-[14px] font-medium leading-tight tracking-normal text-primary-text dark:text-white">
            {title}
          </p>
          <p className="font-body text-[12px] text-secondary-text dark:text-white/50">
            {handleLine}
          </p>
        </div>
      </div>

      {/* Funding progress */}
      <div className="mt-3">
        <div className="flex items-baseline gap-1">
          <span className="font-body text-[24px] font-bold tabular-nums leading-none tracking-tight text-primary-text dark:text-white">
            {formattedRaised}
          </span>
          <span className="font-body text-base font-normal leading-none text-tertiary-text dark:text-white/45">
            /
          </span>
          <span className="font-body text-base font-medium leading-none tracking-tight text-tertiary-text dark:text-white/45">
            {formattedGoal}
          </span>
        </div>
        <div
          className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-[#f0f0f2] dark:bg-white/[0.08]"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Campaign funding progress"
        >
          <div
            className="h-full rounded-full bg-red transition-all duration-500 dark:bg-red"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Claim + task rows */}
      <div className="mt-3 space-y-3">
        {/* Claimable + DM All */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="inline-flex min-w-0 max-w-full flex-nowrap items-baseline gap-x-1.5 font-body text-[14px] leading-tight">
              <span className="shrink-0 font-semibold tabular-nums tracking-tight text-green">
                {formattedClaimable}
              </span>
              <span className="min-w-0 font-medium text-tertiary-text dark:text-white/45">
                available to claim
              </span>
            </p>
          </div>
          {linkWrapped ? (
            <span
              className="inline-flex h-6 shrink-0 items-center rounded-full border-0 bg-transparent px-3 font-body text-[12px] font-semibold text-tertiary-text shadow-none dark:text-white/50"
              aria-hidden
            >
              DM All
            </span>
          ) : (
            <button
              type="button"
              className="inline-flex h-6 shrink-0 items-center rounded-full border-0 bg-transparent px-3 font-body text-[12px] font-semibold text-tertiary-text shadow-none transition-colors hover:text-red dark:text-white/50 dark:hover:text-red"
            >
              DM All
            </button>
          )}
        </div>

        {/* Activity rows */}
        <div className="space-y-2">
          {rows.map((row, i) => (
            <div
              key={i}
              className="group/taskrow flex items-center justify-between gap-3 rounded-2xl bg-[#f7f7f8] px-3 py-2.5 dark:bg-white/[0.05]"
            >
              <div className="flex min-w-0 flex-1 items-start gap-2">
                {row.kind === "profile" ? (
                  <div className="flex min-w-0 flex-1 gap-2.5">
                    <div
                      className={cn(
                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white",
                        row.rowAvatar.className,
                      )}
                      aria-hidden
                    >
                      {row.rowAvatar.initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-body text-[13px] font-medium leading-tight text-primary-text dark:text-white">
                        {row.name}
                      </p>
                      <p className="truncate font-body text-[11px] text-secondary-text dark:text-white/50">
                        {row.subtitle}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="min-w-0 flex-1 truncate font-body text-[13px] font-medium italic leading-tight text-secondary-text dark:text-white/50">
                    &ldquo;{row.quote}&rdquo;
                  </p>
                )}
              </div>
              <span className="shrink-0 font-body text-[13px] font-medium tabular-nums text-tertiary-text transition-colors duration-150 dark:text-white/45 group-hover/taskrow:text-red">
                {row.bonusLabel}
              </span>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  className="inline-flex h-6 items-center justify-center rounded-full border-0 bg-transparent px-3 font-body text-[12px] font-semibold text-tertiary-text shadow-none transition-colors duration-150 hover:text-red dark:text-white/50 dark:hover:text-red max-md:opacity-100 md:opacity-0 md:group-hover/taskrow:opacity-100 md:group-focus-within/taskrow:opacity-100 md:pointer-events-none md:group-hover/taskrow:pointer-events-auto md:group-focus-within/taskrow:pointer-events-auto"
                >
                  {row.kind === "profile" ? "DM" : "Reply"}
                </button>
              </div>
            </div>
          ))}
        </div>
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
