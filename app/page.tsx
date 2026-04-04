"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { XIcon } from "@/public/icons/XIcon";
import { TgIcon } from "@/public/icons/TgIcon";
import {
  Loader2,
  ArrowUpRight,
  ChevronDown,
} from "@/components/icons";
import { useEffect, useRef, useState } from "react";
import { useTwitterDatabaseSync } from "@/hooks/useTwitterDatabaseSync";
import { useUser } from "@/lib/auth/context/user-context";
import { useRouter, useSearchParams } from "next/navigation";
import LogoFullIcon from "@/public/icons/LogoFullIcon";
import { useToast } from "@/hooks/use-toast";
import { useHeader } from "@/contexts/HeaderContext";
import { HackathonEthccCampaignCard } from "@/components/hackathon-ethcc-campaign-card";
import { getClerkLocalDevSetupMessage } from "@/lib/auth/environment";

type WorkspaceCardItem = {
  type: string;
  dot: string;
  title: string;
  description: string;
  badges: Array<{
    label: string;
    background: string;
    color: string;
  }>;
};

const WORKSPACE_TABS = [
  "Recommended",
  "Research",
  "Audience",
  "Creators",
  "Campaigns",
  "Outreach",
];

const WORKSPACE_CARDS: WorkspaceCardItem[] = [
  {
    type: "Research",
    dot: "var(--red)",
    title: "Competitor Moves",
    description: "Track launches, messaging shifts, and mindshare swings.",
    badges: [
      { label: "X", background: "#1f2937", color: "#ffffff" },
      { label: "TG", background: "#ff7b6a", color: "#ffffff" },
    ],
  },
  {
    type: "Audience",
    dot: "var(--red)",
    title: "Audience Segments",
    description: "Group the communities and buyer types shaping demand.",
    badges: [
      { label: "X", background: "#1f2937", color: "#ffffff" },
      { label: "DC", background: "#ff8d7f", color: "#ffffff" },
    ],
  },
  {
    type: "Creators",
    dot: "var(--red)",
    title: "Creator Shortlist",
    description: "Find high-fit creators and rank them by relevance.",
    badges: [
      { label: "CT", background: "#ff695d", color: "#ffffff" },
      { label: "X", background: "#1f2937", color: "#ffffff" },
    ],
  },
  {
    type: "Research",
    dot: "var(--red)",
    title: "Campaign Brief",
    description: "Turn intelligence into hooks, offers, tasks, and timing.",
    badges: [
      { label: "BR", background: "#ff7b6a", color: "#ffffff" },
      { label: "PL", background: "#0f172a", color: "#ffffff" },
    ],
  },
  {
    type: "Outreach",
    dot: "var(--red)",
    title: "Outreach Drafts",
    description:
      "Prepare creator DMs and partner outreach tailored to each lead.",
    badges: [
      { label: "DM", background: "#111827", color: "#ffffff" },
      { label: "EM", background: "#ff8979", color: "#ffffff" },
    ],
  },
  {
    type: "Campaigns",
    dot: "var(--red)",
    title: "Launch Checklist",
    description: "Line up tasks, approvals, and next steps before launch.",
    badges: [
      { label: "CK", background: "#111827", color: "#ffffff" },
      { label: "GO", background: "#ff9386", color: "#ffffff" },
    ],
  },
];

const FINDINGS = [
  { value: "12", label: "Competitor signals" },
  { value: "3", label: "Audience segments" },
  { value: "18", label: "Creator matches" },
];

const ACTIVITY_ITEMS = [
  { time: "2 minutes ago", label: "Formulate campaign brief" },
  { time: "43 seconds ago", label: "Build creator shortlist" },
  { time: "Just now", label: "Draft outreach sequence" },
];

const HERO_ACTION_WORDS = ["learn", "plan", "launch"] as const;

function hashSeed(input: string) {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function avatarDataUri(seed: string) {
  const palettes = [
    ["#cfdaf0", "#b8c7e7", "#3f4f70"],
    ["#dbe4f3", "#c7d3ea", "#485975"],
    ["#d7e6ff", "#bcd5ff", "#314a7a"],
    ["#d8f2e6", "#b7e7d0", "#2f5d4a"],
    ["#f2dcff", "#e4c4ff", "#5d3f7a"],
  ] as const;
  const idx = hashSeed(seed) % palettes.length;
  const [bgStart, bgEnd, fg] = palettes[idx];
  const eyeOffset = 10 + (hashSeed(`${seed}-eye`) % 4);
  const mouthWidth = 16 + (hashSeed(`${seed}-mouth`) % 7);
  const avatar = `
    <svg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'>
      <defs>
        <linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stop-color='${bgStart}'/>
          <stop offset='100%' stop-color='${bgEnd}'/>
        </linearGradient>
      </defs>
      <rect width='64' height='64' rx='32' fill='url(#g)'/>
      <circle cx='32' cy='38' r='14' fill='${fg}' fill-opacity='0.14'/>
      <circle cx='${32 - eyeOffset}' cy='26' r='2.4' fill='${fg}'/>
      <circle cx='${32 + eyeOffset}' cy='26' r='2.4' fill='${fg}'/>
      <rect x='${32 - mouthWidth / 2}' y='37' width='${mouthWidth}' height='3' rx='2' fill='${fg}'/>
    </svg>
  `.trim();

  return `data:image/svg+xml;utf8,${encodeURIComponent(avatar)}`;
}

/* ────────── Animated Background ────────── */
function AnimatedOrbs() {
  return (
    <div
      className="absolute inset-0 overflow-hidden pointer-events-none"
      aria-hidden="true"
    >
      <div
        className="absolute inset-0 dark:hidden"
        style={{
          backgroundImage:
            "radial-gradient(120% 85% at 50% -8%, rgba(0,0,0,0.055) 0%, rgba(0,0,0,0.02) 38%, transparent 72%), linear-gradient(180deg, rgba(0,0,0,0.012) 0%, rgba(0,0,0,0) 46%, rgba(0,0,0,0.015) 100%)",
        }}
      />
      <div
        className="absolute inset-0 hidden dark:block"
        style={{
          backgroundImage:
            "radial-gradient(120% 85% at 50% -8%, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0.025) 36%, transparent 72%), linear-gradient(180deg, rgba(255,255,255,0.012) 0%, rgba(255,255,255,0) 45%, rgba(255,255,255,0.018) 100%)",
        }}
      />
    </div>
  );
}

function WorkspaceCard({
  card,
  compact = false,
}: {
  card: WorkspaceCardItem;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden flex flex-col rounded-[20px] border border-[#e4e4e6] bg-[linear-gradient(180deg,#ffffff_0%,#f8f8fa_100%)] text-left shadow-[0_24px_42px_rgba(31,32,39,0.09),0_1px_0_rgba(255,255,255,0.86)_inset] ring-1 ring-white/70 dark:border-white/[0.08] dark:bg-[linear-gradient(180deg,#1b1e24_0%,#171a20_100%)] dark:shadow-[0_22px_44px_rgba(0,0,0,0.45)] dark:ring-white/[0.05]",
        compact ? "min-h-[126px] px-3 py-3" : "min-h-[108px] px-3 py-2.5",
      )}
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-14"
        style={{
          backgroundImage:
            "linear-gradient(180deg, rgba(132,133,141,0.12) 0%, rgba(132,133,141,0) 70%)",
        }}
      />

      <div
        className={cn(
          "relative z-[1] flex items-center justify-between font-body font-medium text-[#7b7d86] dark:text-[#a7a3ae]",
          compact ? "text-[8px]" : "text-[7.5px]",
        )}
      >
        <div className="flex items-center gap-2">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: card.dot }}
          />
          <span>{card.type}</span>
        </div>
        <ArrowUpRight
          className={cn(
            "text-[#a3a5af] dark:text-[#787684]",
            compact ? "h-3 w-3" : "h-2.5 w-2.5",
          )}
        />
      </div>

      <div className="relative z-[1] mt-2.5 flex items-start justify-between gap-2">
        <p
          className={cn(
            "font-heading font-medium tracking-[-0.03em] text-[#2b2326] dark:text-[#f3f1ee]",
            compact ? "text-[12px] leading-[1.15]" : "text-[13.5px] leading-[1.12]",
          )}
        >
          {card.title}
        </p>
        <div className="flex shrink-0 items-center pl-1">
          {card.badges.map((badge, index) => (
            <div
              key={badge.label}
              className={cn(
                "relative overflow-hidden rounded-full ring-2 ring-[#f1f2f6] dark:ring-[#1c1f26]",
                compact ? "h-5 w-5" : "h-[23px] w-[23px]",
                index > 0 ? (compact ? "-ml-1.5" : "-ml-1") : "",
              )}
            >
              <img
                src={avatarDataUri(`${card.title}-${badge.label}`)}
                alt={`${badge.label} profile`}
                className="h-full w-full object-cover"
                loading="lazy"
              />
              <span
                className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-full bg-black/55 px-1 text-[6px] font-semibold leading-[1.2] text-white"
                aria-hidden="true"
              >
                {badge.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      <p
        className={cn(
          "relative z-[1] mt-2 font-body text-[#676a73] dark:text-[#a4a1ab]",
          compact ? "text-[10.5px] leading-[1.4]" : "text-[11.5px] leading-[1.36]",
        )}
      >
        {card.description}
      </p>
    </div>
  );
}

function SummaryCard({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "rounded-[26px] border border-[#e4e4e8] bg-[linear-gradient(180deg,rgba(255,255,255,0.95)_0%,rgba(248,248,250,0.92)_100%)] p-4 shadow-[0_26px_48px_rgba(31,32,39,0.11),0_1px_0_rgba(255,255,255,0.82)_inset] backdrop-blur-xl dark:border-white/[0.08] dark:bg-[linear-gradient(180deg,rgba(24,27,34,0.95)_0%,rgba(19,22,29,0.9)_100%)] dark:shadow-[0_26px_56px_rgba(0,0,0,0.45)]",
        className,
      )}
    >
      <p className="font-heading text-[15px] md:text-[16px] font-medium tracking-[-0.03em] text-[#2f3138] dark:text-[#f3f1ee]">
        What Dopamyn found
      </p>
      <p className="mt-1 font-body text-[10px] text-[#858894] dark:text-[#9f9aa4]">
        Signals surfaced this week
      </p>

      <div className="mt-3 space-y-2 md:mt-3.5">
        {FINDINGS.map((item) => (
          <div
            key={item.label}
            className="flex items-center justify-between rounded-[16px] border border-[#e6e7ea] bg-[#f8f8fa] px-3 py-2.5 shadow-[0_8px_16px_rgba(31,32,39,0.05)] dark:border-white/[0.06] dark:bg-white/[0.06]"
          >
            <div className="flex items-center gap-3">
              <span className="h-2 w-2 rounded-full bg-red" />
              <span className="font-body text-[11px] text-[#666974] dark:text-[#beb8c3]">
                {item.label}
              </span>
            </div>
            <span className="font-heading text-[19px] font-medium tracking-[-0.03em] text-[#2f3138] dark:text-[#f3f1ee]">
              {item.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ReviewCard({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "rounded-[26px] border border-[#e4e4e8] bg-[linear-gradient(180deg,rgba(255,255,255,0.95)_0%,rgba(248,248,250,0.92)_100%)] p-4 shadow-[0_28px_52px_rgba(31,32,39,0.12),0_1px_0_rgba(255,255,255,0.82)_inset] backdrop-blur-xl dark:border-white/[0.08] dark:bg-[linear-gradient(180deg,rgba(24,27,34,0.95)_0%,rgba(19,22,29,0.9)_100%)] dark:shadow-[0_26px_56px_rgba(0,0,0,0.45)]",
        className,
      )}
    >
      <div className="inline-flex rounded-full border border-[#e0e1e6] bg-[#f5f5f8] px-3 py-1 font-body text-[9px] font-semibold uppercase tracking-[0.12em] text-[#7e818d] dark:border-white/[0.1] dark:bg-white/[0.08] dark:text-[#c6c1cb]">
        Prepared for review
      </div>
      <p className="mt-3 font-heading text-[12.5px] leading-[1.45] tracking-[-0.02em] text-[#2d2528] dark:text-[#f3f1ee]">
        I&apos;ll analyze your market, identify the highest-potential audience
        segments, shortlist relevant creators, and draft campaign outreach for
        approval.
      </p>

      <div className="mt-3 rounded-[18px] border border-[#e6e7ea] bg-[#f8f8fa] p-3 shadow-[0_10px_18px_rgba(31,32,39,0.05)] dark:border-white/[0.06] dark:bg-white/[0.06]">
        <div className="space-y-2">
          {ACTIVITY_ITEMS.map((item) => (
            <div key={item.label} className="text-left">
              <p className="ml-4 font-body text-[9px] text-[#8c8f99] dark:text-[#97939f]">
                {item.time}
              </p>
              <div className="mt-1 flex items-center justify-between gap-3 font-body text-[11px] text-[#3a373d] dark:text-[#ebe8e3]">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-red" />
                  <span>{item.label}</span>
                </div>
                <ChevronDown className="h-3 w-3 text-[#7d7782] dark:text-[#97939f]" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3 rounded-[18px] border border-[#e1e3e8] bg-white/90 px-3.5 py-2.5 shadow-[0_8px_16px_rgba(31,32,39,0.05)] dark:border-white/[0.06] dark:bg-white/[0.04] dark:shadow-none">
        <span className="flex-1 font-body text-[11px] text-[#8d909b] dark:text-[#9c98a4]">
          Plan a creator campaign for our next launch...
        </span>
        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-red text-white shadow-[0_8px_14px_rgba(255,79,71,0.18)] dark:bg-[#f3f1ee] dark:text-[#181a20] dark:shadow-none">
          <ArrowUpRight className="h-3.5 w-3.5" />
        </div>
      </div>
    </div>
  );
}

function DesktopProductIllustration({ mounted }: { mounted: boolean }) {
  return (
    <div className="mx-auto w-full max-w-[1180px]">
      <div className="rounded-[44px]">
        <div
          className={cn(
            "relative h-[520px] transition-all duration-1000 ease-out",
            mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6",
          )}
        >
          <div
            className="absolute left-1/2 top-[20px] h-[438px] w-[80%] min-w-[860px] -translate-x-1/2 rounded-[48px] blur-[36px]"
            style={{
              backgroundImage:
                "radial-gradient(ellipse at 50% 12%, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.025) 45%, rgba(255,255,255,0) 74%)",
            }}
          />

          <div className="absolute left-1/2 top-[22px] h-[430px] w-[78%] min-w-[820px] -translate-x-1/2 rounded-[42px] border border-[#e5e3e1] bg-[linear-gradient(180deg,#f6f5f4_0%,#f1efee_100%)] shadow-[0_44px_96px_rgba(36,33,31,0.14),0_1px_0_rgba(255,255,255,0.82)_inset] dark:border-white/[0.08] dark:bg-[linear-gradient(180deg,#1f232c_0%,#171b22_100%)] dark:shadow-[0_36px_90px_rgba(0,0,0,0.5)]">
            <div className="absolute inset-0 rounded-[42px] bg-[radial-gradient(circle_at_50%_-20%,rgba(255,255,255,0.38)_0%,rgba(255,255,255,0.12)_48%,transparent_74%)] dark:bg-[radial-gradient(circle_at_50%_-20%,rgba(255,255,255,0.09)_0%,rgba(255,255,255,0.03)_52%,transparent_74%)]" />

            <div className="relative flex h-full flex-col px-12 pb-8 pt-8">
              <div className="mt-2 flex justify-center gap-1.5">
                {WORKSPACE_TABS.map((tab, index) => (
                  <div
                    key={tab}
                    className={cn(
                      "rounded-full px-3.5 py-1 font-body text-[9px] font-medium",
                      index === 0
                        ? "border border-red/35 bg-red/10 text-red shadow-[0_8px_14px_rgba(218,50,57,0.18)] dark:border-red/45 dark:bg-red/20 dark:text-red dark:shadow-[0_8px_14px_rgba(255,98,103,0.22)]"
                        : "text-[#7f828c] dark:text-[#9c99a6]",
                    )}
                  >
                    {tab}
                  </div>
                ))}
              </div>

              <div className="mx-auto mt-5 grid w-full max-w-[840px] content-start grid-cols-3 gap-4">
                {WORKSPACE_CARDS.map((card) => (
                  <WorkspaceCard key={card.title} card={card} />
                ))}
              </div>
            </div>
          </div>

          <SummaryCard className="absolute left-[12px] top-[144px] w-[238px]" />
          <ReviewCard className="absolute right-[8px] top-[172px] w-[298px]" />
        </div>
      </div>
    </div>
  );
}

function MobileProductIllustration({ mounted }: { mounted: boolean }) {
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-[390px] space-y-3 transition-all duration-1000 ease-out",
        mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6",
      )}
    >
      <div className="rounded-[30px] border border-[#e5e3e1] bg-[linear-gradient(180deg,#f6f5f4_0%,#f1efee_100%)] p-4 shadow-[0_28px_52px_rgba(36,33,31,0.14),0_1px_0_rgba(255,255,255,0.82)_inset] dark:border-white/[0.08] dark:bg-[linear-gradient(180deg,#1f232c_0%,#171b22_100%)] dark:shadow-[0_26px_60px_rgba(0,0,0,0.34)]">
        <div className="text-center text-[#25242c] dark:text-[#f3f1ee]">
          <div className="mt-1 flex gap-1.5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {WORKSPACE_TABS.map((tab, index) => (
              <div
                key={tab}
                className={cn(
                  "shrink-0 rounded-full px-3 py-1.5 font-body text-[10px] font-medium",
                  index === 0
                    ? "border border-red/35 bg-red/10 text-red shadow-[0_6px_12px_rgba(218,50,57,0.16)] dark:border-red/45 dark:bg-red/20 dark:text-red dark:shadow-[0_6px_12px_rgba(255,98,103,0.2)]"
                    : "text-[#7f828c] dark:text-[#9c99a6]",
                )}
              >
                {tab}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {WORKSPACE_CARDS.map((card) => (
            <WorkspaceCard key={card.title} card={card} compact />
          ))}
        </div>
      </div>

      <SummaryCard />
      <ReviewCard />
    </div>
  );
}

/* ────────── Product Illustration ────────── */
function ProductIllustration() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 200);
    return () => clearTimeout(t);
  }, []);

  return (
    <>
      <div className="hidden md:block">
        <DesktopProductIllustration mounted={mounted} />
      </div>
      <div className="md:hidden">
        <MobileProductIllustration mounted={mounted} />
      </div>
    </>
  );
}

export default function LandingPage() {
  const {
    login,
    isProcessing,
    isLoading: twitterLoading,
    isAuthenticated,
  } = useTwitterDatabaseSync();
  const { user, isLoading: userLoading } = useUser();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const { setHeaderContent } = useHeader();
  const hasShownLoginFailedToastRef = useRef(false);
  const [mounted, setMounted] = useState(false);
  const [heroActionIndex, setHeroActionIndex] = useState(0);
  const [clerkLocalDevMessage, setClerkLocalDevMessage] = useState<
    string | null
  >(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setClerkLocalDevMessage(
      getClerkLocalDevSetupMessage({
        publishableKey: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
        hostname: window.location.hostname,
      }),
    );
  }, []);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setHeroActionIndex((prev) => (prev + 1) % HERO_ACTION_WORDS.length);
    }, 2100);

    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    setHeaderContent(null);

    return () => {
      setHeaderContent(null);
    };
  }, [setHeaderContent]);

  const isRedirecting =
    !twitterLoading && !userLoading && isAuthenticated && !!user;

  useEffect(() => {
    if (isRedirecting) {
      const onboardingCompleted = (() => {
        const value = user?.onboarding_completed;
        if (typeof value === "boolean") return value;
        if (typeof value === "number") return value === 1;
        if (typeof value === "string") {
          const normalized = value.trim().toLowerCase();
          return normalized === "true" || normalized === "1";
        }
        return true;
      })();

      router.push("/home");
    }
  }, [isRedirecting, router, user?.onboarding_completed]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (hasShownLoginFailedToastRef.current) return;

    const loginFailedInUrl = searchParams.get("login") === "failed";
    const loginFailedInSession =
      window.sessionStorage.getItem("oauth_login_failed") === "1";

    if (!loginFailedInUrl && !loginFailedInSession) return;

    hasShownLoginFailedToastRef.current = true;
    window.sessionStorage.removeItem("oauth_login_failed");

    toast({
      title: "Login failed",
      description: "𝕏 login was cancelled or failed. Please try again.",
      variant: "destructive",
    });

    if (loginFailedInUrl) {
      const nextParams = new URLSearchParams(searchParams.toString());
      nextParams.delete("login");
      const nextQuery = nextParams.toString();
      router.replace(nextQuery ? `/?${nextQuery}` : "/");
    }
  }, [router, searchParams, toast]);

  const handleLoginClick = () => {
    if (clerkLocalDevMessage) {
      toast({
        title: "Sign-in unavailable in this environment",
        description: clerkLocalDevMessage,
        variant: "destructive",
      });
      return;
    }
    login();
  };

  if (isAuthenticated && (twitterLoading || userLoading || isRedirecting)) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-primary-bg">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 text-red animate-spin" />
          <p className="text-sm text-secondary-text">
            {isRedirecting ? "Redirecting…" : "Loading your account…"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-[var(--app-content-height)] overflow-hidden bg-primary-bg">
      <AnimatedOrbs />

      <section className="relative z-10 h-full overflow-visible px-4 pb-0 pt-4 md:px-6 md:pt-6">
        <div className="mx-auto flex h-full w-full max-w-6xl flex-col">
          <div className="flex h-full min-h-0 flex-1 flex-col items-center pt-6 text-center md:pt-9 lg:pt-10">
            {clerkLocalDevMessage ? (
              <div
                role="alert"
                className="mb-4 w-full max-w-xl rounded-2xl border border-amber-500/35 bg-amber-500/[0.12] px-4 py-3 text-left shadow-sm dark:border-amber-400/25 dark:bg-amber-400/[0.08]"
              >
                <p className="font-heading text-sm font-semibold text-primary-text">
                  Local sign-in is blocked or misconfigured
                </p>
                <p className="mt-1.5 font-body text-xs leading-relaxed text-secondary-text">
                  {clerkLocalDevMessage}
                </p>
              </div>
            ) : null}

            <div
              className={cn(
                "flex items-center justify-center transition-all duration-700 ease-out",
                mounted
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 -translate-y-2",
              )}
            >
              <LogoFullIcon
                width="160"
                height="34"
              />
            </div>

            <h1
              className={cn(
                "font-heading text-balance mt-5 max-w-[860px] text-3xl font-normal leading-[0.94] tracking-[-0.045em] text-primary-text transition-all duration-700 ease-out delay-200 sm:text-4xl md:mt-6 md:text-5xl",
                mounted
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4",
              )}
              style={{
                fontFamily: "SeasonMix, SeasonVariable, system-ui, sans-serif",
                fontWeight: 400,
              }}
            >
              <span className="block">Work with an agentic growth team</span>
              <span className="mt-1 inline-flex items-baseline justify-center gap-[0.14em] whitespace-nowrap text-red">
                <span>to</span>
                <span className="relative inline-block align-baseline text-center">
                  <span className="invisible block select-none px-[0.02em]">
                    launch
                  </span>
                  <span
                    key={HERO_ACTION_WORDS[heroActionIndex]}
                    className="hero-word-swap absolute inset-0 grid place-items-center"
                  >
                    {HERO_ACTION_WORDS[heroActionIndex]}
                  </span>
                </span>
                <span>faster</span>
              </span>
            </h1>

            <p
              className={cn(
                "mx-auto mt-4 max-w-[320px] text-[15px] font-medium leading-[1.55] text-secondary-text transition-all duration-700 ease-out delay-300 sm:max-w-[460px] md:max-w-[920px] lg:whitespace-nowrap",
                mounted
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4",
              )}
              style={{
                fontFamily: "SeasonSans, SeasonVariable, system-ui, sans-serif",
                fontWeight: 500,
                fontSize: "15px",
              }}
            >
              AI agents turn market and audience intelligence into campaigns and
              outreach.
            </p>

            <div
              className={cn(
                "mt-8 flex flex-wrap items-center justify-center gap-3 transition-all duration-700 ease-out [transition-delay:400ms]",
                mounted
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4",
              )}
            >
              <Button
                onClick={handleLoginClick}
                disabled={
                  isProcessing || twitterLoading || userLoading || isRedirecting
                }
                className="h-11 rounded-full px-6 text-sm font-semibold shadow-md transition-shadow hover:shadow-lg"
              >
                <span className="flex items-center justify-center gap-2">
                  {mounted &&
                    (userLoading || isProcessing || isRedirecting) && (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    )}
                  {!mounted || (!userLoading && !isProcessing && !isRedirecting)
                    ? "Get started with"
                    : userLoading
                      ? "Checking..."
                      : isRedirecting
                        ? "Redirecting..."
                        : "Logging in..."}
                  {(!mounted ||
                    (!userLoading && !isProcessing && !isRedirecting)) && (
                    <XIcon color="var(--inverse-text)" width="16" height="16" />
                  )}
                </span>
              </Button>
            </div>

            <div
              className={cn(
                "mt-5 flex flex-wrap items-center justify-center gap-5 transition-all duration-700 ease-out [transition-delay:450ms]",
                mounted
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4",
              )}
            >
              <a
                href="https://x.com/Dopamyn_fun"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-body text-[14px] font-semibold text-secondary-text underline-offset-4 transition-colors hover:text-red hover:underline"
              >
                Follow on
                <XIcon width={15} height={15} />
              </a>
              <a
                href="https://t.co/NGldDE2RIn"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-body text-[14px] font-semibold text-secondary-text underline-offset-4 transition-colors hover:text-red hover:underline"
              >
                Join Telegram
                <TgIcon width={15} height={15} />
              </a>
            </div>

            <div
              className={cn(
                "mt-10 flex w-full justify-center px-2 transition-all duration-700 ease-out [transition-delay:480ms]",
                mounted
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-4",
              )}
            >
              <HackathonEthccCampaignCard />
            </div>

            <div
              className={cn(
                "mt-[56px] flex min-h-0 w-full flex-1 items-start justify-center overflow-visible transition-all duration-1000 ease-out delay-500 md:mt-[56px] md:items-start",
                mounted ? "opacity-100 scale-100" : "opacity-0 scale-95",
              )}
            >
              <div className="w-full md:scale-[0.98] lg:scale-[1.03]">
                <ProductIllustration />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
