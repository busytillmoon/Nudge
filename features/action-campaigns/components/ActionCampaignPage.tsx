"use client";

import {
  ReactNode,
  type CSSProperties,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useQueryClient } from "@tanstack/react-query";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader, PageHeaderIconChip } from "@/components/ui/page-header";
import { TableSummaryMetric } from "@/components/ui/table-summary-metric";
import { useToast } from "@/hooks/use-toast";
import {
  ActionCampaignFeedItem,
  ActionKind,
  ActionTarget,
  useActionCampaignFeed,
  useClaimAllEarnings,
  useClaimQuestEarnings,
  useExecuteTargetAction,
  useReserveNextTarget,
  useScheduleAllTargets,
  useUnreserveTarget,
  useDmActionEarnings,
} from "@/features/action-campaigns/api";
import {
  formatActionLimitSummary,
  hasReachedActionLimit,
} from "@/features/action-campaigns/limits";
import { ConnectDmButton } from "@/features/xdm/components";
import { useXdmStatus, useXdmJob } from "@/features/xdm/api";
import { CampaignErrorBoundary } from "@/features/action-campaigns/components/CampaignErrorBoundary";
import { ReplyGuyTasksDemo } from "@/features/action-campaigns/components/ReplyGuyTasksDemo";
import Dropdown from "@/components/dropdown-2";
import { useUser } from "@/lib/auth/context/user-context";
import { getBestProfileImageUrl } from "@/lib/profile-image";
import { cn, getTransactionUrl } from "@/lib/utils";
import {
  ArrowUpDown,
  ChevronDown,
  DollarSignIcon,
  InfoIcon,
  Loader2,
  MessageSquareIcon,
  SearchIcon,
  UserCheckIcon,
  XIcon,
} from "@/components/icons";

type DmCampaignGroup = {
  key: string;
  headerItem: ActionCampaignFeedItem;
  items: ActionCampaignFeedItem[];
  totalTargetsLeft: number;
  totalPendingClaims: number;
};

function parseCountdownDate(rawDate?: string | null) {
  if (!rawDate) return null;
  // Backend sends UTC without a trailing Z — normalise before parsing.
  const iso = rawDate.includes("T") ? rawDate : rawDate.replace(" ", "T");
  const parsed = new Date(iso.endsWith("Z") ? iso : iso + "Z");
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function getSecondsLeft(expiresAt?: string | null) {
  const expiry = parseCountdownDate(expiresAt);
  if (!expiry) return 0;
  return Math.max(0, Math.floor((expiry.getTime() - Date.now()) / 1000));
}

/**
 * Adaptive countdown timer that adjusts its tick interval based on how far
 * away the expiry is.
 *
 * - Already expired or no date → no interval at all.
 * - More than 1 hour away → tick every 30s (display shows "Xh Ym", changes
 *   once per minute).  Uses 30s instead of 60s so the minute transition
 *   appears within at most 30s of the real change.
 * - 1 hour or less → tick every 1s (display shows "Xm Ys" or "Xs").
 *
 * When a slow interval detects the countdown has dropped below the 1-hour
 * boundary it restarts with a 1s interval automatically via the effect
 * dependency on `intervalTier`.
 */
function useCountdownTimer(expiresAt?: string | null) {
  const [secondsLeft, setSecondsLeft] = useState(() => getSecondsLeft(expiresAt));
  const initialSecondsRef = useRef(secondsLeft);

  // "fast" = 1s ticks (≤ 1 hour), "slow" = 30s ticks (> 1 hour), "stopped" = no interval
  const intervalTier = secondsLeft <= 0
    ? "stopped"
    : secondsLeft > 3600
      ? "slow"
      : "fast";

  useEffect(() => {
    const startingSeconds = getSecondsLeft(expiresAt);
    initialSecondsRef.current = startingSeconds;
    setSecondsLeft(startingSeconds);

    if (!expiresAt || startingSeconds <= 0) return undefined;

    const tickMs = startingSeconds > 3600 ? 30_000 : 1000;

    const id = setInterval(() => {
      const remaining = getSecondsLeft(expiresAt);
      setSecondsLeft(remaining);
      if (remaining <= 0) {
        clearInterval(id);
      }
    }, tickMs);

    return () => clearInterval(id);
    // `intervalTier` is included so the effect restarts with a faster tick
    // when the countdown crosses the 1-hour boundary.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expiresAt, intervalTier]);

  const progress =
    initialSecondsRef.current > 0
      ? Math.max(0, Math.min(1, secondsLeft / initialSecondsRef.current))
      : 0;

  return { secondsLeft, progress };
}

function formatCountdownLabel(secondsLeft: number) {
  if (secondsLeft >= 86400) {
    const days = Math.floor(secondsLeft / 86400);
    const hours = Math.floor((secondsLeft % 86400) / 3600);
    return `${days}d ${hours}h`;
  }

  if (secondsLeft >= 3600) {
    const hours = Math.floor(secondsLeft / 3600);
    const minutes = Math.floor((secondsLeft % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }

  if (secondsLeft >= 60) {
    const minutes = Math.floor(secondsLeft / 60);
    const secs = secondsLeft % 60;
    return `${minutes}m ${secs}s`;
  }

  return `${secondsLeft}s`;
}

function TimeRemainingText({
  expiresAt,
  reserved = false,
}: {
  expiresAt?: string | null;
  reserved?: boolean;
}) {
  const { secondsLeft } = useCountdownTimer(expiresAt);

  if (!expiresAt) {
    return (
      <span className="text-[13px] font-medium leading-none text-secondary-text">
        No deadline
      </span>
    );
  }

  if (secondsLeft <= 0) {
    return (
      <span className="text-[13px] font-medium leading-none text-red">
        Expired
      </span>
    );
  }

  return (
    <span
      className={`text-[13px] font-medium leading-none ${reserved ? "text-red" : "text-primary-text"
        }`}
    >
      {reserved
        ? `Reserved · ${formatCountdownLabel(secondsLeft)} remaining`
        : `${formatCountdownLabel(secondsLeft)} remaining`}
    </span>
  );
}

function DmTaskRowSurface({
  reservationExpiresAt,
  isLast,
  children,
}: {
  reservationExpiresAt?: string | null;
  isLast: boolean;
  children: ReactNode;
}) {
  const isReserved = Boolean(reservationExpiresAt);
  const { progress } = useCountdownTimer(reservationExpiresAt);
  const reservationRingStyle: CSSProperties | undefined = isReserved
    ? {
      background: `conic-gradient(from -135deg, #E24C4B 0turn, #E24C4B ${progress}turn, rgba(226, 76, 75, 0.18) ${progress}turn, rgba(226, 76, 75, 0.18) 1turn)`,
    }
    : undefined;

  if (!isReserved) {
    return (
      <div
        className={cn(
          "group grid grid-cols-[19%_31%_15%_17%_18%] items-center",
          !isLast && "border-b border-[var(--table-row-border)]"
        )}
      >
        {children}
      </div>
    );
  }

  return (
    <div
      data-reserved-task="true"
      className="group overflow-hidden rounded-[18px]"
    >
      <div className="relative">
        <div
          className="pointer-events-none absolute inset-0 rounded-[18px]"
          style={reservationRingStyle}
        />
        <div className="pointer-events-none absolute inset-px rounded-[17px] bg-[#FFF8F7]" />
        <div className="relative z-10 grid grid-cols-[19%_31%_15%_17%_18%] items-center">
          {children}
        </div>
      </div>
    </div>
  );
}

function CampaignSidebarIcon({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("h-4 w-4 shrink-0 bg-current text-secondary-text", className)}
      style={{
        maskImage: "url(/icons/campaigns-antenna.svg)",
        WebkitMaskImage: "url(/icons/campaigns-antenna.svg)",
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

type DmHandleRowStatus = "scheduled" | "sending" | "sent" | "failed";

/**
 * Determine status for a scheduled DM row.
 * Prefers per-handle status from backend `scheduled_messages` when available,
 * falling back to index-based inference from aggregate counts.
 */
function getDmHandleRowStatus(
  handleIndex: number,
  jobStatus: string | undefined,
  sentCount: number,
  failedCount: number,
  backendHandleStatus?: string | null,
): DmHandleRowStatus {
  // Use per-handle status from backend when available (authoritative)
  if (backendHandleStatus) {
    const normalized = backendHandleStatus.toLowerCase();
    if (normalized === "sent" || normalized === "completed") return "sent";
    if (normalized === "failed" || normalized === "error") return "failed";
    if (normalized === "sending" || normalized === "in_progress") return "sending";
    if (normalized === "pending" || normalized === "scheduled") return "scheduled";
  }

  // Fallback: infer from index position vs aggregate counts
  if (!jobStatus || jobStatus === "pending") return "scheduled";
  const processed = sentCount + failedCount;
  if (handleIndex < processed) {
    if (handleIndex < sentCount) return "sent";
    return "failed";
  }
  if (handleIndex === processed && jobStatus === "in_progress") return "sending";
  return "scheduled";
}

function DmBatchStatusChip({ status, estimatedSendAt }: { status: DmHandleRowStatus; estimatedSendAt?: string | null }) {
  if (status === "sent") {
    return (
      <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-subtle-border bg-secondary-card px-3 text-sm font-medium leading-none text-secondary-text">
        <span className="h-1.5 w-1.5 rounded-full bg-tertiary-text" />
        Sent
      </span>
    );
  }

  if (status === "failed") {
    return (
      <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-red/20 bg-red-bg px-3 text-sm font-medium leading-none text-red">
        Failed
      </span>
    );
  }

  if (status === "sending") {
    return (
      <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-red/25 bg-red-bg px-3 text-sm font-medium leading-none text-red">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red" />
        Sending now
      </span>
    );
  }

  return (
    <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-subtle-border bg-secondary-card px-3 text-sm font-medium leading-none text-secondary-text">
      {estimatedSendAt ? (
        <DmBatchCountdown estimatedSendAt={estimatedSendAt} />
      ) : (
        "DM batch scheduled"
      )}
    </span>
  );
}

function DmBatchCountdown({ estimatedSendAt }: { estimatedSendAt: string }) {
  const { secondsLeft } = useCountdownTimer(estimatedSendAt);
  if (secondsLeft <= 0) return <>Sending soon</>;
  return <>Queued</>;
}

/** Countdown shown in the time column for scheduled DM rows. */
function DmSendCountdown({ scheduledTime }: { scheduledTime: string }) {
  const { secondsLeft } = useCountdownTimer(scheduledTime);
  return (
    <p className="text-xs text-secondary-text tabular-nums">
      Sends in {formatCountdownLabel(Math.max(secondsLeft, 0))}
    </p>
  );
}

function DmGroupLiveChip({ jobId }: { jobId: string }) {
  const { data: job } = useXdmJob(jobId);
  const processed = (job?.sent_count ?? 0) + (job?.failed_count ?? 0);
  const total = job?.total_recipients ?? 0;
  const isComplete = job?.status === "completed" || job?.status === "failed";

  if (isComplete) {
    return (
      <span className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-green-200 bg-green-50 px-2.5 text-sm font-medium leading-4 text-green-700 dark:border-green-800 dark:bg-green-950 dark:text-green-400">
        Completed
      </span>
    );
  }

  return (
    <span className="inline-flex h-7 shrink-0 items-center gap-2 rounded-full border border-red/20 bg-red-bg px-2.5 text-sm font-medium leading-4 text-red">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red opacity-60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-red" />
      </span>
      Live now
      {total > 0 ? (
        <span className="tabular-nums">
          {" "}
          {processed}/{total} sent
        </span>
      ) : null}
    </span>
  );
}

function DmScheduledRowChip({
  jobId,
  handleIndex,
  jobCreatedAt,
  scheduledTime,
  backendHandleStatus,
}: {
  jobId: string;
  handleIndex: number;
  jobCreatedAt?: string | null;
  scheduledTime?: string | null;
  backendHandleStatus?: string | null;
}) {
  const { data: job } = useXdmJob(jobId);
  const status = getDmHandleRowStatus(
    handleIndex,
    job?.status,
    job?.sent_count ?? 0,
    job?.failed_count ?? 0,
    backendHandleStatus,
  );

  let estimatedSendAt: string | null = scheduledTime ?? null;
  if (!estimatedSendAt && status === "scheduled") {
    const createdAtSource = jobCreatedAt ?? job?.created_at ?? null;
    if (createdAtSource) {
      const base = new Date(createdAtSource).getTime();
      if (!Number.isNaN(base)) {
        estimatedSendAt = new Date(base + handleIndex * 300_000).toISOString();
      }
    }
  }

  return <DmBatchStatusChip status={status} estimatedSendAt={estimatedSendAt} />;
}

function DmSyntheticHandleRow({
  handle,
  jobId,
  handleIndex,
  messagePreview,
  rewardLabel,
  endDate,
  jobCreatedAt,
  scheduledTime,
  backendHandleStatus,
}: {
  handle: string;
  jobId: string;
  handleIndex: number;
  messagePreview: string;
  rewardLabel: string;
  endDate?: string | null;
  jobCreatedAt?: string | null;
  scheduledTime?: string | null;
  backendHandleStatus?: string | null;
}) {
  const placeholder = isDmPlaceholderHandle(handle);
  const avatarUrl = getGeneratedAvatarImage(handle);
  const accountLabel = placeholder ? "Additional recipient" : `@${handle}`;

  return (
    <div className="overflow-hidden rounded-xl border border-subtle-border bg-primary-card shadow-[0_2px_8px_rgba(0,0,0,0.07),0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.35),0_1px_0_rgba(255,255,255,0.03)_inset]">
      <DmTaskRowSurface reservationExpiresAt={undefined} isLast>
        <div className="min-w-0 px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Avatar className="h-6 w-6 shrink-0">
              <img src={avatarUrl} alt={accountLabel} className="h-full w-full object-cover" />
              <AvatarFallback className="bg-secondary-card text-[11px] font-semibold text-primary-text">
                {placeholder ? "?" : getHandleInitials(handle)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium leading-none text-primary-text">
                {accountLabel}
              </p>
            </div>
          </div>
        </div>

        <div className="min-w-0 px-4 py-2.5">
          <p className="line-clamp-2 whitespace-pre-wrap break-words text-[13px] italic font-medium leading-5 text-secondary-text">
            {messagePreview}
          </p>
        </div>

        <div className="px-4 py-2.5">
          <div className="inline-flex items-center gap-2 whitespace-nowrap">
            <img src="/usd_base.svg" alt="USDC" className="h-5 w-5 shrink-0 object-contain" />
            <p className="text-[13px] font-medium leading-none text-primary-text">{rewardLabel}</p>
          </div>
        </div>

        <div className="px-4 py-2.5">
          {scheduledTime ? (
            <DmSendCountdown scheduledTime={scheduledTime} />
          ) : (
            <TimeRemainingText expiresAt={endDate} />
          )}
        </div>

        <div className="px-4 py-2.5 text-right">
          <DmScheduledRowChip jobId={jobId} handleIndex={handleIndex} jobCreatedAt={jobCreatedAt} scheduledTime={scheduledTime} backendHandleStatus={backendHandleStatus} />
        </div>
      </DmTaskRowSurface>
    </div>
  );
}

type ActionCampaignPageProps = {
  actionKind: ActionKind;
};

const DM_QUICK_TASKS_SORT_BUTTON_CLASS =
  "table-chip h-8 w-auto rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] px-2.5 text-[13px] font-body font-medium text-secondary-text shadow-[var(--table-chip-shadow)] hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)]";

const DM_QUICK_TASKS_SORT_OPTIONS: {
  value: string;
  label: string;
  selectedLabel: string;
}[] = [
    { value: "default", label: "Default order", selectedLabel: "Sort by" },
    {
      value: "campaign_az",
      label: "Campaign (A–Z)",
      selectedLabel: "Campaign (A–Z)",
    },
    {
      value: "campaign_za",
      label: "Campaign (Z–A)",
      selectedLabel: "Campaign (Z–A)",
    },
    {
      value: "reward_high",
      label: "Reward (high to low)",
      selectedLabel: "Reward (high to low)",
    },
    {
      value: "reward_low",
      label: "Reward (low to high)",
      selectedLabel: "Reward (low to high)",
    },
    {
      value: "tasks_high",
      label: "Most tasks first",
      selectedLabel: "Most tasks first",
    },
  ];

const PAGE_COPY: Record<
  ActionKind,
  {
    title: string;
    description: string;
  }
> = {
  x_dm: {
    title: "DM Actions",
    description:
      "Tap a quick task, open the preset DM instantly, message an eligible participant, and get USDC instantly.",
  },
  x_reply: {
    title: "Reply Actions",
    description:
      "Pick eligible reply campaigns, reserve a tweet target, post through your connected X account, and earn per action.",
  },
};

const FALLBACK_AVATAR_THEMES = [
  {
    backgroundStart: "#FFF2E2",
    backgroundEnd: "#FFD0A8",
    face: "#FFF8F2",
    hair: "#2C3142",
    shirt: "#FF7A59",
    accent: "#F59E0B",
  },
  {
    backgroundStart: "#EAF7FF",
    backgroundEnd: "#B9E1FF",
    face: "#F9FDFF",
    hair: "#1F3A5F",
    shirt: "#2F80ED",
    accent: "#62B6FF",
  },
  {
    backgroundStart: "#F5F0FF",
    backgroundEnd: "#D6C5FF",
    face: "#FFFBFF",
    hair: "#3B2C58",
    shirt: "#8B5CF6",
    accent: "#C084FC",
  },
  {
    backgroundStart: "#EAFBF2",
    backgroundEnd: "#B7EDCF",
    face: "#F8FFF9",
    hair: "#29463A",
    shirt: "#22A06B",
    accent: "#6EE7B7",
  },
  {
    backgroundStart: "#FFF0F4",
    backgroundEnd: "#FFC8D6",
    face: "#FFF9FB",
    hair: "#4B2840",
    shirt: "#E85D8E",
    accent: "#F472B6",
  },
] as const;

function trimAt(value: string | null | undefined) {
  return String(value || "").replace(/^@+/, "");
}

function normalizeHandle(value: string | null | undefined) {
  return trimAt(value).trim().toLowerCase();
}

const DM_PLACEHOLDER_HANDLE_PREFIX = "__dopamyn_dm_slot:";

function isDmPlaceholderHandle(handle: string) {
  return handle.startsWith(DM_PLACEHOLDER_HANDLE_PREFIX);
}

function buildScheduledRecipientHandles(
  questId: string,
  scheduledCount: number,
  modalHandles: string[],
  apiHandles: string[] | undefined,
  feedItems: ActionCampaignFeedItem[]
): string[] {
  const ordered: string[] = [];
  const seen = new Set<string>();

  const pushUnique = (raw: string) => {
    const t = trimAt(raw);
    if (!t) return;
    const key = normalizeHandle(t);
    if (!key || seen.has(key)) return;
    seen.add(key);
    ordered.push(t);
  };

  (apiHandles ?? []).forEach(pushUnique);
  modalHandles.forEach(pushUnique);
  for (const item of feedItems) {
    if (item.quest_id !== questId) continue;
    const pk = trimAt(getDmPrimaryTarget(item)?.target_key);
    if (pk) pushUnique(pk);
  }

  let slot = 0;
  while (ordered.length < scheduledCount && scheduledCount > 0) {
    const ph = `${DM_PLACEHOLDER_HANDLE_PREFIX}${questId}:${slot}`;
    slot += 1;
    ordered.push(ph);
  }

  if (scheduledCount > 0 && ordered.length > scheduledCount) {
    return ordered.slice(0, scheduledCount);
  }
  return ordered;
}

function sameHandle(left: string | null | undefined, right: string | null | undefined) {
  const normalizedLeft = normalizeHandle(left);
  const normalizedRight = normalizeHandle(right);
  return Boolean(normalizedLeft && normalizedRight && normalizedLeft === normalizedRight);
}

function getHandleInitials(value: string | null | undefined) {
  const cleaned = trimAt(value).replace(/[^a-zA-Z0-9]/g, "");
  return cleaned.slice(0, 2).toUpperCase() || "X";
}

function hashSeed(value: string) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }

  return hash;
}

function getGeneratedAvatarImage(seed?: string | null) {
  const normalizedSeed = trimAt(seed).trim().toLowerCase() || "dopamyn";
  const hash = hashSeed(normalizedSeed);
  const theme = FALLBACK_AVATAR_THEMES[hash % FALLBACK_AVATAR_THEMES.length];
  const leftEyeX = 26 + (hash % 2);
  const rightEyeX = 38 - (hash % 2);
  const smileCurve = 34 + (hash % 4);
  const fringeWidth = 10 + (hash % 6);
  const accentX = 14 + (hash % 10);
  const accentY = 18 + ((hash >> 2) % 8);
  const accentRadius = 8 + ((hash >> 4) % 4);
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-hidden="true">
      <defs>
        <linearGradient id="avatar-gradient" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop stop-color="${theme.backgroundStart}" />
          <stop offset="1" stop-color="${theme.backgroundEnd}" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="32" fill="url(#avatar-gradient)" />
      <circle cx="${accentX}" cy="${accentY}" r="${accentRadius}" fill="${theme.accent}" opacity="0.28" />
      <circle cx="50" cy="48" r="11" fill="${theme.accent}" opacity="0.18" />
      <path d="M18 54c1.8-8.2 7.8-13 14-13s12.2 4.8 14 13" fill="${theme.shirt}" />
      <circle cx="32" cy="25" r="12.5" fill="${theme.face}" />
      <path d="M19.5 24.5c0-8 5.4-13.5 12.5-13.5s12.5 5.5 12.5 13.5v2h-4.2c-1.3-5.4-4.9-8.1-10.7-8.1-4.1 0-7.6 1.8-10.1 5.3v2.8h0" fill="${theme.hair}" />
      <path d="M${22 - (hash % 2)} 23c3.5-5.7 8.6-8.5 15.4-8.5 2.6 0 5.1 0.6 7.1 1.6-1.3-3-4.6-5.1-8.5-5.1h-5.7c-5.9 0-10.8 5.1-10.8 12Z" fill="${theme.hair}" opacity="0.88" />
      <rect x="${24 - (hash % 2)}" y="13" width="${fringeWidth}" height="6" rx="3" fill="${theme.hair}" />
      <circle cx="${leftEyeX}" cy="26" r="1.6" fill="${theme.hair}" />
      <circle cx="${rightEyeX}" cy="26" r="1.6" fill="${theme.hair}" />
      <path d="M26 31.5c1.9 ${smileCurve > 35 ? "2.3" : "1.4"} 10.1 ${smileCurve > 35 ? "2.3" : "1.4"} 12 0" stroke="${theme.hair}" stroke-linecap="round" stroke-width="1.7" fill="none" />
    </svg>
  `.trim();

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function isGeneratedAvatarImage(url?: string | null) {
  return typeof url === "string" && url.startsWith("data:image/svg+xml");
}

function getRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object") {
    return value as Record<string, unknown>;
  }
  return {};
}

function readRecordString(record: Record<string, unknown>, key: string) {
  const value = record[key];
  if (typeof value === "string") return value;
  if (value == null) return "";
  return String(value);
}

function getDefaultMessage(item: ActionCampaignFeedItem, target?: ActionTarget | null) {
  const targetPayload = getRecord(target?.target_payload);
  if (item.action_kind === "x_dm") {
    return (
      readRecordString(targetPayload, "message_text").trim() ||
      String(item.default_message || "").trim() ||
      ""
    );
  }

  return (
    readRecordString(targetPayload, "reply_text").trim() ||
    String(item.default_message || "").trim() ||
    ""
  );
}

function getReplyTweetId(target?: ActionTarget | null) {
  if (!target) return "";
  const targetPayload = getRecord(target.target_payload);
  return String(
    readRecordString(targetPayload, "target_tweet_id") ||
    readRecordString(targetPayload, "tweet_id") ||
    target.target_key ||
    ""
  ).trim();
}

function getCampaignPath(item: ActionCampaignFeedItem) {
  return `/studio/campaigns/${item.parent_quest_id || item.quest_id}`;
}

function getCampaignUrl(item: ActionCampaignFeedItem, referralCode?: string | null) {
  if (typeof window === "undefined") {
    return getCampaignPath(item);
  }

  const url = new URL(getCampaignPath(item), window.location.origin);
  if (referralCode) url.searchParams.set("referral_code", referralCode);
  return url.toString();
}

function formatCampaignLinkBlock(campaignUrl: string) {
  return `Campaign link:\n${campaignUrl}`;
}

function ensureCampaignUrl(message: string, campaignUrl: string) {
  const trimmedMessage = message.trim();
  if (!campaignUrl) return trimmedMessage;
  if (trimmedMessage.includes(campaignUrl)) return trimmedMessage;
  const campaignLinkBlock = formatCampaignLinkBlock(campaignUrl);
  if (!trimmedMessage) return campaignLinkBlock;
  return `${trimmedMessage}\n\n${campaignLinkBlock}`;
}

function getComposerMessage(item: ActionCampaignFeedItem, target?: ActionTarget | null) {
  const fallbackMessage =
    item.action_kind === "x_dm"
      ? "Hey! We are reaching out from the campaign community."
      : "Great post!";

  return getDefaultMessage(item, target).trim() || fallbackMessage;
}

function formatTargetLabel(item: ActionCampaignFeedItem, target?: ActionTarget | null) {
  if (!target) return "";
  if (item.action_kind === "x_dm") return `@${trimAt(target.target_key)}`;
  return getReplyTweetId(target);
}

function getTargetHref(item: ActionCampaignFeedItem, target?: ActionTarget | null) {
  if (!target) return null;

  if (item.action_kind === "x_dm") {
    const handle = trimAt(target.target_key);
    return handle ? `https://x.com/${encodeURIComponent(handle)}` : null;
  }

  const tweetId = getReplyTweetId(target);
  return tweetId ? `https://x.com/i/status/${encodeURIComponent(tweetId)}` : null;
}

function formatDate(rawDate?: string | null) {
  if (!rawDate) return null;
  const date = new Date(rawDate);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function formatRewardPerAction(value?: number | null) {
  if (value == null || Number.isNaN(value)) return "reward";
  const abs = Math.abs(value);
  const precision = abs < 0.01 ? 6 : abs < 1 ? 4 : 2;
  const normalized = value.toFixed(precision).replace(/\.?0+$/, "");
  return `${normalized} USDC`;
}

function findFirstRecordString(record: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = readRecordString(record, key).trim();
    if (value) return value;
  }

  return "";
}

function getDmPrimaryTarget(item: ActionCampaignFeedItem) {
  if (item.active_reservation) return item.active_reservation;
  if (!Array.isArray(item.preview_targets) || item.preview_targets.length === 0) {
    return null;
  }

  return item.preview_targets[0] ?? null;
}

function getTargetProfileImage(target?: ActionTarget | null) {
  const payload = getRecord(target?.target_payload);
  const profileImageUrl = getBestProfileImageUrl(
    findFirstRecordString(payload, [
      "profile_image_url",
      "profileImageUrl",
      "avatar_url",
      "avatarUrl",
      "target_profile_image_url",
      "targetProfileImageUrl",
    ])
  );

  if (profileImageUrl) return profileImageUrl;
  return getGeneratedAvatarImage(trimAt(target?.target_key) || getTargetDisplayName(target));
}

function getDmTaskMessagePreview(item: ActionCampaignFeedItem, target?: ActionTarget | null) {
  return (
    getDefaultMessage(item, target).trim() ||
    getComposerMessage(item, target).trim()
  );
}

function getDmTaskActionLabel(targetLabel: string) {
  const trimmedLabel = targetLabel.trim();
  if (!trimmedLabel) return "DM target";
  return `DM ${trimmedLabel}`;
}

function getDmTaskAccountLabel(target?: ActionTarget | null) {
  const handle = trimAt(target?.target_key);
  const handleLabel = handle ? `@${handle}` : "";
  if (handleLabel) return handleLabel;
  const displayName = getTargetDisplayName(target).trim();
  return displayName || "Participant";
}

function getTargetDisplayName(target?: ActionTarget | null) {
  const payload = getRecord(target?.target_payload);
  return findFirstRecordString(payload, [
    "display_name",
    "displayName",
    "name",
    "profile_name",
    "profileName",
    "twitter_name",
    "twitterName",
  ]);
}

function formatPreviewTargetSummary(item: ActionCampaignFeedItem, targets: ActionTarget[]) {
  const labels = targets
    .map((target) => formatTargetLabel(item, target))
    .filter(Boolean);

  if (labels.length === 0) {
    return item.action_kind === "x_dm" ? "next target" : "next tweet";
  }

  if (labels.length === 1) return labels[0];
  if (labels.length === 2) return `${labels[0]} or ${labels[1]}`;
  return `${labels[0]}, ${labels[1]}, or ${labels[2]}`;
}

const SCHEDULED_JOBS_STORAGE_KEY = "dopamyn.dm-scheduled-jobs";
const SCHEDULED_HANDLES_STORAGE_KEY = "dopamyn.dm-scheduled-handles";
const SCHEDULED_TIMESTAMPS_STORAGE_KEY = "dopamyn.dm-scheduled-timestamps";
const SCHEDULED_JOB_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function loadScheduledJobIds(): Record<string, string> {
  try {
    const raw = localStorage.getItem(SCHEDULED_JOBS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}

function loadScheduledJobHandles(): Record<string, string[]> {
  try {
    const raw = localStorage.getItem(SCHEDULED_HANDLES_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}

function loadScheduledTimestamps(): Record<string, number> {
  try {
    const raw = localStorage.getItem(SCHEDULED_TIMESTAMPS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}

function persistScheduledJobIds(ids: Record<string, string>) {
  try { localStorage.setItem(SCHEDULED_JOBS_STORAGE_KEY, JSON.stringify(ids)); } catch { }
}

function persistScheduledJobHandles(handles: Record<string, string[]>) {
  try { localStorage.setItem(SCHEDULED_HANDLES_STORAGE_KEY, JSON.stringify(handles)); } catch { }
}

function persistScheduledTimestamps(timestamps: Record<string, number>) {
  try { localStorage.setItem(SCHEDULED_TIMESTAMPS_STORAGE_KEY, JSON.stringify(timestamps)); } catch { }
}

/** Remove scheduled job entries older than 7 days from all storage maps. */
function cleanupStaleScheduledJobs() {
  const now = Date.now();
  const timestamps = loadScheduledTimestamps();
  const staleQuestIds = Object.entries(timestamps)
    .filter(([, ts]) => now - ts > SCHEDULED_JOB_MAX_AGE_MS)
    .map(([questId]) => questId);

  if (staleQuestIds.length === 0) return { jobs: loadScheduledJobIds(), handles: loadScheduledJobHandles() };

  const jobs = loadScheduledJobIds();
  const handles = loadScheduledJobHandles();
  for (const questId of staleQuestIds) {
    delete jobs[questId];
    delete handles[questId];
    delete timestamps[questId];
  }
  persistScheduledJobIds(jobs);
  persistScheduledJobHandles(handles);
  persistScheduledTimestamps(timestamps);
  return { jobs, handles };
}

function getDmCampaignGroupKey(item: ActionCampaignFeedItem) {
  const parentKey = item.parent_quest_id || item.quest_id;
  return `${parentKey}:${item.title.trim().toLowerCase()}`;
}

function buildDmCampaignGroups(items: ActionCampaignFeedItem[]) {
  const groups = new Map<string, DmCampaignGroup>();

  for (const item of items) {
    const key = getDmCampaignGroupKey(item);
    const existing = groups.get(key);

    if (existing) {
      existing.items.push(item);
      existing.totalTargetsLeft += item.progress.available_targets;
      existing.totalPendingClaims += item.pending_claims.count;
      continue;
    }

    groups.set(key, {
      key,
      headerItem: item,
      items: [item],
      totalTargetsLeft: item.progress.available_targets,
      totalPendingClaims: item.pending_claims.count,
    });
  }

  return Array.from(groups.values());
}

function actionTargetsMatch(a: ActionTarget | null | undefined, b: ActionTarget | null | undefined) {
  if (!a || !b) return false;
  if (a.target_id > 0 && b.target_id > 0 && a.target_id === b.target_id) return true;
  return (
    normalizeHandle(a.target_key) !== "" &&
    normalizeHandle(a.target_key) === normalizeHandle(b.target_key)
  );
}

/**
 * Union of reservation + preview_targets for every feed row in the group with this quest_id
 * (matches what the Schedule-all modal can list). Optionally pad with placeholder targets up to
 * padToCount so multi-target campaigns render one row per slot before scheduling.
 */
function collectGroupDmPreviewTargets(
  group: DmCampaignGroup,
  questId: string,
  options?: { padToCount?: number }
): ActionTarget[] {
  const seen = new Set<string>();
  const out: ActionTarget[] = [];
  const add = (t: ActionTarget | null | undefined) => {
    if (!t) return;
    const key = `${t.target_id}:${normalizeHandle(t.target_key)}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push(t);
  };

  for (const item of group.items) {
    if (item.quest_id !== questId) continue;
    if (item.active_reservation) add(item.active_reservation);
    for (const t of item.preview_targets ?? []) add(t);
  }

  const first = group.items.find((i) => i.quest_id === questId);
  if (out.length === 0 && first) add(getDmPrimaryTarget(first));

  const padTo = options?.padToCount;
  if (padTo != null && padTo > out.length) {
    let i = 0;
    while (out.length < padTo) {
      out.push({
        target_id: -10_000 - i,
        target_key: `${DM_PLACEHOLDER_HANDLE_PREFIX}${questId}:pre:${i}`,
        target_payload: {},
      });
      i += 1;
    }
  }

  return out;
}

function findFeedItemForTarget(
  group: DmCampaignGroup,
  questId: string,
  target: ActionTarget
): ActionCampaignFeedItem | null {
  for (const item of group.items) {
    if (item.quest_id !== questId) continue;
    if (item.active_reservation && actionTargetsMatch(item.active_reservation, target)) return item;
    for (const p of item.preview_targets ?? []) {
      if (actionTargetsMatch(p, target)) return item;
    }
  }
  return group.items.find((i) => i.quest_id === questId) ?? null;
}

/** Sum of `reward_per_action` for each task row currently listed in the group (matches row render paths). */
function computeDmGroupListedRewardUsd(
  group: DmCampaignGroup,
  scheduleAllItem: ActionCampaignFeedItem | null,
  scheduledQuestId: string | null | undefined,
  groupJobId: string | null,
  groupHandles: string[],
  previewTargetsForMatching: ActionTarget[],
  previewRowsPreSchedule: ActionTarget[],
  scheduleExpandSlotCount: number
): number {
  const header = group.headerItem;
  if (scheduleAllItem && groupJobId && groupHandles.length > 0 && scheduledQuestId) {
    let sum = 0;
    for (let idx = 0; idx < groupHandles.length; idx++) {
      const trimmed = trimAt(groupHandles[idx]);
      const target = previewTargetsForMatching.find(
        (t) => normalizeHandle(t.target_key) === normalizeHandle(trimmed)
      );
      const handleIsPlaceholder =
        isDmPlaceholderHandle(trimmed) ||
        (target != null && isDmPlaceholderHandle(trimAt(target.target_key)));
      if (target && !handleIsPlaceholder) {
        const rowItem =
          findFeedItemForTarget(group, scheduleAllItem.quest_id, target) ?? scheduleAllItem;
        sum += Number(rowItem.reward_per_action ?? 0);
      } else {
        sum += Number(header.reward_per_action ?? 0);
      }
    }
    return sum;
  }

  if (
    scheduleAllItem &&
    !groupJobId &&
    scheduleExpandSlotCount > 1 &&
    previewRowsPreSchedule.length > 0
  ) {
    let sum = 0;
    for (const target of previewRowsPreSchedule) {
      const rowItem =
        findFeedItemForTarget(group, scheduleAllItem.quest_id, target) ?? scheduleAllItem;
      sum += Number(rowItem.reward_per_action ?? 0);
    }
    return sum;
  }

  let sum = 0;
  for (const item of group.items) {
    sum += Number(item.reward_per_action ?? 0);
  }
  return sum;
}

function getDmGroupVisibleRowCount(
  group: DmCampaignGroup,
  scheduledJobIds: Record<string, string>,
  scheduledJobHandles: Record<string, string[]>
): number {
  const headerItem = group.headerItem;
  const headerQuestIds = new Set(group.items.map((item) => item.quest_id));
  const scheduleAllItem = headerQuestIds.size === 1 ? headerItem : null;
  const scheduleAllTargets = scheduleAllItem?.progress.available_targets ?? 0;
  const scheduledQuestId = scheduleAllItem?.quest_id;
  const groupJobId = scheduledQuestId ? scheduledJobIds[scheduledQuestId] ?? null : null;
  const groupHandles = scheduledQuestId ? scheduledJobHandles[scheduledQuestId] ?? [] : [];

  const previewTargetsForMatching =
    scheduleAllItem != null
      ? collectGroupDmPreviewTargets(group, scheduleAllItem.quest_id)
      : [];

  const scheduleExpandSlotCount =
    scheduleAllItem != null && !groupJobId
      ? Math.max(scheduleAllTargets, previewTargetsForMatching.length)
      : 0;

  const previewRowsPreSchedule =
    scheduleAllItem != null && !groupJobId && scheduleExpandSlotCount > 1
      ? collectGroupDmPreviewTargets(group, scheduleAllItem.quest_id, {
        padToCount: scheduleExpandSlotCount,
      })
      : [];

  const knownHandleSet = new Set<string>();
  if (scheduleAllItem) {
    for (const t of previewTargetsForMatching) {
      const n = normalizeHandle(t.target_key);
      if (n) knownHandleSet.add(n);
    }
    for (const item of group.items) {
      if (item.quest_id !== scheduleAllItem.quest_id) continue;
      const n = normalizeHandle(getDmPrimaryTarget(item)?.target_key);
      if (n) knownHandleSet.add(n);
    }
  } else {
    for (const item of group.items) {
      const n = normalizeHandle(getDmPrimaryTarget(item)?.target_key);
      if (n) knownHandleSet.add(n);
    }
  }

  const syntheticHandles = groupHandles.filter(
    (h) => !knownHandleSet.has(normalizeHandle(h))
  );

  if (groupJobId && groupHandles.length > 0) {
    return groupHandles.length;
  }
  if (
    scheduleAllItem &&
    !groupJobId &&
    scheduleExpandSlotCount > 1 &&
    previewRowsPreSchedule.length > 0
  ) {
    return previewRowsPreSchedule.length;
  }
  return group.items.length + (groupJobId ? syntheticHandles.length : 0);
}

function getDmGroupVisibleListedRewardUsd(
  group: DmCampaignGroup,
  scheduledJobIds: Record<string, string>,
  scheduledJobHandles: Record<string, string[]>
): number {
  const headerItem = group.headerItem;
  const headerQuestIds = new Set(group.items.map((item) => item.quest_id));
  const scheduleAllItem = headerQuestIds.size === 1 ? headerItem : null;
  const scheduleAllTargets = scheduleAllItem?.progress.available_targets ?? 0;
  const scheduledQuestId = scheduleAllItem?.quest_id;
  const groupJobId = scheduledQuestId ? scheduledJobIds[scheduledQuestId] ?? null : null;
  const groupHandles = scheduledQuestId ? scheduledJobHandles[scheduledQuestId] ?? [] : [];

  const previewTargetsForMatching =
    scheduleAllItem != null
      ? collectGroupDmPreviewTargets(group, scheduleAllItem.quest_id)
      : [];

  const scheduleExpandSlotCount =
    scheduleAllItem != null && !groupJobId
      ? Math.max(scheduleAllTargets, previewTargetsForMatching.length)
      : 0;

  const previewRowsPreSchedule =
    scheduleAllItem != null && !groupJobId && scheduleExpandSlotCount > 1
      ? collectGroupDmPreviewTargets(group, scheduleAllItem.quest_id, {
        padToCount: scheduleExpandSlotCount,
      })
      : [];

  return computeDmGroupListedRewardUsd(
    group,
    scheduleAllItem,
    scheduledQuestId,
    groupJobId,
    groupHandles,
    previewTargetsForMatching,
    previewRowsPreSchedule,
    scheduleExpandSlotCount
  );
}

function aggregateDmQuickTaskPageStats(
  groups: DmCampaignGroup[],
  scheduledJobIds: Record<string, string>,
  scheduledJobHandles: Record<string, string[]>
): { totalTasks: number; visibleRewardUsd: number } {
  let totalTasks = 0;
  let visibleRewardUsd = 0;
  for (const group of groups) {
    totalTasks += getDmGroupVisibleRowCount(group, scheduledJobIds, scheduledJobHandles);
    visibleRewardUsd += getDmGroupVisibleListedRewardUsd(
      group,
      scheduledJobIds,
      scheduledJobHandles
    );
  }

  return { totalTasks, visibleRewardUsd };
}

export function ActionCampaignPage({ actionKind }: ActionCampaignPageProps) {
  const copy = PAGE_COPY[actionKind];
  const [isHowItWorksOpen, setIsHowItWorksOpen] = useState(false);
  const [isHowItWorksReplyOpen, setIsHowItWorksReplyOpen] = useState(false);
  const [isEarningsReportOpen, setIsEarningsReportOpen] = useState(false);
  const [expandedEarningsCampaigns, setExpandedEarningsCampaigns] = useState<Set<string>>(new Set());
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useUser();
  const referralCode = user?.referral_code || null;
  const { data: xdmStatus, isLoading: isXdmStatusLoading } = useXdmStatus();
  const xdmAccounts = Array.isArray(xdmStatus?.accounts) ? xdmStatus.accounts : [];
  const ownXHandle = trimAt(user?.x_handle);
  const ownXAccountLabel = ownXHandle ? `@${ownXHandle}` : "your own X account";
  const hasOwnXHandle = normalizeHandle(user?.x_handle) !== "";
  const ownConnectedAccount =
    !hasOwnXHandle
      ? null
      : xdmAccounts.find((account) => sameHandle(account.x_handle, user?.x_handle)) || null;
  const ownDmAccount = ownConnectedAccount?.dm_connected ? ownConnectedAccount : null;
  const ownNeedsReconnect = Boolean(ownConnectedAccount?.needs_reconnect);
  const ownStatusMessage = String(ownConnectedAccount?.status_message || "").trim();
  const isOwnDmQuotaExhausted =
    ownDmAccount != null && Number(ownDmAccount.daily_remaining || 0) <= 0;
  const ownConnectionState = !hasOwnXHandle
    ? "missing_handle"
    : isXdmStatusLoading
      ? "checking"
      : ownDmAccount
        ? "connected"
        : ownNeedsReconnect
          ? "reconnect"
          : ownConnectedAccount
            ? "scope_missing"
            : "not_connected";
  const ownConnectionToastTitle =
    ownConnectionState === "reconnect"
      ? "Reauthenticate your X account"
      : ownConnectionState === "missing_handle"
        ? "Add your X handle"
        : "Connect your own X account";
  const ownConnectionToastDescription =
    ownConnectionState === "reconnect"
      ? `${ownStatusMessage || `${ownXAccountLabel} needs reauthentication before you can send campaign DMs.`} Other connected X accounts can't be used here.`
      : ownConnectionState === "scope_missing"
        ? `Reconnect ${ownXAccountLabel} and approve DM permissions to send campaign DMs. Other connected X accounts can't be used here.`
        : ownConnectionState === "missing_handle"
          ? "Add your X handle to your Dopamyn profile first, then connect it with DM permissions."
          : `Connect ${ownXAccountLabel} with DM permissions to send campaign DMs. Other connected X accounts can't be used here.`;
  const ownConnectionButtonLabel =
    ownConnectionState === "scope_missing"
      ? "Reconnect with DM access"
      : ownConnectionState === "not_connected"
        ? "Connect account"
        : "Reauthenticate";
  const showOwnConnectionAction =
    hasOwnXHandle &&
    ownConnectionState !== "checking" &&
    ownConnectionState !== "connected";
  const ownConnectionWidgetMessage =
    ownConnectionState === "reconnect"
      ? `Connection expired. Reauthenticate ${ownXAccountLabel}.`
      : ownConnectionState === "scope_missing"
        ? `Reconnect ${ownXAccountLabel} with DM permissions.`
        : ownConnectionState === "missing_handle"
          ? "Add your X handle to your profile first."
          : ownConnectionState === "not_connected"
            ? `Connect ${ownXAccountLabel} to send DMs.`
            : null;
  const ownDailyLimitValue =
    ownDmAccount != null
      ? `${ownDmAccount.daily_remaining}/${ownDmAccount.daily_limit}`
      : null;
  // Temporary polling: after mutations, poll the feed for 30s to catch backend updates
  const [feedPollUntil, setFeedPollUntil] = useState(0);
  const isFeedPollingActive = feedPollUntil > Date.now();

  const {
    data: feed,
    isLoading,
    isRefetching,
    error,
  } = useActionCampaignFeed({
    actionKind,
    limit: 30,
    offset: 0,
    previewTargetsLimit: 50,
    includeClosed: false,
  }, {
    refetchInterval: isFeedPollingActive ? 5000 : false,
  });

  const dmEarningsQuery = useDmActionEarnings(actionKind);
  const dmEarnings = dmEarningsQuery.data;
  const showDmEarningsSkeleton =
    actionKind === "x_dm" && (dmEarningsQuery.isLoading && !dmEarnings);

  const reserveMutation = useReserveNextTarget();
  const unreserveMutation = useUnreserveTarget();
  const executeMutation = useExecuteTargetAction();
  const claimMutation = useClaimAllEarnings();
  const claimQuestMutation = useClaimQuestEarnings();
  const scheduleAllMutation = useScheduleAllTargets();

  const [localReservations, setLocalReservations] = useState<
    Record<string, ActionTarget | null>
  >({});
  const [completedTargetIds, setCompletedTargetIds] = useState<
    Record<string, number | null>
  >({});
  const [draftMessages, setDraftMessages] = useState<Record<string, string>>({});
  const [composerQuestId, setComposerQuestId] = useState<string | null>(null);
  const [scheduledJobIds, setScheduledJobIds] = useState<Record<string, string>>(() => {
    const { jobs } = cleanupStaleScheduledJobs();
    return jobs;
  });
  const [scheduledJobHandles, setScheduledJobHandles] = useState<Record<string, string[]>>(() => {
    const { handles } = cleanupStaleScheduledJobs();
    return handles;
  });
  // Maps "questId:lowercased_handle" → ISO scheduled_time from backend
  const [scheduledTimesMap, setScheduledTimesMap] = useState<Record<string, string>>({});
  const [scheduleAllConfirmQuestId, setScheduleAllConfirmQuestId] = useState<string | null>(null);
  const [scheduleAllModalQuestId, setScheduleAllModalQuestId] = useState<string | null>(null);
  const [scheduleAllModalMessage, setScheduleAllModalMessage] = useState("");
  const [scheduleAllExcludedIds, setScheduleAllExcludedIds] = useState<Set<number>>(new Set());
  const [collapsedCampaignGroups, setCollapsedCampaignGroups] = useState<
    Record<string, boolean>
  >({});
  const [dmQuickTasksSortKey, setDmQuickTasksSortKey] = useState("default");

  // Watch the first active scheduled job at page level to detect completion
  const activeScheduledJobId = useMemo(() => {
    const ids = Object.values(scheduledJobIds);
    return ids.length > 0 ? ids[0] : null;
  }, [scheduledJobIds]);
  const { data: watchedJob } = useXdmJob(activeScheduledJobId);
  const watchedJobPrevStatusRef = useRef<string | null>(null);

  useEffect(() => {
    const currentStatus = watchedJob?.status ?? null;
    const prevStatus = watchedJobPrevStatusRef.current;
    watchedJobPrevStatusRef.current = currentStatus;

    // Detect transition to completed/failed → invalidate feed + earnings
    if (
      currentStatus &&
      (currentStatus === "completed" || currentStatus === "failed") &&
      prevStatus &&
      prevStatus !== "completed" &&
      prevStatus !== "failed"
    ) {
      setFeedPollUntil(Date.now() + 30_000);
      void queryClient.invalidateQueries({ queryKey: ["action-campaigns", "feed"] });
      void queryClient.invalidateQueries({ queryKey: ["dm-action-earnings"] });
      void queryClient.invalidateQueries({ queryKey: ["xdm", "status"] });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watchedJob?.status, queryClient]);

  useEffect(() => { persistScheduledJobIds(scheduledJobIds); }, [scheduledJobIds]);
  useEffect(() => { persistScheduledJobHandles(scheduledJobHandles); }, [scheduledJobHandles]);

  // Sync backend-reported scheduled bulk jobs into local state so the
  // progress view shows even without localStorage data.
  useEffect(() => {
    const items = feed?.items;
    if (!items) return;
    const backendJobs: Record<string, string> = {};
    for (const item of items) {
      if (item.scheduled_job_id) {
        backendJobs[item.quest_id] = item.scheduled_job_id;
      }
    }
    if (Object.keys(backendJobs).length === 0) return;
    setScheduledJobIds((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const [qid, jid] of Object.entries(backendJobs)) {
        if (next[qid] !== jid) {
          next[qid] = jid;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
    // Populate handles from backend scheduled_handles (authoritative)
    // or fall back to preview_targets
    setScheduledJobHandles((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const item of items) {
        if (!item.scheduled_job_id) continue;
        // Backend provides the full recipient list from xdm_messages
        const backendHandles = item.scheduled_handles;
        if (Array.isArray(backendHandles) && backendHandles.length > 0) {
          const cleaned = backendHandles
            .map((h) => trimAt(h))
            .filter(Boolean);
          if (cleaned.length > 0) {
            // Always update with backend data (it's authoritative)
            if (JSON.stringify(next[item.quest_id]) !== JSON.stringify(cleaned)) {
              next[item.quest_id] = cleaned;
              changed = true;
            }
            continue;
          }
        }
        // Fallback: use preview_targets if no backend handles
        if (next[item.quest_id]?.length) continue;
        const handles = (item.preview_targets ?? [])
          .map((t) => trimAt(t.target_key))
          .filter((h) => h && !isDmPlaceholderHandle(h));
        if (handles.length > 0) {
          next[item.quest_id] = handles;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
    // Build per-handle scheduled_time lookup
    const times: Record<string, string> = {};
    for (const item of items) {
      if (!item.scheduled_messages) continue;
      for (const msg of item.scheduled_messages) {
        if (msg.handle && msg.scheduled_time) {
          times[`${item.quest_id}:${msg.handle.toLowerCase()}`] = msg.scheduled_time;
        }
      }
    }
    if (Object.keys(times).length > 0) {
      setScheduledTimesMap((prev) => {
        const next = { ...prev, ...times };
        return JSON.stringify(next) !== JSON.stringify(prev) ? next : prev;
      });
    }
  }, [feed?.items]);

  // Clean up completed jobs from localStorage when the backend no longer
  // reports a scheduled_job_id for a quest we have locally.
  useEffect(() => {
    const items = feed?.items;
    if (!items || items.length === 0) return;
    const backendActiveJobQuestIds = new Set(
      items.filter((i) => i.scheduled_job_id).map((i) => i.quest_id)
    );
    const feedQuestIds = new Set(items.map((i) => i.quest_id));
    const localQuestIds = Object.keys(scheduledJobIds);
    const completedQuestIds = localQuestIds.filter(
      (qid) => feedQuestIds.has(qid) && !backendActiveJobQuestIds.has(qid)
    );
    if (completedQuestIds.length === 0) return;

    setScheduledJobIds((prev) => {
      const next = { ...prev };
      for (const qid of completedQuestIds) delete next[qid];
      return next;
    });
    setScheduledJobHandles((prev) => {
      const next = { ...prev };
      for (const qid of completedQuestIds) delete next[qid];
      return next;
    });
    // Clean timestamps
    const timestamps = loadScheduledTimestamps();
    let tsChanged = false;
    for (const qid of completedQuestIds) {
      if (qid in timestamps) { delete timestamps[qid]; tsChanged = true; }
    }
    if (tsChanged) persistScheduledTimestamps(timestamps);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feed?.items]);

  const campaigns = feed?.items;
  const mergedCampaigns = useMemo(() => {
    const sourceCampaigns = campaigns ?? [];
    return sourceCampaigns.map((item) => ({
      ...item,
      active_reservation: (() => {
        const localReservation =
          localReservations[item.quest_id] === undefined
            ? item.active_reservation
            : localReservations[item.quest_id];
        const completedTargetId = completedTargetIds[item.quest_id];
        if (
          completedTargetId != null &&
          localReservation?.target_id === completedTargetId
        ) {
          return null;
        }
        return localReservation;
      })(),
      preview_targets: Array.isArray(item.preview_targets)
        ? item.preview_targets.filter(
          (target) => target.target_id !== completedTargetIds[item.quest_id]
        )
        : [],
    }));
  }, [campaigns, completedTargetIds, localReservations]);
  const dmCampaignGroups = useMemo(
    () => buildDmCampaignGroups(mergedCampaigns),
    [mergedCampaigns]
  );
  const scheduledDmProgressItems = useMemo(() => {
    const seenQuestIds = new Set<string>();

    return mergedCampaigns.flatMap((item) => {
      const jobId = scheduledJobIds[item.quest_id];
      if (!jobId || seenQuestIds.has(item.quest_id)) {
        return [];
      }

      seenQuestIds.add(item.quest_id);
      return [
        {
          questId: item.quest_id,
          title: item.title,
          jobId,
          handles: scheduledJobHandles[item.quest_id] ?? [],
        },
      ];
    });
  }, [mergedCampaigns, scheduledJobHandles, scheduledJobIds]);

  const dmQuickTasksPageSummary = useMemo(() => {
    if (actionKind !== "x_dm") return null;
    return aggregateDmQuickTaskPageStats(dmCampaignGroups, scheduledJobIds, scheduledJobHandles);
  }, [actionKind, dmCampaignGroups, scheduledJobHandles, scheduledJobIds]);

  const sortedDmCampaignGroups = useMemo(() => {
    if (actionKind !== "x_dm") return dmCampaignGroups;
    const rows = [...dmCampaignGroups];
    const reward = (g: DmCampaignGroup) => Number(g.headerItem.reward_per_action ?? 0);
    const titleKey = (g: DmCampaignGroup) => g.headerItem.title.trim().toLowerCase();
    const taskCount = (g: DmCampaignGroup) =>
      getDmGroupVisibleRowCount(g, scheduledJobIds, scheduledJobHandles);

    switch (dmQuickTasksSortKey) {
      case "campaign_az":
        rows.sort((a, b) => titleKey(a).localeCompare(titleKey(b)));
        break;
      case "campaign_za":
        rows.sort((a, b) => titleKey(b).localeCompare(titleKey(a)));
        break;
      case "reward_high":
        rows.sort((a, b) => reward(b) - reward(a));
        break;
      case "reward_low":
        rows.sort((a, b) => reward(a) - reward(b));
        break;
      case "tasks_high":
        rows.sort((a, b) => taskCount(b) - taskCount(a));
        break;
      default:
        break;
    }
    return rows;
  }, [
    actionKind,
    dmCampaignGroups,
    dmQuickTasksSortKey,
    scheduledJobHandles,
    scheduledJobIds,
  ]);

  const handleReserve = async (
    item: ActionCampaignFeedItem,
    options: { preferredTargetKey?: string; silent?: boolean } = {}
  ) => {
    if (reserveMutation.isPending) return null;
    try {
      const result = await reserveMutation.mutateAsync({
        questId: item.quest_id,
        preferredTargetKey: options.preferredTargetKey,
      });
      if (!result.target) {
        toast({
          title: "No targets available",
          description:
            "No unassigned targets are available right now. Please try again shortly.",
        });
        return null;
      }

      setLocalReservations((prev) => ({
        ...prev,
        [item.quest_id]: result.target,
      }));
      setCompletedTargetIds((prev) => ({
        ...prev,
        [item.quest_id]: null,
      }));

      setDraftMessages((prev) => ({
        ...prev,
        [item.quest_id]:
          prev[item.quest_id] || getDefaultMessage(item, result.target),
      }));

      if (!options.silent) {
        toast({
          title: "Target reserved",
          description: `Reserved ${formatTargetLabel(item, result.target)} for you.`,
        });
      }

      return result.target;
    } catch (reserveError: unknown) {
      toast({
        title: "Failed to reserve target",
        description:
          reserveError instanceof Error
            ? reserveError.message
            : "Could not reserve target.",
        variant: "destructive",
      });
      return null;
    }
  };

  const handleUnreserve = async (item: ActionCampaignFeedItem) => {
    if (unreserveMutation.isPending) return;
    try {
      await unreserveMutation.mutateAsync(item.quest_id);
      setLocalReservations((prev) => ({ ...prev, [item.quest_id]: null }));
    } catch (err: unknown) {
      toast({
        title: "Failed to unreserve",
        description:
          err instanceof Error ? err.message : "Could not release the reservation.",
        variant: "destructive",
      });
    }
  };

  const handleScheduleAll = async (
    item: ActionCampaignFeedItem,
    messageText: string,
    handles: string[] = []
  ) => {
    if (scheduleAllMutation.isPending) return;
    if (!ownDmAccount) {
      toast({
        title: "Connect your X account",
        description: "You need a connected X account with DM permissions to schedule DMs.",
        variant: "destructive",
      });
      return;
    }

    try {
      const result = await scheduleAllMutation.mutateAsync({
        questId: item.quest_id,
        senderXId: ownDmAccount.x_id,
        timeGapSeconds: 300,
        messageText,
      });

      setScheduleAllModalQuestId(null);
      setFeedPollUntil(Date.now() + 30_000);
      setScheduledJobIds((prev) => ({ ...prev, [item.quest_id]: result.job_id }));
      // Record timestamp for stale job cleanup
      const timestamps = loadScheduledTimestamps();
      timestamps[item.quest_id] = Date.now();
      persistScheduledTimestamps(timestamps);
      const mergedHandles = buildScheduledRecipientHandles(
        item.quest_id,
        result.scheduled_count,
        handles,
        result.recipient_handles,
        mergedCampaigns
      );
      if (mergedHandles.length > 0) {
        setScheduledJobHandles((prev) => ({ ...prev, [item.quest_id]: mergedHandles }));
      }

      toast({
        title: `${result.scheduled_count} DM${result.scheduled_count !== 1 ? "s" : ""} queued — watch the progress!`,
        description: "Each row updates as your batch sends, ~5 minutes apart.",
      });
    } catch (scheduleError: unknown) {
      toast({
        title: "Failed to schedule DMs",
        description:
          scheduleError instanceof Error
            ? scheduleError.message
            : "Could not schedule DMs.",
        variant: "destructive",
      });
    }
  };

  const openScheduleAllModal = (item: ActionCampaignFeedItem) => {
    const campaignUrl = getCampaignUrl(item, referralCode);
    setScheduleAllModalMessage(
      ensureCampaignUrl(
        getDefaultMessage(item),
        campaignUrl
      )
    );
    setScheduleAllExcludedIds(new Set());
    setScheduleAllModalQuestId(item.quest_id);
  };

  const handleOpenComposer = (
    item: ActionCampaignFeedItem,
    target: ActionTarget | null
  ) => {
    const campaignUrl = getCampaignUrl(item, referralCode);
    setDraftMessages((prev) => ({
      ...prev,
      [item.quest_id]: ensureCampaignUrl(
        prev[item.quest_id] || getComposerMessage(item, target),
        campaignUrl
      ),
    }));
    setComposerQuestId(item.quest_id);
  };

  const handleStartDmTask = async (
    item: ActionCampaignFeedItem,
    preferredTargetKey?: string
  ) => {
    const target =
      localReservations[item.quest_id] === undefined
        ? item.active_reservation || null
        : localReservations[item.quest_id];

    if (target) {
      handleOpenComposer(item, target);
      return;
    }

    const reservedTarget = await handleReserve(item, {
      preferredTargetKey,
      silent: true,
    });
    if (reservedTarget) {
      handleOpenComposer(item, reservedTarget);
    }
  };

  const executeAction = async (
    item: ActionCampaignFeedItem,
    target: ActionTarget,
    messageTextOverride?: string
  ) => {
    if (executeMutation.isPending) return;
    if (!target?.target_id) {
      toast({
        title: "Reserve target first",
        description: "Reserve a target before sending this action.",
        variant: "destructive",
      });
      return;
    }

    const messageText =
      messageTextOverride?.trim() ||
      (
        draftMessages[item.quest_id] || getComposerMessage(item, target)
      ).trim();

    if (item.action_kind === "x_dm") {
      if (!ownDmAccount) {
        toast({
          title: ownConnectionToastTitle,
          description: ownConnectionToastDescription,
          variant: "destructive",
        });
        return;
      }

      if (isOwnDmQuotaExhausted) {
        toast({
          title: "Daily DM limit reached",
          description: `@${trimAt(ownDmAccount.x_handle)} has no DM sends remaining today.`,
          variant: "destructive",
        });
        return;
      }
    }

    try {
      const targetTweetId =
        item.action_kind === "x_reply" ? getReplyTweetId(target) : undefined;

      const result = await executeMutation.mutateAsync({
        questId: item.quest_id,
        targetId: target.target_id,
        messageText,
        senderXId: item.action_kind === "x_dm" && ownDmAccount ? ownDmAccount.x_id : undefined,
        targetTweetId: targetTweetId || undefined,
        idempotencyKey: `${item.quest_id}:${target.target_id}:${crypto.randomUUID()}`,
        targetHandle: trimAt(target.target_key),
      });

      setComposerQuestId(null);
      setFeedPollUntil(Date.now() + 30_000);
      setLocalReservations((prev) => ({
        ...prev,
        [item.quest_id]: null,
      }));
      setCompletedTargetIds((prev) => ({
        ...prev,
        [item.quest_id]: target.target_id,
      }));
      // Delay XDM status refresh so backend has time to process the DM
      if (item.action_kind === "x_dm") {
        setTimeout(() => {
          void queryClient.invalidateQueries({ queryKey: ["xdm", "status"] });
        }, 2000);
      }

      const pointsSuffix =
        result?.dope_points_earned && result.dope_points_earned > 0
          ? ` +${result.dope_points_earned} DOPE earned.`
          : "";
      toast({
        title: "Action completed",
        description:
          item.action_kind === "x_dm"
            ? `DM sent successfully.${pointsSuffix} USDC reward triggered instantly.`
            : `Reply posted successfully.${pointsSuffix} Reward is queued as pending claim.`,
      });
    } catch (executeError: unknown) {
      if (item.action_kind === "x_dm") {
        await queryClient.invalidateQueries({ queryKey: ["xdm", "status"] });
      }
      toast({
        title: "Action failed",
        description:
          executeError instanceof Error
            ? executeError.message
            : "Could not execute this action. Please retry.",
        variant: "destructive",
      });
    }
  };

  const handleExecute = async (item: ActionCampaignFeedItem) => {
    const target =
      localReservations[item.quest_id] === undefined
        ? item.active_reservation
        : localReservations[item.quest_id];

    if (item.action_kind === "x_dm") {
      if (!ownDmAccount) {
        toast({
          title: ownConnectionToastTitle,
          description: ownConnectionToastDescription,
          variant: "destructive",
        });
        return;
      }

      if (isOwnDmQuotaExhausted) {
        toast({
          title: "Daily DM limit reached",
          description: `@${trimAt(ownDmAccount.x_handle)} has no DM sends remaining today.`,
          variant: "destructive",
        });
        return;
      }

      handleOpenComposer(item, target || null);
      return;
    }

    if (!target) {
      toast({
        title: "Reserve target first",
        description: "Reserve a target before sending this action.",
        variant: "destructive",
      });
      return;
    }

    await executeAction(item, target);
  };

  const composerItem = useMemo(() => {
    if (!composerQuestId) return null;
    return (
      mergedCampaigns.find((item) => item.quest_id === composerQuestId) || null
    );
  }, [composerQuestId, mergedCampaigns]);

  const composerTarget =
    composerItem == null
      ? null
      : localReservations[composerItem.quest_id] === undefined
        ? composerItem.active_reservation || null
        : localReservations[composerItem.quest_id];

  const composerCampaignUrl = composerItem ? getCampaignUrl(composerItem, referralCode) : "";
  const composerTargetLabel = composerItem
    ? formatTargetLabel(composerItem, composerTarget)
    : "";
  const composerTargetAvatarUrl = composerItem
    ? getTargetProfileImage(composerTarget)
    : "";
  const composerRewardCopy = composerItem
    ? formatRewardPerAction(composerItem.reward_per_action)
    : "";
  const composerMessage = composerItem
    ? draftMessages[composerItem.quest_id] || ""
    : "";

  const handleComposerSubmit = async () => {
    if (!composerItem || !composerTarget) return;
    const messageText = ensureCampaignUrl(composerMessage, composerCampaignUrl);

    setDraftMessages((prev) => ({
      ...prev,
      [composerItem.quest_id]: messageText,
    }));

    await executeAction(composerItem, composerTarget, messageText);
  };

  const handleClaimAll = async () => {
    if (claimMutation.isPending) return;
    try {
      const result = await claimMutation.mutateAsync();
      setFeedPollUntil(Date.now() + 30_000);
      const claimedCount = Number(
        result?.claimed_group_count ?? result?.claimed_groups?.length ?? 0
      );
      const skippedCount = Number(
        result?.skipped_group_count ?? result?.skipped_groups?.length ?? 0
      );

      toast({
        title: "Claim processed",
        description: `Claimed ${claimedCount} group(s), skipped ${skippedCount}.`,
      });
    } catch (claimError: unknown) {
      toast({
        title: "Claim failed",
        description:
          claimError instanceof Error
            ? claimError.message
            : "Could not process claim.",
        variant: "destructive",
      });
    }
  };

  const handleClaimQuest = async (questIds: string[]) => {
    if (claimQuestMutation.isPending) return;
    try {
      const result = await claimQuestMutation.mutateAsync(questIds);
      setFeedPollUntil(Date.now() + 30_000);
      const claimedCount = Number(
        result?.claimed_group_count ?? result?.claimed_groups?.length ?? 0
      );

      toast({
        title: "Claim processed",
        description: `Claimed ${claimedCount} reward(s) for this campaign.`,
      });
    } catch (claimError: unknown) {
      toast({
        title: "Claim failed",
        description:
          claimError instanceof Error
            ? claimError.message
            : "Could not process claim.",
        variant: "destructive",
      });
    }
  };

  const toggleCampaignGroup = (groupKey: string) => {
    setCollapsedCampaignGroups((prev) => ({
      ...prev,
      [groupKey]: prev[groupKey] !== true,
    }));
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <PageHeader
        title={
          actionKind === "x_dm" ? (
            <span className="flex items-center gap-2.5">
              <PageHeaderIconChip iconSrc="/icons/dopamyn-sidebar-03.svg" />
              {copy.title}
            </span>
          ) : actionKind === "x_reply" ? (
            <span className="flex items-center gap-2.5">
              <PageHeaderIconChip
                iconSrc="/icons/dopamyn-sidebar-04.svg"
                className="bg-red/10 text-red"
              />
              {copy.title}
            </span>
          ) : (
            copy.title
          )
        }
        description={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {copy.description}
            {(actionKind === "x_dm" || actionKind === "x_reply") && (
              <button
                type="button"
                onClick={() =>
                  actionKind === "x_dm"
                    ? setIsHowItWorksOpen(true)
                    : setIsHowItWorksReplyOpen(true)
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-red hover:underline underline-offset-2"
              >
                <InfoIcon className="h-3.5 w-3.5" />
                How it works
              </button>
            )}
          </span>
        }
        size="md"
        className="mb-6 sm:items-center"
        action={
          actionKind === "x_dm" ? (
            <div className="w-full md:w-auto md:shrink-0">
              {ownDailyLimitValue ? (
                <div className="flex flex-col items-end gap-1 text-right">
                  <p className="text-[13px] font-body font-medium leading-4 text-secondary-text">
                    Remaining DMs
                  </p>
                  <p className="text-[16px] font-body leading-5 text-primary-text">
                    {ownDailyLimitValue}
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-3 rounded-full border border-subtle-border bg-primary-card px-4 py-3 md:justify-end">
                    <div className="min-w-0">
                      {ownConnectionState === "checking" ? (
                        <p className="flex items-center gap-1 text-sm text-secondary-text">
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Checking DM quota
                        </p>
                      ) : (
                        <p className="text-sm text-secondary-text">
                          {ownConnectionWidgetMessage || "Connect your X account to send DMs."}
                        </p>
                      )}
                    </div>
                    {showOwnConnectionAction ? (
                      <ConnectDmButton
                        showConnectAnother={false}
                        showStatusBadge={false}
                        size="sm"
                        statusOverride={{
                          dm_connected: false,
                          needs_reconnect: ownConnectionState === "reconnect",
                        }}
                        connectLabel={ownConnectionButtonLabel}
                        reconnectLabel="Reconnect"
                        connectedButtonLabel="Reconnect"
                      />
                    ) : null}
                  </div>
                  {ownConnectionWidgetMessage ? (
                    <p
                      className={`mt-2 text-xs md:text-right ${ownConnectionState === "reconnect" ? "text-red" : "text-secondary-text"
                        }`}
                    >
                      {ownConnectionWidgetMessage}
                    </p>
                  ) : null}
                </>
              )}
            </div>
          ) : actionKind === "x_reply" ? (
            <div className="w-full md:w-auto md:shrink-0">
              <div className="flex flex-col items-end gap-1 text-right">
                <p className="text-[13px] font-body font-medium leading-4 text-secondary-text">
                  Remaining replies
                </p>
                <p className="text-[16px] font-body leading-5 text-primary-text">8 / 12</p>
              </div>
            </div>
          ) : null
        }
      />

      {actionKind === "x_dm" && (
        <div
          data-testid="dm-earnings-card"
          aria-busy={showDmEarningsSkeleton ? true : undefined}
          className="rounded-2xl border border-subtle-border bg-floating-surface-soft-bg p-4 shadow-[0_10px_30px_rgba(25,28,29,0.05),0_2px_8px_rgba(25,28,29,0.04)] dark:shadow-[0_20px_48px_rgba(0,0,0,0.42),0_2px_10px_rgba(0,0,0,0.28),inset_0_1px_0_rgba(255,255,255,0.04)]"
        >
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-primary-text">Your DM Earnings</p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={showDmEarningsSkeleton}
              onClick={() => {
                setExpandedEarningsCampaigns(new Set());
                setIsEarningsReportOpen(true);
              }}
              className="h-7 rounded-full px-3 text-xs font-medium"
            >
              Detailed Earning Report
            </Button>
          </div>
          <div className="mt-3 flex flex-wrap gap-6">
            <div>
              <p className="text-xs text-secondary-text">Total Earned</p>
              {showDmEarningsSkeleton ? (
                <Skeleton className="mt-1 h-6 w-20" />
              ) : (
                <p className="text-lg font-semibold text-primary-text">
                  {formatRewardPerAction(dmEarnings?.total_earned_usd ?? 0)}
                </p>
              )}
            </div>
            <div>
              <p className="text-xs text-secondary-text">Pending</p>
              {showDmEarningsSkeleton ? (
                <Skeleton className="mt-1 h-6 w-16" />
              ) : (
                <p
                  className={cn(
                    "text-lg font-semibold",
                    (dmEarnings?.total_pending_usd ?? 0) > 0 ? "text-red" : "text-primary-text",
                  )}
                >
                  {formatRewardPerAction(dmEarnings?.total_pending_usd ?? 0)}
                </p>
              )}
            </div>
            <div>
              <p className="text-xs text-secondary-text">Claimed</p>
              {showDmEarningsSkeleton ? (
                <Skeleton className="mt-1 h-6 w-16" />
              ) : (
                <p
                  className={cn(
                    "text-lg font-semibold",
                    (dmEarnings?.total_claimed_usd ?? 0) > 0 ? "text-green-600" : "text-primary-text",
                  )}
                >
                  {formatRewardPerAction(dmEarnings?.total_claimed_usd ?? 0)}
                </p>
              )}
            </div>
            <div>
              <p className="text-xs text-secondary-text">Campaigns</p>
              {showDmEarningsSkeleton ? (
                <Skeleton className="mt-1 h-6 w-10" />
              ) : (
                <p className="text-lg font-semibold text-primary-text">
                  {dmEarnings?.total_campaigns ?? 0}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {actionKind === "x_dm" &&
        !isLoading &&
        !error &&
        mergedCampaigns.length > 0 &&
        dmQuickTasksPageSummary ? (
        <div
          className="flex flex-wrap items-center gap-2"
          aria-label="Quick DM tasks summary"
        >
          <div
            className="inline-flex min-h-8 items-center gap-3 !text-[13px] !font-normal text-secondary-text"
            style={{ fontSize: 13, fontWeight: 400, lineHeight: "18px" }}
          >
            <TableSummaryMetric
              value={dmQuickTasksPageSummary.totalTasks.toLocaleString()}
              label="tasks available"
            />
            <span className="text-tertiary-text">&bull;</span>
            <span className="text-[13px] font-normal text-secondary-text">
              <span className="font-semibold text-secondary-text">
                {formatRewardPerAction(dmQuickTasksPageSummary.visibleRewardUsd)}
              </span>{" "}
              waiting to be claimed
            </span>
          </div>
          <div className="min-w-4 flex-1" />
          <div className="flex items-center gap-2">
            {(() => {
              const totalPendingClaims = mergedCampaigns.reduce(
                (sum, item) =>
                  item.quest_completion.claim_open && item.pending_claims.count > 0
                    ? sum + item.pending_claims.count
                    : sum,
                0
              );
              const totalClaimableUsd = mergedCampaigns.reduce(
                (sum, item) =>
                  item.quest_completion.claim_open && item.pending_claims.count > 0
                    ? sum + item.pending_claims.usd_value
                    : sum,
                0
              );
              if (totalPendingClaims <= 0) return null;
              return (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={handleClaimAll}
                  disabled={claimMutation.isPending || claimQuestMutation.isPending}
                  className="h-8 shrink-0 rounded-full px-3 text-xs font-semibold leading-none gap-1.5"
                >
                  {claimMutation.isPending ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : null}
                  Claim all {formatRewardPerAction(totalClaimableUsd)}
                </Button>
              );
            })()}
            <Dropdown
              value={dmQuickTasksSortKey}
              onValueChange={setDmQuickTasksSortKey}
              options={DM_QUICK_TASKS_SORT_OPTIONS}
              placeholder="Sort by"
              icon={ArrowUpDown}
              showChevron
              className={DM_QUICK_TASKS_SORT_BUTTON_CLASS}
            />
          </div>
        </div>
      ) : null}

      {actionKind === "x_dm" && ownDmAccount && isOwnDmQuotaExhausted && (
        <div className="rounded-xl border border-red bg-red-bg p-4 text-sm text-red">
          @{trimAt(ownDmAccount.x_handle)} has reached the daily DM limit, so DM actions are temporarily paused until the quota resets.
        </div>
      )}

      <CampaignErrorBoundary>
        {isLoading ? (
          <div className="flex items-center gap-2 rounded-xl border border-subtle-border bg-primary-card p-6 text-sm text-secondary-text">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading action campaigns...
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red bg-red-bg p-4 text-sm text-red">
            {(error as Error).message || "Failed to load action campaigns."}
          </div>
        ) : mergedCampaigns.length === 0 ? (
          actionKind === "x_reply" ? (
            <ReplyGuyTasksDemo />
          ) : (
            <div className="rounded-xl border border-subtle-border bg-primary-card p-8 text-center">
              <p className="text-sm text-secondary-text">
                No eligible DM actions right now.
              </p>
            </div>
          )
        ) : actionKind === "x_dm" ? (
          <div aria-label="Quick DM campaign groups" className="space-y-4">
            {sortedDmCampaignGroups.map((group) => {
              const headerItem = group.headerItem;
              const isCollapsed = collapsedCampaignGroups[group.key] === true;
              const headerQuestIds = new Set(group.items.map((item) => item.quest_id));
              const scheduleAllItem = headerQuestIds.size === 1 ? headerItem : null;
              const scheduleAllTargets = scheduleAllItem?.progress.available_targets ?? 0;
              const scheduleAllReserved = Boolean(scheduleAllItem?.active_reservation);
              const scheduleAllLimitReached = scheduleAllItem
                ? hasReachedActionLimit(scheduleAllItem.progress)
                : false;
              const hasScheduledJob = scheduleAllItem
                ? Boolean(scheduledJobIds[scheduleAllItem.quest_id])
                : false;
              const showScheduleAllButton =
                scheduleAllItem != null &&
                scheduleAllTargets > 1 &&
                !scheduleAllReserved &&
                !scheduleAllLimitReached &&
                !hasScheduledJob &&
                ownDmAccount != null &&
                !isOwnDmQuotaExhausted &&
                scheduleAllItem.eligibility.is_eligible &&
                !scheduleAllItem.quest_completion.claim_open;
              const scheduledQuestId = scheduleAllItem?.quest_id;
              const groupJobId = scheduledQuestId ? scheduledJobIds[scheduledQuestId] ?? null : null;
              const groupHandles = scheduledQuestId ? scheduledJobHandles[scheduledQuestId] ?? [] : [];

              const previewTargetsForMatching =
                scheduleAllItem != null
                  ? collectGroupDmPreviewTargets(group, scheduleAllItem.quest_id)
                  : [];

              /** Slots to show: API eligible count and/or however many distinct previews the feed already surfaced (avoids a single card + "N more…" when those disagree). */
              const scheduleExpandSlotCount =
                scheduleAllItem != null && !groupJobId
                  ? Math.max(scheduleAllTargets, previewTargetsForMatching.length)
                  : 0;

              const previewRowsPreSchedule =
                scheduleAllItem != null && !groupJobId && scheduleExpandSlotCount > 1
                  ? collectGroupDmPreviewTargets(group, scheduleAllItem.quest_id, {
                    padToCount: scheduleExpandSlotCount,
                  })
                  : [];

              const knownHandleSet = new Set<string>();
              if (scheduleAllItem) {
                for (const t of previewTargetsForMatching) {
                  const n = normalizeHandle(t.target_key);
                  if (n) knownHandleSet.add(n);
                }
                for (const item of group.items) {
                  if (item.quest_id !== scheduleAllItem.quest_id) continue;
                  const n = normalizeHandle(getDmPrimaryTarget(item)?.target_key);
                  if (n) knownHandleSet.add(n);
                }
              } else {
                for (const item of group.items) {
                  const n = normalizeHandle(getDmPrimaryTarget(item)?.target_key);
                  if (n) knownHandleSet.add(n);
                }
              }

              const syntheticHandles = groupHandles.filter(
                (h) => !knownHandleSet.has(normalizeHandle(h))
              );

              let totalRowCount: number;
              if (groupJobId && groupHandles.length > 0) {
                totalRowCount = groupHandles.length;
              } else if (
                scheduleAllItem &&
                !groupJobId &&
                scheduleExpandSlotCount > 1 &&
                previewRowsPreSchedule.length > 0
              ) {
                totalRowCount = previewRowsPreSchedule.length;
              } else {
                totalRowCount = group.items.length + (groupJobId ? syntheticHandles.length : 0);
              }
              const headerCompletedActions = headerItem.progress.completed_actions;
              const headerPendingClaims = headerItem.pending_claims;
              const headerClaimOpen = headerItem.quest_completion.claim_open;
              const groupCountLabel =
                headerClaimOpen && headerCompletedActions > 0
                  ? `${headerCompletedActions} sent`
                  : totalRowCount === 1
                    ? "1 task"
                    : `${totalRowCount} tasks`;
              const groupListedRewardUsd = computeDmGroupListedRewardUsd(
                group,
                scheduleAllItem,
                scheduledQuestId,
                groupJobId,
                groupHandles,
                previewTargetsForMatching,
                previewRowsPreSchedule,
                scheduleExpandSlotCount
              );
              const groupTotalRewardLabel =
                headerClaimOpen && headerPendingClaims.count > 0 && headerPendingClaims.usd_value > 0
                  ? `${headerPendingClaims.usd_value} USDC claimable`
                  : formatRewardPerAction(groupListedRewardUsd);

              const suppressMultiTargetFootnote =
                Boolean(scheduleAllItem) &&
                (Boolean(groupJobId) || scheduleExpandSlotCount > 1);

              const groupRowElements = (() => {
                const renderDmExpandedRow = (
                  rowItem: ActionCampaignFeedItem,
                  target: ActionTarget,
                  opts: {
                    rowKey: string;
                    bulkJobId: string | null;
                    handleIndex: number;
                    isPreSchedulePad: boolean;
                  }
                ) => {
                  const localRes =
                    localReservations[rowItem.quest_id] === undefined
                      ? rowItem.active_reservation ?? null
                      : localReservations[rowItem.quest_id];
                  const reservation =
                    localRes && actionTargetsMatch(localRes, target) ? localRes : null;

                  const targetKeyStr = trimAt(target.target_key);
                  const rowIsPlaceholder = isDmPlaceholderHandle(targetKeyStr);
                  const primaryTarget = target;
                  const primaryTargetLabel =
                    formatTargetLabel(rowItem, primaryTarget) || "@participant";
                  const accountLabel = rowIsPlaceholder
                    ? "Additional recipient"
                    : getDmTaskAccountLabel(primaryTarget);
                  const accountAvatarUrl = getTargetProfileImage(primaryTarget);

                  const claimAvailable =
                    rowItem.quest_completion.claim_open && rowItem.pending_claims.count > 0;
                  const reserveLoading =
                    reserveMutation.isPending &&
                    reserveMutation.variables?.questId === rowItem.quest_id;
                  const executeLoading =
                    executeMutation.isPending &&
                    executeMutation.variables?.questId === rowItem.quest_id;
                  const rewardLabel = formatRewardPerAction(rowItem.reward_per_action);
                  const limitReached = hasReachedActionLimit(rowItem.progress);
                  const targetsLeft = rowItem.progress.available_targets;
                  const pendingClaims = rowItem.pending_claims.count;
                  const endDateLabel = formatDate(rowItem.end_date);
                  const previewTargets = Array.isArray(rowItem.preview_targets)
                    ? rowItem.preview_targets.slice(0, 3)
                    : [];
                  const additionalTargetCount = reservation
                    ? previewTargets.length
                    : Math.max(previewTargets.length - (primaryTarget ? 1 : 0), 0);
                  const hasTaskAvailable = Boolean(reservation) || targetsLeft > 0;
                  const messagePreview = (
                    draftMessages[rowItem.quest_id] ||
                    getDmTaskMessagePreview(rowItem, primaryTarget)
                  ).trim();
                  const rowScheduledJobId =
                    opts.bulkJobId ?? scheduledJobIds[rowItem.quest_id] ?? null;
                  const chipHandleIndex =
                    opts.bulkJobId != null
                      ? opts.handleIndex
                      : Math.max(
                        0,
                        groupHandles.findIndex(
                          (h) =>
                            normalizeHandle(h) === normalizeHandle(primaryTarget?.target_key)
                        )
                      );

                  let dmCtaLabel = "Start task";
                  let dmCtaVariant: "default" | "secondary" | "outline" = "default";
                  let dmCtaDisabled = false;
                  let dmCtaLoading = false;
                  let dmCtaAction: (() => void) | undefined;
                  const isReservedTask = Boolean(reservation);

                  if (!opts.isPreSchedulePad) {
                    if (claimAvailable) {
                      dmCtaLabel = "Claim";
                      dmCtaVariant = "secondary";
                      dmCtaDisabled = claimQuestMutation.isPending || claimMutation.isPending;
                      dmCtaLoading = claimQuestMutation.isPending;
                      dmCtaAction = () => handleClaimQuest([rowItem.quest_id]);
                    } else if (!ownDmAccount) {
                      dmCtaLabel = "Own X required";
                      dmCtaVariant = "outline";
                      dmCtaDisabled = true;
                    } else if (isOwnDmQuotaExhausted) {
                      dmCtaLabel = "DM limit reached";
                      dmCtaVariant = "outline";
                      dmCtaDisabled = true;
                    } else if (!rowItem.eligibility.is_eligible) {
                      dmCtaLabel = "Unavailable";
                      dmCtaVariant = "outline";
                      dmCtaDisabled = true;
                    } else if (rowItem.quest_completion.claim_open) {
                      dmCtaLabel = "Completed";
                      dmCtaVariant = "outline";
                      dmCtaDisabled = true;
                    } else if (limitReached) {
                      dmCtaLabel = "Limit reached";
                      dmCtaVariant = "outline";
                      dmCtaDisabled = true;
                    } else if (!hasTaskAvailable) {
                      dmCtaLabel = "No tasks";
                      dmCtaVariant = "outline";
                      dmCtaDisabled = true;
                    } else if (reservation) {
                      dmCtaLabel = "Continue task";
                      dmCtaLoading = executeLoading;
                      dmCtaDisabled = executeLoading;
                      dmCtaAction = () => handleExecute(rowItem);
                    } else {
                      dmCtaLabel = getDmTaskActionLabel(primaryTargetLabel);
                      dmCtaLoading = reserveLoading;
                      dmCtaDisabled = reserveLoading || executeLoading;
                      dmCtaAction = () =>
                        handleStartDmTask(rowItem, primaryTarget?.target_key || undefined);
                    }
                  }

                  return (
                    <div
                      key={opts.rowKey}
                      className={cn(
                        "overflow-hidden rounded-xl",
                        !reservation &&
                        "border border-subtle-border bg-primary-card shadow-[0_2px_8px_rgba(0,0,0,0.07),0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.35),0_1px_0_rgba(255,255,255,0.03)_inset]"
                      )}
                    >
                      <DmTaskRowSurface
                        reservationExpiresAt={rowScheduledJobId ? undefined : reservation?.reservation_expires_at}
                        isLast
                      >
                        <div className="min-w-0 px-4 py-2.5">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <Avatar className="h-6 w-6 shrink-0">
                              {isGeneratedAvatarImage(accountAvatarUrl) ? (
                                <img
                                  src={accountAvatarUrl}
                                  alt={accountLabel}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <AvatarImage
                                  src={accountAvatarUrl || undefined}
                                  alt={accountLabel}
                                />
                              )}
                              <AvatarFallback className="bg-secondary-card text-[11px] font-semibold text-primary-text">
                                {rowIsPlaceholder ? "?" : getHandleInitials(primaryTarget?.target_key)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-medium leading-none text-primary-text">
                                {accountLabel}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="min-w-0 px-4 py-2.5">
                          <div className="max-w-full space-y-2">
                            <p className="line-clamp-2 whitespace-pre-wrap break-words text-[13px] italic font-medium leading-5 text-secondary-text">
                              {messagePreview}
                            </p>
                            {!suppressMultiTargetFootnote && additionalTargetCount > 0 ? (
                              <p className="text-xs text-tertiary-text">
                                {additionalTargetCount} more eligible participant
                                {additionalTargetCount === 1 ? "" : "s"} after this one.
                              </p>
                            ) : null}
                            {pendingClaims > 0 && !rowItem.quest_completion.claim_open ? (
                              <p className="text-xs text-tertiary-text">
                                {pendingClaims} pending claim
                                {pendingClaims === 1 ? "" : "s"} unlock
                                {endDateLabel ? ` after ${endDateLabel}` : " after campaign end"}.
                              </p>
                            ) : null}
                          </div>
                        </div>

                        <div className="px-4 py-2.5">
                          <div className="inline-flex items-center gap-2 whitespace-nowrap">
                            <img
                              src="/usd_base.svg"
                              alt="USDC"
                              className="h-5 w-5 shrink-0 object-contain"
                            />
                            <p className="text-[13px] font-medium leading-none text-primary-text">
                              {rewardLabel}
                            </p>
                          </div>
                        </div>

                        <div className="px-4 py-2.5">
                          <div>
                            {claimAvailable ? (
                              <p className="text-xs font-medium text-green-600">Ready to claim</p>
                            ) : rowScheduledJobId && scheduledTimesMap[`${rowItem.quest_id}:${normalizeHandle(primaryTarget?.target_key)}`] ? (
                              <DmSendCountdown scheduledTime={scheduledTimesMap[`${rowItem.quest_id}:${normalizeHandle(primaryTarget?.target_key)}`]} />
                            ) : (
                              <TimeRemainingText
                                expiresAt={reservation?.reservation_expires_at || rowItem.end_date}
                                reserved={Boolean(reservation?.reservation_expires_at)}
                              />
                            )}
                          </div>
                        </div>

                        <div className="px-4 py-2.5 text-right">
                          {rowScheduledJobId && !claimAvailable ? (
                            <DmScheduledRowChip
                              jobId={rowScheduledJobId}
                              handleIndex={chipHandleIndex}
                              jobCreatedAt={null}
                              scheduledTime={scheduledTimesMap[`${rowItem.quest_id}:${normalizeHandle(primaryTarget?.target_key)}`] ?? null}
                              backendHandleStatus={rowItem.scheduled_messages?.find((m) => normalizeHandle(m.handle) === normalizeHandle(primaryTarget?.target_key))?.status ?? null}
                            />
                          ) : opts.isPreSchedulePad ? (
                            <p className="text-xs text-secondary-text">Included in DM All</p>
                          ) : (
                            <div
                              className="ml-auto flex w-full max-w-[220px] items-center justify-end gap-2"
                            >
                              {isReservedTask ? (
                                <TooltipProvider delayDuration={200}>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        type="button"
                                        size="icon-sm"
                                        variant="secondary"
                                        aria-label="Unreserve task"
                                        onClick={() => handleUnreserve(rowItem)}
                                        disabled={unreserveMutation.isPending && unreserveMutation.variables === rowItem.quest_id}
                                        className="h-10 w-10 shrink-0 rounded-full"
                                      >
                                        {unreserveMutation.isPending && unreserveMutation.variables === rowItem.quest_id ? (
                                          <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                          <XIcon className="h-4 w-4 text-red" />
                                        )}
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent side="top">Unreserve task</TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              ) : null}
                              <Button
                                type="button"
                                size="sm"
                                variant={dmCtaVariant}
                                onClick={dmCtaAction}
                                disabled={dmCtaDisabled || !dmCtaAction}
                                className="h-9 min-w-0 flex-1 px-3 text-[12px] font-medium leading-none whitespace-nowrap"
                              >
                                {dmCtaLoading ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : null}
                                {dmCtaLabel}
                              </Button>
                            </div>
                          )}
                        </div>
                      </DmTaskRowSurface>
                    </div>
                  );
                };

                if (scheduleAllItem && groupJobId && groupHandles.length > 0) {
                  return groupHandles.map((handle, idx) => {
                    const trimmed = trimAt(handle);
                    const target = previewTargetsForMatching.find(
                      (t) => normalizeHandle(t.target_key) === normalizeHandle(trimmed)
                    );
                    const handleIsPlaceholder =
                      isDmPlaceholderHandle(trimmed) ||
                      (target != null && isDmPlaceholderHandle(trimAt(target.target_key)));
                    if (target && !handleIsPlaceholder) {
                      const rowItem =
                        findFeedItemForTarget(group, scheduleAllItem.quest_id, target) ??
                        scheduleAllItem;
                      return renderDmExpandedRow(rowItem, target, {
                        rowKey: `bulk-${groupJobId}-${idx}-${target.target_id}`,
                        bulkJobId: groupJobId,
                        handleIndex: idx,
                        isPreSchedulePad: false,
                      });
                    }
                    return (
                      <DmSyntheticHandleRow
                        key={`syn-${group.key}-${idx}-${trimmed || "x"}`}
                        handle={trimmed}
                        jobId={groupJobId}
                        handleIndex={idx}
                        messagePreview={getDmTaskMessagePreview(headerItem)}
                        rewardLabel={formatRewardPerAction(headerItem.reward_per_action)}
                        endDate={headerItem.end_date}
                        jobCreatedAt={null}
                        scheduledTime={scheduledTimesMap[`${scheduleAllItem.quest_id}:${trimmed.toLowerCase()}`] ?? null}
                        backendHandleStatus={scheduleAllItem.scheduled_messages?.find((m) => normalizeHandle(m.handle) === normalizeHandle(trimmed))?.status ?? null}
                      />
                    );
                  });
                }

                if (
                  scheduleAllItem &&
                  !groupJobId &&
                  scheduleExpandSlotCount > 1 &&
                  previewRowsPreSchedule.length > 0
                ) {
                  return previewRowsPreSchedule.map((target, idx) => {
                    const rowItem =
                      findFeedItemForTarget(group, scheduleAllItem.quest_id, target) ??
                      scheduleAllItem;
                    const isPad = isDmPlaceholderHandle(trimAt(target.target_key));
                    return renderDmExpandedRow(rowItem, target, {
                      rowKey: `pre-${scheduleAllItem.quest_id}-${target.target_id}-${idx}`,
                      bulkJobId: null,
                      handleIndex: idx,
                      isPreSchedulePad: isPad,
                    });
                  });
                }

                return group.items.map((item) => {
                  const reservation = item.active_reservation || null;
                  const claimAvailable =
                    item.quest_completion.claim_open && item.pending_claims.count > 0;
                  const reserveLoading =
                    reserveMutation.isPending &&
                    reserveMutation.variables?.questId === item.quest_id;
                  const executeLoading =
                    executeMutation.isPending &&
                    executeMutation.variables?.questId === item.quest_id;
                  const rewardLabel = formatRewardPerAction(item.reward_per_action);
                  const limitReached = hasReachedActionLimit(item.progress);
                  const targetsLeft = item.progress.available_targets;
                  const pendingClaims = item.pending_claims.count;
                  const endDateLabel = formatDate(item.end_date);
                  const previewTargets = Array.isArray(item.preview_targets)
                    ? item.preview_targets.slice(0, 3)
                    : [];
                  const completedHandles = item.completed_handles ?? [];
                  const primaryTarget = getDmPrimaryTarget(item);
                  const primaryTargetLabel =
                    formatTargetLabel(item, primaryTarget) || "@participant";
                  const rowKey = `${item.quest_id}:${primaryTarget?.target_id ?? "task"}`;
                  const accountLabel = claimAvailable && completedHandles.length > 0
                    ? `${completedHandles.length} DM${completedHandles.length !== 1 ? "s" : ""} sent`
                    : getDmTaskAccountLabel(primaryTarget);
                  const accountAvatarUrl = getTargetProfileImage(primaryTarget);
                  const additionalTargetCount = reservation
                    ? previewTargets.length
                    : Math.max(previewTargets.length - (primaryTarget ? 1 : 0), 0);
                  const hasTaskAvailable = Boolean(reservation) || targetsLeft > 0;
                  const messagePreview = (
                    draftMessages[item.quest_id] || getDmTaskMessagePreview(item, primaryTarget)
                  ).trim();
                  const scheduledJobId = scheduledJobIds[item.quest_id];

                  let dmCtaLabel = "Start task";
                  let dmCtaVariant: "default" | "secondary" | "outline" = "default";
                  let dmCtaDisabled = false;
                  let dmCtaLoading = false;
                  let dmCtaAction: (() => void) | undefined;
                  const isReservedTask = Boolean(reservation);

                  if (claimAvailable) {
                    dmCtaLabel = "Claim";
                    dmCtaVariant = "secondary";
                    dmCtaDisabled = claimQuestMutation.isPending || claimMutation.isPending;
                    dmCtaLoading = claimQuestMutation.isPending;
                    dmCtaAction = () => handleClaimQuest([item.quest_id]);
                  } else if (!ownDmAccount) {
                    dmCtaLabel = "Own X required";
                    dmCtaVariant = "outline";
                    dmCtaDisabled = true;
                  } else if (isOwnDmQuotaExhausted) {
                    dmCtaLabel = "DM limit reached";
                    dmCtaVariant = "outline";
                    dmCtaDisabled = true;
                  } else if (!item.eligibility.is_eligible) {
                    dmCtaLabel = "Unavailable";
                    dmCtaVariant = "outline";
                    dmCtaDisabled = true;
                  } else if (item.quest_completion.claim_open) {
                    dmCtaLabel = "Completed";
                    dmCtaVariant = "outline";
                    dmCtaDisabled = true;
                  } else if (limitReached) {
                    dmCtaLabel = "Limit reached";
                    dmCtaVariant = "outline";
                    dmCtaDisabled = true;
                  } else if (!hasTaskAvailable) {
                    dmCtaLabel = "No tasks";
                    dmCtaVariant = "outline";
                    dmCtaDisabled = true;
                  } else if (reservation) {
                    dmCtaLabel = "Continue task";
                    dmCtaLoading = executeLoading;
                    dmCtaDisabled = executeLoading;
                    dmCtaAction = () => handleExecute(item);
                  } else {
                    dmCtaLabel = getDmTaskActionLabel(primaryTargetLabel);
                    dmCtaLoading = reserveLoading;
                    dmCtaDisabled = reserveLoading || executeLoading;
                    dmCtaAction = () =>
                      handleStartDmTask(item, primaryTarget?.target_key || undefined);
                  }

                  return (
                    <div
                      key={rowKey}
                      className={cn(
                        "overflow-hidden rounded-xl",
                        !reservation &&
                        "border border-subtle-border bg-primary-card shadow-[0_2px_8px_rgba(0,0,0,0.07),0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.35),0_1px_0_rgba(255,255,255,0.03)_inset]"
                      )}
                    >
                      <DmTaskRowSurface
                        reservationExpiresAt={scheduledJobId ? undefined : reservation?.reservation_expires_at}
                        isLast
                      >
                        <div className="min-w-0 px-4 py-2.5">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <Avatar className="h-6 w-6 shrink-0">
                              {isGeneratedAvatarImage(accountAvatarUrl) ? (
                                <img
                                  src={accountAvatarUrl}
                                  alt={accountLabel}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <AvatarImage
                                  src={accountAvatarUrl || undefined}
                                  alt={accountLabel}
                                />
                              )}
                              <AvatarFallback className="bg-secondary-card text-[11px] font-semibold text-primary-text">
                                {getHandleInitials(primaryTarget?.target_key)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-medium leading-none text-primary-text">
                                {accountLabel}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="min-w-0 px-4 py-2.5">
                          <div className="max-w-full space-y-2">
                            {claimAvailable && completedHandles.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5">
                                {completedHandles.map((c, i) => (
                                  <span
                                    key={`${c.handle}-${i}`}
                                    className="inline-flex items-center gap-1 rounded-full bg-subtle-bg px-2 py-0.5 text-xs text-secondary-text"
                                  >
                                    {c.profile_image_url ? (
                                      <img src={c.profile_image_url} alt="" className="h-3.5 w-3.5 rounded-full object-cover" />
                                    ) : null}
                                    @{c.handle}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <p className="line-clamp-2 whitespace-pre-wrap break-words text-[13px] italic font-medium leading-5 text-secondary-text">
                                {messagePreview}
                              </p>
                            )}
                            {!suppressMultiTargetFootnote && additionalTargetCount > 0 ? (
                              <p className="text-xs text-tertiary-text">
                                {additionalTargetCount} more eligible participant
                                {additionalTargetCount === 1 ? "" : "s"} after this one.
                              </p>
                            ) : null}
                            {pendingClaims > 0 && !item.quest_completion.claim_open ? (
                              <p className="text-xs text-tertiary-text">
                                {pendingClaims} pending claim
                                {pendingClaims === 1 ? "" : "s"} unlock
                                {endDateLabel
                                  ? ` after ${endDateLabel}`
                                  : " after campaign end"}.
                              </p>
                            ) : null}
                          </div>
                        </div>

                        <div className="px-4 py-2.5">
                          <div className="inline-flex items-center gap-2 whitespace-nowrap">
                            <img
                              src="/usd_base.svg"
                              alt="USDC"
                              className="h-5 w-5 shrink-0 object-contain"
                            />
                            <p className="text-[13px] font-medium leading-none text-primary-text">
                              {claimAvailable
                                ? `${item.pending_claims.usd_value} USDC`
                                : rewardLabel}
                            </p>
                          </div>
                        </div>

                        <div className="px-4 py-2.5">
                          <div>
                            {claimAvailable ? (
                              <p className="text-xs font-medium text-green-600">Ready to claim</p>
                            ) : scheduledJobId && scheduledTimesMap[`${item.quest_id}:${normalizeHandle(primaryTarget?.target_key)}`] ? (
                              <DmSendCountdown scheduledTime={scheduledTimesMap[`${item.quest_id}:${normalizeHandle(primaryTarget?.target_key)}`]} />
                            ) : (
                              <TimeRemainingText
                                expiresAt={reservation?.reservation_expires_at || item.end_date}
                                reserved={Boolean(reservation?.reservation_expires_at)}
                              />
                            )}
                          </div>
                        </div>

                        <div className="px-4 py-2.5 text-right">
                          {scheduledJobId && !claimAvailable ? (
                            <DmScheduledRowChip
                              jobId={scheduledJobId}
                              handleIndex={Math.max(0, groupHandles.findIndex(
                                (h) => normalizeHandle(h) === normalizeHandle(primaryTarget?.target_key)
                              ))}
                              jobCreatedAt={null}
                              scheduledTime={scheduledTimesMap[`${item.quest_id}:${normalizeHandle(primaryTarget?.target_key)}`] ?? null}
                              backendHandleStatus={item.scheduled_messages?.find((m) => normalizeHandle(m.handle) === normalizeHandle(primaryTarget?.target_key))?.status ?? null}
                            />
                          ) : (
                            <div
                              className="ml-auto flex w-full max-w-[220px] items-center justify-end gap-2"
                            >
                              {isReservedTask ? (
                                <TooltipProvider delayDuration={200}>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        type="button"
                                        size="icon-sm"
                                        variant="secondary"
                                        aria-label="Unreserve task"
                                        onClick={() => handleUnreserve(item)}
                                        disabled={unreserveMutation.isPending && unreserveMutation.variables === item.quest_id}
                                        className="h-10 w-10 shrink-0 rounded-full"
                                      >
                                        {unreserveMutation.isPending && unreserveMutation.variables === item.quest_id ? (
                                          <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                          <XIcon className="h-4 w-4 text-red" />
                                        )}
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent side="top">
                                      Unreserve task
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              ) : null}
                              <Button
                                type="button"
                                size="sm"
                                variant={dmCtaVariant}
                                onClick={dmCtaAction}
                                disabled={dmCtaDisabled || !dmCtaAction}
                                className="h-9 min-w-0 flex-1 px-3 text-[12px] font-medium leading-none whitespace-nowrap"
                              >
                                {dmCtaLoading ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : null}
                                {dmCtaLabel}
                              </Button>
                            </div>
                          )}
                        </div>
                      </DmTaskRowSurface>
                    </div>
                  );
                });
              })();

              return (
                <div
                  key={group.key}
                  className="relative overflow-hidden rounded-2xl border border-subtle-border bg-floating-surface-soft-bg shadow-[0_10px_30px_rgba(25,28,29,0.05),0_2px_8px_rgba(25,28,29,0.04)] dark:shadow-[0_20px_48px_rgba(0,0,0,0.42),0_2px_10px_rgba(0,0,0,0.28),inset_0_1px_0_rgba(255,255,255,0.04)]"
                >
                  <div className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleCampaignGroup(group.key)}
                      aria-expanded={!isCollapsed}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center">
                        <CampaignSidebarIcon />
                      </span>
                      <div className="flex min-w-0 flex-1 items-center gap-2 flex-wrap">
                        <p className="truncate text-base font-semibold text-primary-text">
                          {headerItem.title}
                        </p>
                        <span className="inline-flex h-7 shrink-0 items-center rounded-full border border-table-chip-border bg-table-chip-bg px-2.5 text-sm font-medium leading-4 text-secondary-text shadow-[var(--table-chip-shadow)]">
                          {groupCountLabel}
                        </span>
                        <span
                          className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border border-table-chip-border bg-table-chip-bg px-2.5 text-sm font-medium leading-4 text-secondary-text shadow-[var(--table-chip-shadow)]"
                          aria-label={`Total listed reward: ${groupTotalRewardLabel}`}
                        >
                          <img
                            src="/usd_base.svg"
                            alt="USDC"
                            className="h-4 w-4 shrink-0 object-contain"
                          />
                          {groupTotalRewardLabel}
                        </span>
                      </div>
                    </button>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {groupJobId ? <DmGroupLiveChip jobId={groupJobId} /> : null}
                    </div>

                    {showScheduleAllButton ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          if (!scheduleAllItem) return;
                          setScheduleAllConfirmQuestId(scheduleAllItem.quest_id);
                        }}
                        disabled={
                          scheduleAllMutation.isPending &&
                          scheduleAllMutation.variables?.questId === scheduleAllItem?.quest_id
                        }
                        className="h-7 shrink-0 rounded-full border-0 bg-black px-3 text-xs font-semibold leading-none text-white shadow-none hover:bg-black/90 [&_svg]:size-3.5"
                      >
                        {scheduleAllMutation.isPending &&
                          scheduleAllMutation.variables?.questId === scheduleAllItem?.quest_id ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : null}
                        DM All
                      </Button>
                    ) : null}

                    {headerClaimOpen && headerPendingClaims.count > 0 ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => handleClaimQuest(group.items.map((i) => i.quest_id))}
                        disabled={claimQuestMutation.isPending || claimMutation.isPending}
                        className="h-7 shrink-0 rounded-full px-3 text-xs font-semibold leading-none gap-1.5"
                      >
                        {claimQuestMutation.isPending ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : null}
                        Claim {headerPendingClaims.usd_value} USDC
                      </Button>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => toggleCampaignGroup(group.key)}
                      aria-label={isCollapsed ? "Expand campaign group" : "Collapse campaign group"}
                      className="shrink-0 text-tertiary-text"
                    >
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 transition-transform duration-200",
                          !isCollapsed && "rotate-180"
                        )}
                      />
                    </button>
                  </div>

                  {!isCollapsed ? (
                    <div className="space-y-4 px-4 pb-4">{groupRowElements}</div>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-4">
            {mergedCampaigns.map((item) => {
              const reservation = item.active_reservation || null;
              const claimAvailable =
                item.quest_completion.claim_open && item.pending_claims.count > 0;
              const reserveLoading =
                reserveMutation.isPending &&
                reserveMutation.variables?.questId === item.quest_id;
              const executeLoading =
                executeMutation.isPending &&
                executeMutation.variables?.questId === item.quest_id;
              const rewardLabel = formatRewardPerAction(item.reward_per_action);
              const dopePointsLabel =
                item.dope_points_per_action && item.dope_points_per_action > 0
                  ? ` + ${item.dope_points_per_action} DOPE`
                  : "";
              const limitReached = hasReachedActionLimit(item.progress);
              const targetsLeft = item.progress.available_targets;
              const pendingClaims = item.pending_claims.count;
              const endDateLabel = formatDate(item.end_date);
              const reservedTarget = reservation
                ? formatTargetLabel(item, reservation)
                : "";
              const reservedTargetHref = reservation
                ? getTargetHref(item, reservation)
                : null;
              const fallbackTargetValue =
                Array.isArray(item.preview_targets) && item.preview_targets.length > 0
                  ? item.preview_targets[0]
                  : null;
              const previewTargets = Array.isArray(item.preview_targets)
                ? item.preview_targets.slice(0, 3)
                : [];
              const previewTargetSummary = formatPreviewTargetSummary(item, previewTargets);
              const fallbackTarget = fallbackTargetValue
                ? formatTargetLabel(item, fallbackTargetValue)
                : item.action_kind === "x_dm"
                  ? "next target"
                  : "next tweet";
              const fallbackTargetHref = fallbackTargetValue
                ? getTargetHref(item, fallbackTargetValue)
                : null;
              const fallbackTargetText =
                item.action_kind === "x_dm"
                  ? previewTargetSummary
                  : fallbackTarget || "next tweet";
              const reservedTargetText =
                reservedTarget ||
                (item.action_kind === "x_dm" ? "reserved target" : "reserved tweet");

              let headline: ReactNode = "";
              let ctaLabel = "";
              let ctaVariant: "default" | "secondary" | "outline" = "default";
              let ctaDisabled = false;
              let ctaLoading = false;
              let ctaAction: (() => void) | undefined;

              if (claimAvailable) {
                headline = `Claim rewards for ${pendingClaims} completed action(s).`;
                ctaLabel = "Claim";
                ctaVariant = "secondary";
                ctaLoading = claimQuestMutation.isPending;
                ctaDisabled = claimQuestMutation.isPending || claimMutation.isPending;
                ctaAction = () => handleClaimQuest([item.quest_id]);
              } else if (item.action_kind === "x_dm" && !ownDmAccount) {
                headline =
                  ownConnectionState === "checking"
                    ? `Checking whether ${ownXAccountLabel} is ready for campaign DMs.`
                    : ownConnectionState === "reconnect"
                      ? `${ownXAccountLabel} needs reauthentication before you can send campaign DMs and earn for them.`
                      : ownConnectionState === "scope_missing"
                        ? `Reconnect ${ownXAccountLabel} with DM permissions to send campaign DMs and earn for them.`
                        : ownConnectionState === "missing_handle"
                          ? "Add your X handle to your Dopamyn profile before using DM actions."
                          : `Connect ${ownXAccountLabel} with DM permissions to send campaign DMs and earn for them.`;
                ctaLabel = "Own X required";
                ctaVariant = "outline";
                ctaDisabled = true;
              } else if (item.action_kind === "x_dm" && isOwnDmQuotaExhausted) {
                headline = `@${trimAt(ownDmAccount?.x_handle)} has reached its DM limit for today.`;
                ctaLabel = "DM limit reached";
                ctaVariant = "outline";
                ctaDisabled = true;
              } else if (!item.eligibility.is_eligible) {
                headline = `Not eligible for ${item.title}.`;
                ctaLabel = "Unavailable";
                ctaVariant = "outline";
                ctaDisabled = true;
              } else if (item.quest_completion.claim_open) {
                headline = "Campaign completed. No new actions available.";
                ctaLabel = "Completed";
                ctaVariant = "outline";
                ctaDisabled = true;
              } else if (limitReached) {
                headline = "You have reached the action limit for this campaign.";
                ctaLabel = "Limit reached";
                ctaVariant = "outline";
                ctaDisabled = true;
              } else if (!reservation) {
                if (targetsLeft <= 0) {
                  headline =
                    item.action_kind === "x_dm"
                      ? `No eligible KOLs right now for ${item.title}.`
                      : `No targets left right now for ${item.title}.`;
                  ctaLabel = "No targets";
                  ctaVariant = "outline";
                  ctaDisabled = true;
                } else {
                  headline = (
                    <>
                      Reserve{" "}
                      {item.action_kind === "x_dm" ? (
                        fallbackTargetText
                      ) : fallbackTargetHref ? (
                        <a
                          href={fallbackTargetHref}
                          target="_blank"
                          rel="noreferrer"
                          className="underline decoration-dotted underline-offset-2"
                        >
                          {fallbackTargetText}
                        </a>
                      ) : (
                        fallbackTargetText
                      )}{" "}
                      to earn {rewardLabel}{dopePointsLabel} per {item.action_kind === "x_dm" ? "DM" : "reply"}.
                    </>
                  );
                  ctaLabel = "Reserve";
                  ctaLoading = reserveLoading;
                  ctaDisabled = reserveLoading || executeLoading;
                  ctaAction = () => handleReserve(item);
                }
              } else {
                headline = (
                  <>
                    {item.action_kind === "x_dm" ? "Send DM to " : "Reply to "}
                    {reservedTargetHref ? (
                      <a
                        href={reservedTargetHref}
                        target="_blank"
                        rel="noreferrer"
                        className="underline decoration-dotted underline-offset-2"
                      >
                        {reservedTargetText}
                      </a>
                    ) : (
                      reservedTargetText
                    )}{" "}
                    to earn {rewardLabel}{dopePointsLabel}.
                  </>
                );
                ctaLabel = item.action_kind === "x_dm" ? "Send DM" : "Send reply";
                ctaLoading = executeLoading;
                ctaDisabled = executeLoading;
                ctaAction = () => handleExecute(item);
              }

              const detailsParts = [
                item.title,
                formatActionLimitSummary(item.progress),
                item.action_kind === "x_dm"
                  ? `${targetsLeft} eligible KOL${targetsLeft === 1 ? "" : "s"}`
                  : `${targetsLeft} targets`,
                pendingClaims > 0 ? `${pendingClaims} pending claim` : null,
                endDateLabel ? `Ends ${endDateLabel}` : null,
              ].filter(Boolean);

              const details =
                !item.eligibility.is_eligible && item.eligibility.message
                  ? item.eligibility.message
                  : detailsParts.join(" | ");
              // ── Original layout for non-DM campaigns ────────────────────────
              return (
                <div
                  key={item.quest_id}
                  className="rounded-xl border border-subtle-border bg-primary-card p-3 shadow-sm sm:p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-medium leading-5 text-primary-text">
                        {headline}
                      </p>
                      <p className="line-clamp-2 text-xs text-secondary-text">
                        {details}
                      </p>
                    </div>

                    <Button
                      type="button"
                      size="sm"
                      variant={ctaVariant}
                      onClick={ctaAction}
                      disabled={ctaDisabled || !ctaAction}
                      className="shrink-0 sm:min-w-[110px]"
                    >
                      {ctaLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                      {ctaLabel}
                    </Button>
                  </div>

                  {/* Pending claims note — shown when user has completed actions but campaign hasn't ended */}
                  {pendingClaims > 0 && !item.quest_completion.claim_open && (
                    <p className="mt-2 rounded-md border border-yellow bg-yellow-bg px-3 py-2 text-xs text-secondary-text">
                      You have <span className="font-medium text-primary-text">{pendingClaims} pending claim{pendingClaims > 1 ? "s" : ""}</span>.
                      {" "}Claims become available after the campaign ends{endDateLabel ? ` (${endDateLabel})` : ""}.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {isRefetching && !isLoading && (
          <div className="flex items-center gap-2 text-xs text-secondary-text">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Refreshing campaigns...
          </div>
        )}
      </CampaignErrorBoundary>

      {/* How it works dialog */}
      <Dialog open={isHowItWorksOpen} onOpenChange={setIsHowItWorksOpen}>
        <DialogContent className="border-0 bg-tertiary-bg sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>How DM Actions Work</DialogTitle>
            <DialogDescription>
              Open a preset DM, send it to an eligible participant, and get USDC instantly.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-2">
            {[
              {
                icon: <SearchIcon className="h-5 w-5 text-red" />,
                title: "Scan the task row",
                description:
                  "Each row shows the X account first, the preset DM message, and exactly how much USDC you get now.",
              },
              {
                icon: <UserCheckIcon className="h-5 w-5 text-red" />,
                title: "Open the preset instantly",
                description:
                  "Tap the DM button and Dopamyn reserves that participant for you right away, then opens the preset DM with the task details already loaded.",
              },
              {
                icon: <MessageSquareIcon className="h-5 w-5 text-red" />,
                title: "Review and send",
                description:
                  "You can make light edits before sending. Dopamyn delivers the DM through your connected X account using XDM.",
              },
              {
                icon: <DollarSignIcon className="h-5 w-5 text-red" />,
                title: "Get paid instantly",
                description:
                  "As soon as the DM goes through, the task is completed and the USDC payout is treated as instant on this workflow.",
              },
            ].map((step, index) => (
              <div key={index} className="flex gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-subtle-border bg-secondary-bg">
                  {step.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-primary-text">
                    {index + 1}. {step.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-secondary-text">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-subtle-border bg-secondary-bg p-3">
            <p className="text-xs leading-relaxed text-secondary-text">
              <span className="font-semibold text-primary-text">Good to know:</span>{" "}
              You can only hold one reserved participant at a time per campaign.
              If you want a different person, unreserve the current task first.
              Reservations expire automatically after 10 minutes.
            </p>
          </div>

          <Button
            type="button"
            size="sm"
            className="mt-1 w-full"
            onClick={() => setIsHowItWorksOpen(false)}
          >
            Got it
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog open={isHowItWorksReplyOpen} onOpenChange={setIsHowItWorksReplyOpen}>
        <DialogContent className="border-0 bg-tertiary-bg sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>How Reply Actions Work</DialogTitle>
            <DialogDescription>
              Reserve a public tweet, post your reply from your connected X account, and earn when the
              action is verified.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-2">
            {[
              {
                icon: <SearchIcon className="h-5 w-5 text-red" />,
                title: "Read the row",
                description:
                  "Each row shows the target post, suggested reply copy, the USDC reward, and time left.",
              },
              {
                icon: <UserCheckIcon className="h-5 w-5 text-red" />,
                title: "Reserve the target",
                description:
                  "Tap the action button to lock that tweet or participant so nobody else can claim it while you complete the task.",
              },
              {
                icon: <MessageSquareIcon className="h-5 w-5 text-red" />,
                title: "Post on X",
                description:
                  "Open the post, reply in your voice (light edits are fine), and submit through the flow so we can attribute the action.",
              },
              {
                icon: <DollarSignIcon className="h-5 w-5 text-red" />,
                title: "Get paid",
                description:
                  "When the campaign rules are satisfied, rewards move to your balance according to the campaign timing.",
              },
            ].map((step, index) => (
              <div key={index} className="flex gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-subtle-border bg-secondary-bg">
                  {step.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-primary-text">
                    {index + 1}. {step.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-secondary-text">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <Button
            type="button"
            size="sm"
            className="mt-1 w-full"
            onClick={() => setIsHowItWorksReplyOpen(false)}
          >
            Got it
          </Button>
        </DialogContent>
      </Dialog>

      {/* Detailed Earnings Report dialog */}
      <Dialog open={isEarningsReportOpen} onOpenChange={setIsEarningsReportOpen}>
        <DialogContent className="border-0 bg-tertiary-bg sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Detailed Earning Report</DialogTitle>
            <DialogDescription>
              Your earnings from DM action campaigns.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {dmEarnings && (
              <div className="flex flex-wrap gap-6 rounded-xl border border-subtle-border bg-primary-card p-4">
                <div>
                  <p className="text-xs text-secondary-text">Total Earned</p>
                  <p className="text-lg font-semibold text-primary-text">
                    {formatRewardPerAction(dmEarnings.total_earned_usd)}
                  </p>
                </div>
                {dmEarnings.total_pending_usd > 0 && (
                  <div>
                    <p className="text-xs text-secondary-text">Pending</p>
                    <p className="text-lg font-semibold text-red">
                      {formatRewardPerAction(dmEarnings.total_pending_usd)}
                    </p>
                  </div>
                )}
                {dmEarnings.total_claimed_usd > 0 && (
                  <div>
                    <p className="text-xs text-secondary-text">Claimed</p>
                    <p className="text-lg font-semibold text-green-600">
                      {formatRewardPerAction(dmEarnings.total_claimed_usd)}
                    </p>
                  </div>
                )}
                <div>
                  <p className="text-xs text-secondary-text">Campaigns</p>
                  <p className="text-lg font-semibold text-primary-text">
                    {dmEarnings.total_campaigns}
                  </p>
                </div>
              </div>
            )}

            <div className="max-h-[400px] space-y-2 overflow-y-auto pr-1">
              {(dmEarnings?.campaigns ?? []).map((campaign) => {
                const isExpanded = expandedEarningsCampaigns.has(campaign.quest_id);

                return (
                  <div
                    key={campaign.quest_id}
                    className="overflow-hidden rounded-xl border border-subtle-border"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setExpandedEarningsCampaigns((prev) => {
                          const next = new Set(prev);
                          if (next.has(campaign.quest_id)) {
                            next.delete(campaign.quest_id);
                          } else {
                            next.add(campaign.quest_id);
                          }
                          return next;
                        });
                      }}
                      className="flex w-full items-center gap-3 bg-primary-card px-4 py-3 text-left transition-colors hover:bg-subtle-bg"
                    >
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 shrink-0 text-tertiary-text transition-transform duration-200",
                          isExpanded && "rotate-180"
                        )}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-medium text-primary-text">
                            {campaign.title}
                          </p>
                          {campaign.status === "claimed" ? (
                            <span className="inline-flex h-5 shrink-0 items-center rounded-full bg-green-50 px-2 text-[10px] font-semibold text-green-700 dark:bg-green-950 dark:text-green-400">
                              Claimed
                            </span>
                          ) : campaign.status === "partial" ? (
                            <span className="inline-flex h-5 shrink-0 items-center rounded-full bg-yellow-50 px-2 text-[10px] font-semibold text-yellow-700 dark:bg-yellow-950 dark:text-yellow-400">
                              Partially Claimed
                            </span>
                          ) : (
                            <span className="inline-flex h-5 shrink-0 items-center rounded-full bg-red-bg px-2 text-[10px] font-semibold text-red">
                              Pending
                            </span>
                          )}
                        </div>
                        {campaign.reward_per_action != null && campaign.reward_per_action > 0 && (
                          <p className="text-xs text-secondary-text">
                            {formatRewardPerAction(campaign.reward_per_action)}/action
                          </p>
                        )}
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-semibold text-primary-text">
                          {formatRewardPerAction(campaign.total_earned_usd)}
                        </p>
                        {campaign.completed_actions > 0 && (
                          <p className="text-xs text-secondary-text">
                            {campaign.completed_actions} DM{campaign.completed_actions !== 1 ? "s" : ""} sent
                          </p>
                        )}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="border-t border-subtle-border bg-secondary-bg px-4 py-3">
                        {campaign.completed_handles.length > 0 ? (
                          <div className="space-y-1.5">
                            <p className="text-xs font-medium text-secondary-text">
                              DMed recipients ({campaign.completed_handles.length})
                            </p>
                            <div className="space-y-1">
                              {campaign.completed_handles.map((c, i) => (
                                <div
                                  key={`${c.handle}-${i}`}
                                  className="flex items-center gap-2.5 rounded-lg bg-primary-card px-3 py-1.5 text-sm"
                                >
                                  {c.profile_image_url ? (
                                    <Avatar className="h-5 w-5 shrink-0">
                                      <AvatarImage src={c.profile_image_url} alt={c.handle} />
                                      <AvatarFallback className="bg-secondary-card text-[9px] font-semibold text-primary-text">
                                        {c.handle.slice(0, 2).toUpperCase()}
                                      </AvatarFallback>
                                    </Avatar>
                                  ) : (
                                    <Avatar className="h-5 w-5 shrink-0">
                                      <img
                                        src={getGeneratedAvatarImage(c.handle)}
                                        alt={c.handle}
                                        className="h-full w-full object-cover"
                                      />
                                    </Avatar>
                                  )}
                                  <a
                                    href={`https://x.com/${c.handle}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="flex-1 truncate text-[13px] font-medium text-primary-text hover:underline"
                                  >
                                    @{c.handle}
                                  </a>
                                  {c.display_name && (
                                    <span className="shrink-0 truncate text-xs text-secondary-text">
                                      {c.display_name}
                                    </span>
                                  )}
                                  <span className="shrink-0 text-xs text-green-600">
                                    {c.status === "sent" ? "Sent" : c.status}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs text-secondary-text">
                            No DM details available for this campaign.
                          </p>
                        )}
                        <div className="mt-2 flex flex-wrap gap-3 text-xs text-secondary-text">
                          {campaign.pending_usd > 0 && (
                            <span>Pending: <span className="font-medium text-red">{formatRewardPerAction(campaign.pending_usd)}</span></span>
                          )}
                          {campaign.claimed_usd > 0 && (
                            <span>Claimed: <span className="font-medium text-green-600">{formatRewardPerAction(campaign.claimed_usd)}</span></span>
                          )}
                          {(campaign.tx_hash && campaign.chain) && (
                            <a
                              href={getTransactionUrl(campaign.chain, campaign.tx_hash)}
                              target="_blank"
                              rel="noreferrer"
                              className="font-medium text-primary-text hover:underline"
                            >
                              View transaction
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {(!dmEarnings || dmEarnings.campaigns.length === 0) && (
              <p className="py-4 text-center text-sm text-secondary-text">
                No earnings yet. Complete DM actions to start earning.
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(composerItem)}
        onOpenChange={(open) => {
          if (!open) {
            setComposerQuestId(null);
          }
        }}
      >
        <DialogContent className="border-0 bg-tertiary-bg sm:max-w-[560px]">
          <DialogHeader className="space-y-3">
            <DialogTitle>Sending DM to</DialogTitle>
            <DialogDescription className="sr-only">
              Review the reserved DM recipient, remaining reservation time, and reward amount before sending.
            </DialogDescription>
            <div className="flex items-center gap-3">
              <Avatar className="h-8 w-8 shrink-0">
                {isGeneratedAvatarImage(composerTargetAvatarUrl) ? (
                  <img
                    src={composerTargetAvatarUrl}
                    alt={composerTargetLabel || "@target"}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <AvatarImage
                    src={composerTargetAvatarUrl || undefined}
                    alt={composerTargetLabel || "@target"}
                  />
                )}
                <AvatarFallback className="bg-secondary-card text-[11px] font-semibold text-primary-text">
                  {getHandleInitials(composerTarget?.target_key)}
                </AvatarFallback>
              </Avatar>
              <p className="text-base font-semibold text-primary-text">
                {composerTargetLabel || "@target"}
              </p>
            </div>
          </DialogHeader>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-x-8 gap-y-2 text-sm">
              <p className="flex items-center gap-2 text-secondary-text">
                <span className="font-medium text-tertiary-text">Reward amount</span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-primary-text">
                  <img
                    src="/usd_base.svg"
                    alt="USDC"
                    className="h-4 w-4 shrink-0 object-contain"
                  />
                  <span>{composerRewardCopy}</span>
                </span>
              </p>
              <p className="flex min-w-[188px] items-center gap-2 text-secondary-text">
                <span className="font-medium text-tertiary-text">Time remaining</span>
                <span className="inline-flex w-[72px] shrink-0 tabular-nums">
                  <TimeRemainingText expiresAt={composerTarget?.reservation_expires_at} />
                </span>
              </p>
            </div>

            <div className="space-y-3">
              <p className="text-sm font-medium text-primary-text">Message</p>
              <Textarea
                value={composerMessage}
                onChange={(event) => {
                  if (!composerItem) return;
                  setDraftMessages((prev) => ({
                    ...prev,
                    [composerItem.quest_id]: event.target.value,
                  }));
                }}
                rows={7}
                disabled={executeMutation.isPending}
                placeholder="Preset DM..."
                className="bg-primary-card px-3.5 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.55)]"
              />
            </div>

            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setComposerQuestId(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleComposerSubmit}
                disabled={
                  executeMutation.isPending ||
                  !composerItem ||
                  !composerTarget ||
                  !composerMessage.trim() ||
                  !ownDmAccount ||
                  isOwnDmQuotaExhausted
                }
                className="gap-2"
              >
                {executeMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                Send Message
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {(() => {
        const confirmItem =
          mergedCampaigns.find((item) => item.quest_id === scheduleAllConfirmQuestId) ?? null;

        return (
          <Dialog
            open={Boolean(scheduleAllConfirmQuestId)}
            onOpenChange={(open) => {
              if (!open) setScheduleAllConfirmQuestId(null);
            }}
          >
            <DialogContent className="border-0 bg-tertiary-bg sm:max-w-[480px]">
              <DialogHeader>
                <DialogTitle>Confirm DM batch</DialogTitle>
                <DialogDescription>
                  This action cannot be reversed once the DM batch is scheduled.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="rounded-xl border border-subtle-border bg-primary-card p-4 text-sm text-secondary-text">
                  {confirmItem ? (
                    <>
                      You are about to prepare a DM All batch for{" "}
                      <span className="font-medium text-primary-text">{confirmItem.title}</span>.
                      Review the message and recipients on the next step before final scheduling.
                    </>
                  ) : (
                    "Review the campaign message and recipients on the next step before final scheduling."
                  )}
                </div>

                <div className="flex justify-end gap-3">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setScheduleAllConfirmQuestId(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={() => {
                      if (!confirmItem) return;
                      setScheduleAllConfirmQuestId(null);
                      openScheduleAllModal(confirmItem);
                    }}
                  >
                    Continue
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        );
      })()}

      {(() => {
        const modalItem =
          mergedCampaigns.find((item) => item.quest_id === scheduleAllModalQuestId) ?? null;
        const modalGroup =
          modalItem != null
            ? (dmCampaignGroups.find((g) =>
              g.items.some((i) => i.quest_id === modalItem.quest_id),
            ) ?? null)
            : null;
        const enrichedTargets: ActionTarget[] =
          modalItem && modalGroup
            ? collectGroupDmPreviewTargets(modalGroup, modalItem.quest_id)
            : (modalItem?.preview_targets ?? []);
        const modalRecipientCount = enrichedTargets.length;

        return (
          <Dialog
            open={Boolean(scheduleAllModalQuestId)}
            onOpenChange={(open) => {
              if (!open) setScheduleAllModalQuestId(null);
            }}
          >
            <DialogContent className="border-0 bg-tertiary-bg sm:max-w-[560px]">
              <DialogHeader>
                <DialogTitle>Schedule All DMs</DialogTitle>
                <DialogDescription>
                  Review the message and recipients before scheduling. Once scheduled, this batch
                  cannot be reversed.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="space-y-1">
                  <p className="text-sm font-medium text-primary-text">Message</p>
                  <Textarea
                    id="schedule-all-message-textarea"
                    value={scheduleAllModalMessage}
                    onChange={(event) => setScheduleAllModalMessage(event.target.value)}
                    rows={5}
                    disabled={scheduleAllMutation.isPending}
                    placeholder="Hey {{name}}! Check out this campaign..."
                    className="bg-primary-card px-3.5 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.55)]"
                  />
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs text-tertiary-text">Insert:</span>
                    {[
                      { label: "{{name}}", hint: "Display name" },
                      { label: "{{username}}", hint: "X handle" },
                    ].map((v) => (
                      <button
                        key={v.label}
                        type="button"
                        disabled={scheduleAllMutation.isPending}
                        onClick={() => {
                          const el = document.getElementById("schedule-all-message-textarea") as HTMLTextAreaElement | null;
                          if (!el) {
                            setScheduleAllModalMessage((prev) => prev + v.label);
                            return;
                          }
                          const start = el.selectionStart ?? scheduleAllModalMessage.length;
                          const end = el.selectionEnd ?? start;
                          const next =
                            scheduleAllModalMessage.slice(0, start) +
                            v.label +
                            scheduleAllModalMessage.slice(end);
                          setScheduleAllModalMessage(next);
                          requestAnimationFrame(() => {
                            el.focus();
                            const cursor = start + v.label.length;
                            el.setSelectionRange(cursor, cursor);
                          });
                        }}
                        className="rounded-md border border-subtle-border bg-primary-card px-2 py-0.5 text-xs text-secondary-text hover:bg-subtle-bg hover:text-primary-text transition-colors disabled:opacity-50"
                        title={v.hint}
                      >
                        {v.label}
                      </button>
                    ))}
                    <span className="text-[11px] text-tertiary-text">
                      Replaced with each recipient&apos;s info when sent
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  {(() => {
                    const selectedCount = enrichedTargets.filter(
                      (t) => !scheduleAllExcludedIds.has(t.target_id)
                    ).length;
                    const allSelected = selectedCount === enrichedTargets.length;

                    return (
                      <>
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium text-primary-text">
                            Recipients{" "}
                            <span className="text-xs font-normal text-secondary-text">
                              ({selectedCount}/{enrichedTargets.length})
                            </span>
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              if (allSelected) {
                                setScheduleAllExcludedIds(
                                  new Set(enrichedTargets.map((t) => t.target_id))
                                );
                              } else {
                                setScheduleAllExcludedIds(new Set());
                              }
                            }}
                            className="text-xs font-medium text-red hover:underline underline-offset-2"
                          >
                            {allSelected ? "Deselect all" : "Select all"}
                          </button>
                        </div>
                        <div className="max-h-[280px] space-y-1.5 overflow-y-auto pr-1">
                          {enrichedTargets.map((target, index) => {
                            const isSelected = !scheduleAllExcludedIds.has(target.target_id);
                            const selectedIndex = enrichedTargets
                              .filter((t, i) => i <= index && !scheduleAllExcludedIds.has(t.target_id))
                              .length - 1;
                            const scheduledAt = new Date(Date.now() + (selectedIndex >= 0 ? selectedIndex : index) * 300_000);
                            const approxMinutes = (selectedIndex >= 0 ? selectedIndex : index) * 5;
                            const timeLabel =
                              !isSelected
                                ? "Excluded"
                                : selectedIndex === 0
                                  ? "Now"
                                  : `~${approxMinutes}m · ${scheduledAt.toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}`;
                            const keyStr = trimAt(target.target_key);
                            const displayName = target.display_name || null;
                            const avatarUrl =
                              target.profile_image_url || getGeneratedAvatarImage(keyStr);

                            return (
                              <button
                                key={`${target.target_id}-${index}`}
                                type="button"
                                onClick={() => {
                                  setScheduleAllExcludedIds((prev) => {
                                    const next = new Set(prev);
                                    if (next.has(target.target_id)) {
                                      next.delete(target.target_id);
                                    } else {
                                      next.add(target.target_id);
                                    }
                                    return next;
                                  });
                                }}
                                className={cn(
                                  "flex w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-sm text-left transition-colors",
                                  isSelected
                                    ? "border-subtle-border bg-transparent"
                                    : "border-subtle-border/50 bg-subtle-bg opacity-60"
                                )}
                              >
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  readOnly
                                  className="h-4 w-4 shrink-0 rounded border-subtle-border accent-red pointer-events-none"
                                />
                                <Avatar className="h-7 w-7 shrink-0">
                                  <img src={avatarUrl} alt={keyStr} className="h-full w-full object-cover" />
                                  <AvatarFallback className="bg-secondary-card text-[10px] font-semibold text-primary-text">
                                    {keyStr.slice(0, 2).toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0 flex-1">
                                  <span className="font-medium text-primary-text">@{keyStr}</span>
                                  {displayName ? (
                                    <span className="ml-1.5 text-xs text-secondary-text truncate">
                                      {displayName}
                                    </span>
                                  ) : null}
                                </div>
                                <span className="shrink-0 text-xs text-secondary-text tabular-nums">
                                  {timeLabel}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </>
                    );
                  })()}
                </div>

                <div className="rounded-lg border border-subtle-border bg-primary-card p-3 text-xs text-secondary-text space-y-1">
                  <p>
                    Up to 50 DMs per batch, spaced ~5 minutes apart to stay within X limits.
                  </p>
                  <p>
                    Campaign link will always be attached as a standalone link block when each DM
                    is sent.
                  </p>
                  {modalItem ? (
                    (() => {
                      const campaignUrl = getCampaignUrl(modalItem, referralCode);
                      return campaignUrl ? (
                        <a
                          href={campaignUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 block break-all text-primary-text underline underline-offset-2"
                        >
                          {campaignUrl}
                        </a>
                      ) : null;
                    })()
                  ) : null}
                </div>

                {(() => {
                  const selectedTargets = enrichedTargets.filter(
                    (t) => !scheduleAllExcludedIds.has(t.target_id)
                  );
                  const selectedCount = selectedTargets.length;

                  return (
                    <div className="flex justify-end gap-3">
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => setScheduleAllModalQuestId(null)}
                        disabled={scheduleAllMutation.isPending}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        onClick={() => {
                          if (!modalItem) return;
                          const campaignUrl = getCampaignUrl(modalItem, referralCode);
                          const handlesList = selectedTargets
                            .map((target) => trimAt(target.target_key));
                          void handleScheduleAll(
                            modalItem,
                            ensureCampaignUrl(scheduleAllModalMessage, campaignUrl),
                            handlesList
                          );
                        }}
                        disabled={
                          scheduleAllMutation.isPending ||
                          !scheduleAllModalMessage.trim() ||
                          selectedCount === 0
                        }
                        className="gap-2"
                      >
                        {scheduleAllMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : null}
                        Schedule {selectedCount} DM{selectedCount === 1 ? "" : "s"}
                      </Button>
                    </div>
                  );
                })()}
              </div>
            </DialogContent>
          </Dialog>
        );
      })()}
    </div>
  );
}
