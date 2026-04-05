"use client";

import { useEffect, useRef, useState } from "react";
import {
  MessageCircle,
  Repeat2,
} from "@/components/icons";
import { XLogo } from "@/components/icons/x-logo";
import { Badge } from "@/components/ui/badge";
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


// ── App-Store-style header + stats ────────────────────────────────────────────
function CampaignHero({
  heroRef,
  avatarSrc,
  headerTitle,
  handle,
}: {
  heroRef: React.RefObject<HTMLDivElement | null>;
  avatarSrc: string | null;
  headerTitle: string;
  handle: string;
}) {
  const snap = ICP_COVERAGE_SNAPSHOT;
  const contacted = snap.contactedAccounts;
  const replied = snap.repliedAccounts;
  const total = snap.totalAddressableUsers;
  const moneyLeft = Math.max(CAMPAIGN_POOL - replied * REWARD_DM, 0);
  const progressPct = Math.min(Math.round((contacted / total) * 100), 100);

  const secondaryStats = [
    { label: "Budget Left", value: formatUsd(moneyLeft), sub: `of ${formatUsd(CAMPAIGN_POOL)} pool` },
    { label: "Total ICP", value: formatFull(total), sub: "addressable accounts" },
    { label: "DMs Sent", value: formatFull(contacted), sub: `${Math.round((contacted / total) * 100)}% of ICP` },
    { label: "Replied", value: formatFull(replied), sub: `${Math.round((replied / contacted) * 100)}% reply rate` },
    { label: "Progress", value: `${progressPct}%`, sub: `${contacted.toLocaleString()} contacted` },
  ];

  return (
    <div ref={heroRef} data-testid="campaign-hero">
      {/* ── App header ── */}
      <div className="flex items-start gap-6 pb-6">
        {/* Icon */}
        {avatarSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatarSrc}
            alt={headerTitle}
            width={108}
            height={108}
            className="h-[108px] w-[108px] shrink-0 rounded-[24px] border border-subtle-border bg-secondary-bg object-cover shadow-sm"
          />
        ) : (
          <div className="h-[108px] w-[108px] shrink-0 rounded-[24px] border border-subtle-border bg-secondary-bg" aria-hidden />
        )}

        {/* Name + subtitle + action */}
        <div className="min-w-0 flex-1 pt-1">
          <div className="flex items-center gap-2.5">
            <h1 className="font-seasonMix text-[28px] font-medium leading-tight tracking-[-0.02em] text-primary-text">
              {headerTitle}
            </h1>
            <Badge variant="outline" className="shrink-0 border-subtle-border bg-transparent px-2.5 py-1 text-[13px] font-medium normal-case tracking-normal text-secondary-text">
              {snap.segmentLabel ?? "ETHCC Edition"}
            </Badge>
          </div>
          <p className="mt-1 text-[15px] text-secondary-text">
            Campaign status, outreach targets, and actions you can take to earn.
          </p>

          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              className="inline-flex h-8 items-center rounded-full bg-red px-5 text-[13px] font-semibold text-white transition-opacity hover:opacity-90"
            >
              Earn {formatUsd(REWARD_DM)} per DM
            </button>
            <p className="text-[12px] text-tertiary-text">Join campaign to start earning</p>
          </div>
        </div>

        {/* ── Action area — X link + future buttons ── */}
        <div className="flex shrink-0 items-start gap-2 pt-1">
          <a
            href={`https://x.com/${handle}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="View on X"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-subtle-border bg-subtle-bg text-secondary-text transition-all duration-150 hover:border-primary-border hover:bg-secondary-bg hover:text-primary-text"
          >
            <XLogo width={17} height={17} />
          </a>
        </div>
      </div>

      {/* ── Divider ── */}
      <div className="border-t border-subtle-border" />

      {/* ── Secondary stats strip ── */}
      <div className="flex divide-x divide-subtle-border overflow-x-auto py-6">
        {secondaryStats.map(({ label, value, sub }) => (
          <div key={label} className="flex min-w-0 flex-1 flex-col items-center gap-0.5 px-4 first:pl-0 last:pr-0">
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-tertiary-text">{label}</span>
            <span className="font-seasonMix tabular-nums text-[26px] font-medium leading-tight text-primary-text">{value}</span>
            <span className="text-center text-[11px] text-secondary-text">{sub}</span>
          </div>
        ))}
      </div>

      {/* ── Divider ── */}
      <div className="border-t border-subtle-border" />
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
        <div className="space-y-10">
          <CampaignHero
            heroRef={heroRef}
            avatarSrc={avatarSrc}
            headerTitle={headerTitle}
            handle={normalizedHandle}
          />
          <StickyActionTabs isSticky={tabsSticky} />
        </div>
      </div>

      <MobileEarningsFooter />
    </>
  );
}
