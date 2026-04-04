"use client";

import Link from "next/link";
import { type ReactNode, useMemo, useState } from "react";
import type { LucideIcon } from "@/components/icons";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  MessageCircle,
  RadioTower,
  Repeat,
  Rocket,
  SlidersHorizontal,
  Target,
  Users,
  Zap,
} from "@/components/icons";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  ICP_COVERAGE_SNAPSHOT,
  ICP_COVERAGE_TOP_MATCHES,
  buildIcpCoverageActions,
  formatFull,
  type IcpCoverageTopMatch,
} from "@/features/profile-reports/demo-state";
import { cn, copyToClipboard } from "@/lib/utils";

const PREVIEW_COUNT = 5;
const MODEL_CONFIDENCE = 82;
const REFINE_ICP_HREF = "/studio/outreach/create";
const DATA_QUALITY_HREF = "/studio/integrations";
const CONTENT_ANGLE_HREF = "/studio/reply-actions";

type PersonaId = "operators" | "creators";

type ConsolePersona = {
  id: PersonaId;
  label: string;
  title: string;
  sizeLabel: string;
  confidence: number;
  pains: string[];
  ctaLabel: string;
  lockline: string;
  deployLabel: string;
};

type SignalChipConfig = {
  id: string;
  label: string;
  value: string;
  altValue: string;
};

type ChannelPlay = {
  id: string;
  title: string;
  points: string[];
  ctaLabel: string;
  href: string;
  icon: LucideIcon;
};

type DeployAction = {
  id: string;
  title: string;
  detail: string;
  href: string;
  icon: LucideIcon;
};

const CORE_PERSONAS: ConsolePersona[] = [
  {
    id: "operators",
    label: "High Conversion · Mid Audience",
    title: "Web3 Growth Operator",
    sizeLabel: "~Focused segment",
    confidence: 86,
    pains: [
      "Can't prove campaign ROI",
      "Creator ops = manual chaos",
      "Discovery fragmented",
    ],
    ctaLabel: "Target this segment",
    lockline: "Operators first. Highest intent. Tightest path to close.",
    deployLabel: "Deploy operators",
  },
  {
    id: "creators",
    label: "High Conversion · Large Audience",
    title: "Web3 Creator",
    sizeLabel: "~Large audience",
    confidence: 82,
    pains: [
      "Low trust in paid gigs",
      "No clear payouts",
      "Hard to signal value",
    ],
    ctaLabel: "Activate creators",
    lockline: "Creators scale distribution. Use operators to close the loop.",
    deployLabel: "Deploy creators",
  },
];

const EXCLUSIONS = ["Web2 Marketers", "Casual Crypto Users"] as const;

const SIGNAL_CHIPS: SignalChipConfig[] = [
  {
    id: "role",
    label: "Role contains",
    value: "Founder / Growth",
    altValue: "Operator / BD",
  },
  {
    id: "narrative",
    label: "Narrative contains",
    value: "Web3 / DeFi / ETHCC",
    altValue: "Infra / Consumer Crypto",
  },
  {
    id: "posts",
    label: "Posts (30d)",
    value: "4+",
    altValue: "8+",
  },
  {
    id: "engagement",
    label: "Engages with influencers",
    value: "true",
    altValue: "creator founders",
  },
  {
    id: "freshness",
    label: "Active window",
    value: "Last 7d",
    altValue: "Last 48h",
  },
];

const CHANNEL_PLAYS: ChannelPlay[] = [
  {
    id: "x",
    title: "X (Primary)",
    points: [
      "Founders signal intent publicly",
      "Creators expose audience fit",
    ],
    ctaLabel: "Start Reply / DM Campaign",
    href: "/studio/reply-actions",
    icon: Zap,
  },
  {
    id: "follow-up",
    title: "Telegram / Discord (Secondary)",
    points: ["Convert attention -> activation"],
    ctaLabel: "Queue follow-up touchpoints",
    href: "/studio/outreach/create",
    icon: RadioTower,
  },
];

const MESSAGE_LINES: Record<PersonaId, string[]> = {
  operators: [
    "Prove campaign ROI with real attribution",
    "Stop guessing ICP - we map it for you",
  ],
  creators: [
    "Find legit campaigns. No noise.",
    "Get paid with clarity",
  ],
};

const CONTENT_ANGLES = [
  "ROI breakdown threads",
  "Creator launch amplification",
  "Proof-style case studies",
];

const CONFIDENCE_NOTES = [
  "Strong signal from X + positioning",
  "Missing: live enrichment",
];

const MODEL_GAPS = ["No real-time X pull", "No audience overlap yet"];

const DEPLOY_ACTIONS: DeployAction[] = [
  {
    id: "dm",
    title: "Start DM Campaign",
    detail: "Push direct outreach now.",
    href: "/studio/dm-actions",
    icon: MessageCircle,
  },
  {
    id: "reply",
    title: "Start Reply Campaign",
    detail: "Warm the market before the DM.",
    href: "/studio/reply-actions",
    icon: Repeat,
  },
];

const SUMMARY_METRICS = [
  {
    value: "2",
    label: "Core Personas",
    description: "Who to target",
  },
  {
    value: "2",
    label: "Exclusions",
    description: "Who to skip",
  },
  {
    value: `${MODEL_CONFIDENCE}%`,
    label: "Confidence",
    description: "Model accuracy",
  },
  {
    value: "X + DM",
    label: "Outreach Lanes",
    description: "Active channels",
  },
];

function ConsoleSectionHeader({
  eyebrow,
  title,
  detail,
  action,
}: {
  eyebrow: string;
  title: string;
  detail: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-tertiary-text">
          {eyebrow}
        </p>
        <h2 className="mt-2 font-seasonMix text-[1.9rem] font-medium leading-[0.92] tracking-[-0.04em] text-primary-text sm:text-[2.35rem]">
          {title}
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-secondary-text">
          {detail}
        </p>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

function ConfidenceRail({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "h-2 overflow-hidden rounded-full bg-secondary-bg",
        className,
      )}
      aria-hidden
    >
      <div
        className="h-full rounded-full bg-red"
        style={{ width: `${Math.max(6, Math.min(100, value))}%` }}
      />
    </div>
  );
}

function MessageLineCard({ line }: { line: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const didCopy = await copyToClipboard(line);
    if (!didCopy) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="rounded-[22px] border border-subtle-border bg-secondary-card/70 p-4">
      <p className="text-sm font-medium leading-6 text-primary-text">{line}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={handleCopy}
          aria-label={`Copy message: ${line}`}
          className="h-9 rounded-full px-3 text-[12px]"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden />
              Copy
            </>
          )}
        </Button>
        <Button
          asChild
          variant="tertiary"
          size="sm"
          className="h-9 rounded-full px-3 text-[12px]"
        >
          <Link href="/studio/dm-actions">Use in DM campaign</Link>
        </Button>
      </div>
    </div>
  );
}

function SignalChip({
  signal,
  isEdited,
  onToggle,
}: {
  signal: SignalChipConfig;
  isEdited: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={isEdited}
      className={cn(
        "rounded-[22px] border p-4 text-left transition-all duration-200",
        isEdited
          ? "border-red/30 bg-red-bg/70 shadow-[0_10px_24px_rgba(218,50,57,0.14)]"
          : "border-subtle-border bg-primary-card hover:border-red/20 hover:bg-secondary-card/80",
      )}
    >
      <span className="text-[11px] font-semibold uppercase tracking-[0.24em] text-tertiary-text">
        {signal.label}
      </span>
      <span className="mt-2 block text-sm font-semibold leading-6 text-primary-text">
        {isEdited ? signal.altValue : signal.value}
      </span>
    </button>
  );
}

function PersonaCard({
  persona,
  isActive,
  onSelect,
}: {
  persona: ConsolePersona;
  isActive: boolean;
  onSelect: () => void;
}) {
  return (
    <article
      className={cn(
        "min-w-[82vw] snap-center rounded-[28px] border p-5 shadow-[0_14px_44px_rgba(25,28,29,0.08)] transition-all duration-200 sm:min-w-0 sm:p-6",
        isActive
          ? "border-red/30 bg-primary-card"
          : "border-subtle-border bg-primary-card/90",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Badge
            variant={isActive ? "red" : "subtle"}
            className="w-fit px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.18em]"
          >
            {persona.label}
          </Badge>
          <h3 className="mt-4 font-seasonMix text-[1.7rem] font-medium leading-[0.95] tracking-[-0.035em] text-primary-text">
            {persona.title}
          </h3>
          <p className="mt-2 text-sm leading-6 text-secondary-text">
            {persona.sizeLabel}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-tertiary-text">
            Confidence
          </p>
          <p className="mt-2 text-lg font-semibold tabular-nums text-primary-text">
            {persona.confidence}%
          </p>
        </div>
      </div>

      <ConfidenceRail value={persona.confidence} className="mt-4" />

      <ul className="mt-5 space-y-2.5">
        {persona.pains.map((pain) => (
          <li
            key={pain}
            className="flex items-start gap-2 text-sm leading-6 text-primary-text"
          >
            <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-red" />
            <span>{pain}</span>
          </li>
        ))}
      </ul>

      <Button
        type="button"
        variant={isActive ? "default" : "secondary"}
        size="sm"
        onClick={onSelect}
        aria-pressed={isActive}
        className="mt-6 h-11 w-full rounded-full text-[13px]"
      >
        {persona.ctaLabel}
      </Button>
    </article>
  );
}

function ChannelCard({ play }: { play: ChannelPlay }) {
  const Icon = play.icon;

  return (
    <article className="rounded-[28px] border border-subtle-border bg-primary-card p-5 shadow-[0_14px_44px_rgba(25,28,29,0.08)] sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-red-bg text-red">
            <Icon className="h-5 w-5" aria-hidden />
          </div>
          <h3 className="mt-4 font-seasonMix text-[1.6rem] font-medium leading-[0.95] tracking-[-0.03em] text-primary-text">
            {play.title}
          </h3>
        </div>
      </div>
      <ul className="mt-5 space-y-2.5">
        {play.points.map((point) => (
          <li
            key={point}
            className="flex items-start gap-2 text-sm leading-6 text-primary-text"
          >
            <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-red" />
            <span>{point}</span>
          </li>
        ))}
      </ul>
      <Button
        asChild
        variant="secondary"
        size="sm"
        className="mt-6 h-11 w-full rounded-full text-[13px]"
      >
        <Link href={play.href}>{play.ctaLabel}</Link>
      </Button>
    </article>
  );
}

function ExportIcpButton({ persona }: { persona: ConsolePersona }) {
  const [exported, setExported] = useState(false);

  const handleExport = () => {
    const exportText = [
      "Dopamyn ICP Export",
      "",
      `Primary target: ${persona.title}`,
      `Lockline: ${persona.lockline}`,
      `Signals: ${SIGNAL_CHIPS.map((signal) => `${signal.label} -> ${signal.value}`).join(" | ")}`,
      `Messaging: ${MESSAGE_LINES[persona.id].join(" / ")}`,
      `Exclusions: ${EXCLUSIONS.join(", ")}`,
    ].join("\n");

    const blob = new Blob([exportText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "dopamyn-icp-export.txt";
    anchor.click();
    URL.revokeObjectURL(url);
    setExported(true);
    window.setTimeout(() => setExported(false), 1800);
  };

  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      onClick={handleExport}
      className="h-11 rounded-full px-4 text-[13px]"
    >
      {exported ? "Exported" : "Export ICP"}
    </Button>
  );
}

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

  return (
    <div
      className={cn(
        "w-full max-w-[min(100vw-1.5rem,420px)]",
        className,
      )}
    >
      <div
        className="rounded-[30px] border border-subtle-border bg-primary-card p-5 shadow-[0_20px_80px_rgba(25,28,29,0.12)] sm:p-6"
        data-testid="icp-coverage-summary-card"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-tertiary-text">
              ETHCC edition
            </p>
            <h2 className="mt-3 font-seasonMix text-[2rem] font-medium leading-[0.92] tracking-[-0.04em] text-primary-text">
              ICP Coverage
            </h2>
          </div>
          <Badge
            variant="red"
            className="shrink-0 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.18em]"
          >
            DM ready
          </Badge>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          {SUMMARY_METRICS.map((metric) => (
            <div
              key={metric.label}
              className="rounded-[22px] border border-subtle-border bg-secondary-card/70 p-4"
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-tertiary-text">
                {metric.description}
              </p>
              <p className="mt-1.5 font-seasonMix text-[1.1rem] font-medium leading-tight tracking-[-0.03em] text-primary-text">
                {metric.value}{" "}
                <span className="text-[0.95rem]">{metric.label}</span>
              </p>
            </div>
          ))}
        </div>

        <div className="mt-4 rounded-[24px] border border-subtle-border bg-secondary-card/70 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-tertiary-text">
            Current priority
          </p>
          <p className="mt-2 text-sm font-semibold leading-snug text-primary-text">
            Operators first. Creators scale second.
          </p>
          <div className="mt-3 flex items-center gap-3 text-[12px] text-secondary-text">
            <span>
              <span className="font-semibold text-primary-text">{formatFull(ICP_COVERAGE_SNAPSHOT.contactedAccounts)}</span> touched
            </span>
            <span className="text-tertiary-text">·</span>
            <span>
              <span className="font-semibold text-primary-text">{formatFull(ICP_COVERAGE_SNAPSHOT.repliedAccounts)}</span> replied
            </span>
            <span className="text-tertiary-text">·</span>
            <span>
              <span className="font-semibold text-primary-text">{formatFull(ICP_COVERAGE_SNAPSHOT.engagedAccounts)}</span> engaged
            </span>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2.5">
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
          <Button
            asChild
            size="default"
            variant="secondary"
            className="h-11 w-full rounded-full px-4 text-[13px] font-medium"
          >
            <Link href={REFINE_ICP_HREF}>Adjust targeting</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

const SUGGESTED_DM_SNIPPETS: string[] = [
  "Warm intro on your latest roadmap and one question about distribution partners.",
  "Congrats on the launch thread - quick note on how we help teams like yours scale reach.",
  "Saw your take on infra costs; sharing a tight one-pager if you are open to a DM.",
  "Following your GTM posts - would love a short async read on our ICP overlap.",
  "Quick ask: who owns growth tooling on your side? Happy to keep this to two lines.",
];

export const TOKEN_BUYER_DM_SNIPPETS: string[] = [
  "Open with their last trade thesis - offer a tight read on liquidity and listing cadence.",
  "Reference the token they boosted last month; ask if they want early allocation context.",
  "Short congrats on the vault milestone, then one line on how you support active holders.",
  "They post charts daily - lead with a specific indicator callout, not a generic pitch.",
  "Ask how they think about vesting cliffs this quarter; share your buyer FAQ if they reply.",
];

function suggestedDmFromSnippets(
  snippets: string[],
  row: IcpCoverageTopMatch,
  index: number,
): string {
  return (
    snippets[index % snippets.length] ??
    `High-fit match (${row.matchPct}%) - open with a specific compliment on their recent work.`
  );
}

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
                  "opacity-100 sm:transition-opacity sm:duration-150",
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
  const [activePersonaId, setActivePersonaId] = useState<PersonaId>("operators");
  const [editedSignals, setEditedSignals] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(SIGNAL_CHIPS.map((signal) => [signal.id, false])),
  );

  const activePersona = useMemo(
    () =>
      CORE_PERSONAS.find((persona) => persona.id === activePersonaId) ??
      CORE_PERSONAS[0],
    [activePersonaId],
  );

  const previewRows = ICP_COVERAGE_TOP_MATCHES.slice(0, PREVIEW_COUNT);

  return (
    <div className="page-stack mx-auto max-w-6xl px-4 pb-24 pt-6 sm:pb-12 sm:pt-8">
      <section className="relative overflow-hidden rounded-[34px] border border-subtle-border bg-primary-card p-5 shadow-[0_28px_100px_rgba(25,28,29,0.14)] sm:p-8">
        <div
          className="pointer-events-none absolute inset-0"
          aria-hidden
          style={{
            background:
              "radial-gradient(circle at top left, rgba(218, 50, 57, 0.18), transparent 32%), radial-gradient(circle at bottom right, rgba(218, 50, 57, 0.1), transparent 28%)",
          }}
        />
        <div className="relative grid gap-8 xl:grid-cols-[minmax(0,1.15fr)_420px] xl:items-start">
          <div className="min-w-0">
            <Badge
              variant="red"
              className="w-fit px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.22em]"
            >
              ETHCC edition
            </Badge>
            <h1 className="mt-5 font-seasonMix text-[3rem] font-medium leading-[0.88] tracking-[-0.055em] text-primary-text sm:text-[4.4rem]">
              Your target map
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-secondary-text sm:text-base">
              Who matters. Who to ignore. What to say. Then go.
            </p>

            <div
              className="mt-6 inline-flex flex-wrap items-center gap-2 rounded-full border border-red/20 bg-red-bg/70 px-3 py-2"
              role="status"
              aria-live="polite"
            >
              <Target className="h-4 w-4 text-red" aria-hidden />
              <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-red">
                Locked target
              </span>
              <span className="text-sm font-semibold text-primary-text">
                {activePersona.title}
              </span>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <div className="rounded-[22px] border border-subtle-border bg-secondary-card/70 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-tertiary-text">
                  Priority
                </p>
                <p className="mt-2 text-sm font-semibold leading-6 text-primary-text">
                  {activePersona.title}
                </p>
              </div>
              <div className="rounded-[22px] border border-subtle-border bg-secondary-card/70 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-tertiary-text">
                  Attack lane
                </p>
                <p className="mt-2 text-sm font-semibold leading-6 text-primary-text">
                  {"X -> Reply -> DM"}
                </p>
              </div>
              <div className="rounded-[22px] border border-subtle-border bg-secondary-card/70 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-tertiary-text">
                  Trigger
                </p>
                <p className="mt-2 text-sm font-semibold leading-6 text-primary-text">
                  {activePersona.pains[0]}
                </p>
              </div>
            </div>

            <p className="mt-5 max-w-xl text-sm leading-6 text-secondary-text">
              {activePersona.lockline}
            </p>
          </div>

          <IcpCoverageSummaryCardWithCta className="xl:justify-self-end" />
        </div>
      </section>

      <section className="mt-8 rounded-[30px] border border-subtle-border bg-primary-card p-5 shadow-[0_18px_60px_rgba(25,28,29,0.08)] sm:p-6">
        <ConsoleSectionHeader
          eyebrow="Live ICP snapshot"
          title="Choose the segment"
          detail="Personas do not matter unless they become targets."
        />

        <div className="-mx-5 mt-6 overflow-x-auto px-5 pb-2 sm:mx-0 sm:px-0">
          <div className="flex gap-4 snap-x snap-mandatory sm:grid sm:grid-cols-2">
            {CORE_PERSONAS.map((persona) => (
              <PersonaCard
                key={persona.id}
                persona={persona}
                isActive={persona.id === activePersonaId}
                onSelect={() => setActivePersonaId(persona.id)}
              />
            ))}
          </div>
        </div>

        <Collapsible className="mt-5" defaultOpen={false}>
          <div className="rounded-[24px] border border-subtle-border bg-secondary-card/70 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-tertiary-text">
                  Exclusions
                </p>
                <p className="mt-2 text-sm leading-6 text-secondary-text">
                  Avoid - low ROI segments.
                </p>
              </div>
              <CollapsibleTrigger asChild>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="h-10 rounded-full px-4 text-[12px]"
                >
                  Show exclusions
                  <ChevronDown className="h-4 w-4" aria-hidden />
                </Button>
              </CollapsibleTrigger>
            </div>
            <CollapsibleContent className="data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down overflow-hidden">
              <div className="mt-4 flex flex-wrap gap-2">
                {EXCLUSIONS.map((exclusion) => (
                  <span
                    key={exclusion}
                    className="rounded-full border border-subtle-border bg-primary-card px-3 py-2 text-sm font-medium text-primary-text"
                  >
                    {exclusion}
                  </span>
                ))}
              </div>
            </CollapsibleContent>
          </div>
        </Collapsible>
      </section>

      <section className="mt-8 rounded-[30px] border border-subtle-border bg-primary-card p-5 shadow-[0_18px_60px_rgba(25,28,29,0.08)] sm:p-6">
        <ConsoleSectionHeader
          eyebrow="Signal layer"
          title="How we find them"
          detail="Keywords are dead. Filters decide the list."
          action={
            <Button
              asChild
              variant="secondary"
              size="sm"
              className="h-10 rounded-full px-4 text-[12px]"
            >
              <Link href={REFINE_ICP_HREF}>
                <SlidersHorizontal className="h-4 w-4" aria-hidden />
                Edit targeting logic
              </Link>
            </Button>
          }
        />

        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {SIGNAL_CHIPS.map((signal) => (
            <SignalChip
              key={signal.id}
              signal={signal}
              isEdited={editedSignals[signal.id] ?? false}
              onToggle={() =>
                setEditedSignals((current) => ({
                  ...current,
                  [signal.id]: !current[signal.id],
                }))
              }
            />
          ))}
        </div>
      </section>

      <section className="mt-8 rounded-[30px] border border-subtle-border bg-primary-card p-5 shadow-[0_18px_60px_rgba(25,28,29,0.08)] sm:p-6">
        <ConsoleSectionHeader
          eyebrow="Where to attack"
          title="Move where intent leaks"
          detail="Push the highest-signal channels first."
        />

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {CHANNEL_PLAYS.map((play) => (
            <ChannelCard key={play.id} play={play} />
          ))}
        </div>
      </section>

      <section className="mt-8 rounded-[30px] border border-subtle-border bg-primary-card p-5 shadow-[0_18px_60px_rgba(25,28,29,0.08)] sm:p-6">
        <ConsoleSectionHeader
          eyebrow="Messaging engine"
          title="What to say"
          detail="Copy it. Drop it into the run. Keep moving."
        />

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {CORE_PERSONAS.map((persona) => (
            <article
              key={persona.id}
              className={cn(
                "rounded-[28px] border p-5 transition-all duration-200 sm:p-6",
                persona.id === activePersonaId
                  ? "border-red/30 bg-red-bg/30"
                  : "border-subtle-border bg-secondary-card/70",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Badge
                    variant={persona.id === activePersonaId ? "red" : "subtle"}
                    className="w-fit px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.18em]"
                  >
                    {persona.id === "operators" ? "For Operators" : "For Creators"}
                  </Badge>
                  <h3 className="mt-4 font-seasonMix text-[1.6rem] font-medium leading-[0.95] tracking-[-0.03em] text-primary-text">
                    {persona.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActivePersonaId(persona.id)}
                  className="rounded-full border border-subtle-border bg-primary-card px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary-text transition-colors hover:border-red/20 hover:text-red"
                >
                  Focus
                </button>
              </div>

              <div className="mt-5 space-y-3">
                {MESSAGE_LINES[persona.id].map((line) => (
                  <MessageLineCard key={line} line={line} />
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-8 rounded-[30px] border border-subtle-border bg-primary-card p-5 shadow-[0_18px_60px_rgba(25,28,29,0.08)] sm:p-6">
        <ConsoleSectionHeader
          eyebrow="Content angles"
          title="Feed the attack"
          detail="Keep this tight. Publish proof. Then route replies into DMs."
          action={
            <Button
              asChild
              variant="secondary"
              size="sm"
              className="h-10 rounded-full px-4 text-[12px]"
            >
              <Link href={CONTENT_ANGLE_HREF}>
                <Rocket className="h-4 w-4" aria-hidden />
                Generate posts
              </Link>
            </Button>
          }
        />

        <div className="mt-6 flex flex-wrap gap-2.5">
          {CONTENT_ANGLES.map((angle) => (
            <span
              key={angle}
              className="rounded-full border border-subtle-border bg-secondary-card/70 px-4 py-2.5 text-sm font-medium text-primary-text"
            >
              {angle}
            </span>
          ))}
        </div>
      </section>

      <section className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <article className="rounded-[30px] border border-subtle-border bg-primary-card p-5 shadow-[0_18px_60px_rgba(25,28,29,0.08)] sm:p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-tertiary-text">
            Model confidence
          </p>
          <div className="mt-4 flex items-end gap-3">
            <p className="font-seasonMix text-[3.4rem] font-medium leading-none tracking-[-0.05em] text-primary-text">
              {MODEL_CONFIDENCE}%
            </p>
            <p className="pb-1 text-sm leading-6 text-secondary-text">
              Strong enough to move now.
            </p>
          </div>
          <ConfidenceRail value={MODEL_CONFIDENCE} className="mt-4 h-3" />
          <ul className="mt-5 space-y-2.5">
            {CONFIDENCE_NOTES.map((note) => (
              <li
                key={note}
                className="flex items-start gap-2 text-sm leading-6 text-primary-text"
              >
                <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-red" />
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </article>

        <article className="rounded-[30px] border border-subtle-border bg-primary-card p-5 shadow-[0_18px_60px_rgba(25,28,29,0.08)] sm:p-6">
          <ConsoleSectionHeader
            eyebrow="Gaps"
            title="What is still missing"
            detail="Good enough to launch. Not good enough to trust forever."
            action={
              <Button
                asChild
                variant="secondary"
                size="sm"
                className="h-10 rounded-full px-4 text-[12px]"
              >
                <Link href={DATA_QUALITY_HREF}>Improve data quality</Link>
              </Button>
            }
          />
          <ul className="mt-6 space-y-3">
            {MODEL_GAPS.map((gap) => (
              <li
                key={gap}
                className="rounded-[22px] border border-subtle-border bg-secondary-card/70 px-4 py-3 text-sm font-medium leading-6 text-primary-text"
              >
                {gap}
              </li>
            ))}
          </ul>
        </article>
      </section>

      <section
        id="deploy"
        className="mt-8 rounded-[30px] border border-subtle-border bg-primary-card p-5 shadow-[0_18px_60px_rgba(25,28,29,0.08)] sm:p-6"
      >
        <ConsoleSectionHeader
          eyebrow="Deploy"
          title="Launch actions"
          detail="Everything here should end in outreach."
        />

        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          {DEPLOY_ACTIONS.map((action) => {
            const Icon = action.icon;

            return (
              <article
                key={action.id}
                className="rounded-[24px] border border-subtle-border bg-secondary-card/70 p-4"
              >
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-red-bg text-red">
                  <Icon className="h-5 w-5" aria-hidden />
                </div>
                <h3 className="mt-4 text-base font-semibold leading-6 text-primary-text">
                  {action.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-secondary-text">
                  {action.detail}
                </p>
                <Button
                  asChild
                  variant="default"
                  size="sm"
                  className="mt-5 h-11 rounded-full px-4 text-[13px]"
                >
                  <Link href={action.href}>
                    {action.title}
                    <ArrowUpRight className="h-4 w-4" aria-hidden />
                  </Link>
                </Button>
              </article>
            );
          })}

          <article className="rounded-[24px] border border-subtle-border bg-secondary-card/70 p-4">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-red-bg text-red">
              <Users className="h-5 w-5" aria-hidden />
            </div>
            <h3 className="mt-4 text-base font-semibold leading-6 text-primary-text">
              Export ICP
            </h3>
            <p className="mt-2 text-sm leading-6 text-secondary-text">
              Ship the target brief as a portable text file.
            </p>
            <div className="mt-5">
              <ExportIcpButton persona={activePersona} />
            </div>
          </article>
        </div>

        <div className="mt-6 rounded-[24px] border border-red/20 bg-red-bg/40 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-red">
            Current target
          </p>
          <p className="mt-2 text-sm font-semibold leading-6 text-primary-text">
            {activePersona.title}
          </p>
          <p className="mt-2 text-sm leading-6 text-secondary-text">
            {activePersona.lockline}
          </p>
        </div>
      </section>

      <div className="sticky bottom-4 z-20 mt-6 sm:hidden">
        <div className="rounded-[26px] border border-subtle-border bg-primary-card/95 p-3 shadow-[0_20px_60px_rgba(25,28,29,0.18)] backdrop-blur">
          <div className="mb-3 flex items-center justify-between gap-3 px-1">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-tertiary-text">
                Ready now
              </p>
              <p className="truncate text-sm font-semibold text-primary-text">
                {activePersona.deployLabel}
              </p>
            </div>
            <span className="rounded-full border border-red/20 bg-red-bg px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-red">
              {MODEL_CONFIDENCE}% confidence
            </span>
          </div>
          <Button asChild className="h-12 w-full rounded-full text-[14px]">
            <Link href="/studio/dm-actions">Start outreach</Link>
          </Button>
        </div>
      </div>

      <section className="sr-only" aria-label="Sample accounts">
        <ul>
          {previewRows.map((row) => (
            <li key={row.handle}>@{row.handle}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
