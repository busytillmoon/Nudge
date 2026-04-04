"use client";

import { useEffect, useRef, useState } from "react";
import {
  Building2,
  MessageCircle,
  Repeat2,
} from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/ui/page-header";
import { ActionCampaignPage } from "@/features/action-campaigns/components/ActionCampaignPage";
import {
  ICP_COVERAGE_SNAPSHOT,
} from "@/features/profile-reports/demo-state";
import { getBrandByHandle, getCreatorByHandle } from "@/features/studio/api";
import { getBestProfileImageUrl } from "@/lib/profile-image";
import { cn } from "@/lib/utils";

// ── Constants ────────────────────────────────────────────────────────────────
const CAMPAIGN_POOL = 12_500;
const REWARD_DM = 25;
const REWARD_REPLY = 15;

// ── Helpers ──────────────────────────────────────────────────────────────────
function normalizeHandle(h: string) {
  return h.trim().replace(/^@/, "");
}

function buildUnavatarXImage(handle: string) {
  return `https://unavatar.io/x/${encodeURIComponent(normalizeHandle(handle))}?fallback=false`;
}

function formatUsd(v: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(v);
}

function formatFull(v: number) {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(0)}K`;
  return v.toLocaleString();
}

async function resolveProjectHeaderProfile(handle: string) {
  const normalized = normalizeHandle(handle);
  const fallback = { displayName: `@${normalized}`, imageUrl: buildUnavatarXImage(normalized) };

  const brand = await getBrandByHandle(normalized).catch(() => null);
  if (brand) {
    return {
      displayName: brand.profile?.name?.trim() || normalized,
      imageUrl: getBestProfileImageUrl(brand.profile?.profile_image_url ?? null) ?? buildUnavatarXImage(normalized),
    };
  }
  const creator = await getCreatorByHandle(normalized).catch(() => null);
  if (creator) {
    return {
      displayName: creator.profile?.name?.trim() || normalized,
      imageUrl: getBestProfileImageUrl(creator.profile?.profile_image_url ?? null) ?? buildUnavatarXImage(normalized),
    };
  }
  try {
    const res = await fetch(`/api/user/get-user-profile?handle=${encodeURIComponent(normalized)}`, {
      signal: AbortSignal.timeout(20000),
    });
    if (res.ok) {
      const data = (await res.json()) as { result?: { activity_data?: { profile_image?: string } } };
      const img = getBestProfileImageUrl(data?.result?.activity_data?.profile_image ?? null);
      return { ...fallback, imageUrl: img ?? buildUnavatarXImage(normalized) };
    }
  } catch { /* best-effort */ }
  return fallback;
}


// ── Campaign Hero ─────────────────────────────────────────────────────────────
function CampaignHero({ heroRef }: { heroRef: React.RefObject<HTMLDivElement | null> }) {
  const snap = ICP_COVERAGE_SNAPSHOT;
  const contacted = snap.contactedAccounts;
  const replied = snap.repliedAccounts;
  const total = snap.totalAddressableUsers;
  const moneyEarned = replied * REWARD_DM;
  const moneyLeft = Math.max(CAMPAIGN_POOL - moneyEarned, 0);
  const progressPct = Math.min(Math.round((contacted / total) * 100), 100);

  return (
    <div ref={heroRef} className="space-y-5 pb-8" data-testid="campaign-hero">

      {/* Top line */}
      <div className="flex flex-wrap items-center gap-3">
        <Badge variant="red" className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em]">
          ETHCC Edition
        </Badge>
        <span className="text-xs text-tertiary-text">{snap.segmentLabel}</span>
      </div>

      {/* Stat row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total ICP", value: formatFull(total), sub: "addressable accounts" },
          { label: "DMs Sent", value: formatFull(contacted), sub: `${Math.round((contacted / total) * 100)}% of ICP` },
          { label: "Replied", value: formatFull(replied), sub: `${Math.round((replied / contacted) * 100)}% reply rate` },
          { label: "Budget Left", value: formatUsd(moneyLeft), sub: `of ${formatUsd(CAMPAIGN_POOL)} pool` },
        ].map(({ label, value, sub }) => (
          <div key={label} className="table-surface flex flex-col gap-1 rounded-2xl p-4">
            <span className="text-[11px] font-medium uppercase tracking-wide text-tertiary-text">{label}</span>
            <span className="text-2xl font-semibold tabular-nums text-primary-text">{value}</span>
            <span className="text-xs text-secondary-text">{sub}</span>
          </div>
        ))}
      </div>

      {/* Progress bar */}
      <div className="table-surface rounded-2xl p-4">
        <div className="mb-2 flex items-center justify-between text-xs text-secondary-text">
          <span>Outreach progress</span>
          <span className="tabular-nums font-medium text-primary-text">{contacted.toLocaleString()} / {total.toLocaleString()}</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-secondary-bg">
          <div className="h-full rounded-full bg-red transition-all duration-500" style={{ width: `${progressPct}%` }} />
        </div>
        <div className="mt-3 flex gap-4 text-xs text-secondary-text">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-red" />
            Contacted <strong className="text-primary-text">{contacted}</strong>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-yellow-400" />
            Replied <strong className="text-primary-text">{replied}</strong>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-green-500" />
            Engaged <strong className="text-primary-text">{snap.engagedAccounts}</strong>
          </span>
        </div>
      </div>
    </div>
  );
}

// ── Sticky Action Tabs ────────────────────────────────────────────────────────
function StickyActionTabs({ isSticky }: { isSticky: boolean }) {
  const [tab, setTab] = useState<"dm" | "reply">("dm");

  return (
    <div
      className={cn(
        "transition-shadow duration-200",
        isSticky && "sticky top-0 z-20 bg-primary-bg pb-2 pt-2 shadow-[0_4px_24px_rgba(0,0,0,0.08)]",
      )}
    >
      {/* Tab bar */}
      <div className="flex gap-1 rounded-2xl border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] p-1 shadow-[var(--table-chip-shadow)]">
        <button
          type="button"
          onClick={() => setTab("dm")}
          className={cn(
            "flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium transition-all duration-150",
            tab === "dm"
              ? "bg-primary-card text-primary-text shadow-[0_1px_6px_rgba(15,23,42,0.10)]"
              : "text-secondary-text hover:text-primary-text",
          )}
        >
          <MessageCircle className="h-4 w-4" />
          DM Actions
        </button>
        <button
          type="button"
          onClick={() => setTab("reply")}
          className={cn(
            "flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium transition-all duration-150",
            tab === "reply"
              ? "bg-primary-card text-primary-text shadow-[0_1px_6px_rgba(15,23,42,0.10)]"
              : "text-secondary-text hover:text-primary-text",
          )}
        >
          <Repeat2 className="h-4 w-4" />
          Reply Actions
        </button>
      </div>

      {/* Embedded action pages — no header, demo data */}
      <div className="mt-4">
        {tab === "dm" ? (
          <ActionCampaignPage actionKind="x_dm" hideHeader forceDemo singleProject />
        ) : (
          <ActionCampaignPage actionKind="x_reply" hideHeader forceDemo singleProject />
        )}
      </div>
    </div>
  );
}

// ── Mobile earnings footer ────────────────────────────────────────────────────
function MobileEarningsFooter() {
  const snap = ICP_COVERAGE_SNAPSHOT;
  const actionsLeft = snap.totalAddressableUsers - snap.contactedAccounts;
  return (
    <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-subtle-border bg-primary-bg px-4 py-3 sm:hidden">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-tertiary-text">Your earnings</p>
          <p className="text-sm font-semibold text-primary-text">$0 so far</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-tertiary-text">{actionsLeft.toLocaleString()} actions left</p>
          <p className="text-sm font-semibold text-red">{formatUsd(actionsLeft * REWARD_DM)} potential</p>
        </div>
      </div>
    </div>
  );
}

// ── Page client ───────────────────────────────────────────────────────────────
export function ProjectHandlePageClient({ handle }: { handle: string }) {
  const normalizedHandle = normalizeHandle(handle);
  const [headerTitle, setHeaderTitle] = useState(`@${normalizedHandle}`);
  const [avatarSrc, setAvatarSrc] = useState<string | null>(null);
  const [tabsSticky, setTabsSticky] = useState(false);
  const heroRef = useRef<HTMLDivElement>(null);

  // Resolve profile header
  useEffect(() => {
    let cancelled = false;
    setHeaderTitle(`@${normalizedHandle}`);
    setAvatarSrc(null);
    void resolveProjectHeaderProfile(normalizedHandle).then(({ displayName, imageUrl }) => {
      if (cancelled) return;
      setHeaderTitle(displayName);
      setAvatarSrc(imageUrl);
    });
    return () => { cancelled = true; };
  }, [normalizedHandle]);

  // Make tabs sticky once hero scrolls out of view
  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setTabsSticky(!entry.isIntersecting),
      { threshold: 0, rootMargin: "-64px 0px 0px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div className="page-stack pb-24 sm:pb-8">
        <PageHeader
          leading={
            avatarSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarSrc}
                alt={headerTitle}
                width={56}
                height={56}
                className="h-14 w-14 shrink-0 rounded-2xl border border-subtle-border bg-secondary-bg object-cover"
              />
            ) : (
              <div className="h-14 w-14 shrink-0 rounded-2xl border border-subtle-border bg-secondary-bg" aria-hidden />
            )
          }
          title={headerTitle}
          description="Campaign status, outreach targets, and actions you can take to earn."
          action={
            <Badge variant="red" className="gap-1.5 px-4 py-[9px] text-[13px]">
              <Building2 className="h-3.5 w-3.5" aria-hidden />
              <span>Campaign</span>
            </Badge>
          }
        />

        <div className="mt-2 space-y-6">
          <CampaignHero heroRef={heroRef} />
          <StickyActionTabs isSticky={tabsSticky} />
        </div>
      </div>

      <MobileEarningsFooter />
    </>
  );
}
