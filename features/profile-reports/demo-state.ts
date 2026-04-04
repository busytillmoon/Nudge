import {
  MessageSquare,
  Repeat,
  Rocket,
  Sparkles,
  Target,
  Users,
} from "@/components/icons";
import { FLAGSHIP_REPORTS, PROFILE_REPORTS, ROADMAP_REPORTS } from "./config";
import type {
  FounderJourneyBrief,
  FounderJourneyStage,
  FounderJourneyTopic,
  ProfileReportDefinition,
  ReportActivityItem,
  ReportDailyBrief,
  ReportKpiDelta,
  ReportRecommendedAction,
} from "./types";

export type ProfileReportSignals = {
  competitors: boolean;
  audiences: boolean;
  workflows: boolean;
  canAccessTargetTokenBuyers: boolean;
  competitorCount: number;
  audienceCount: number;
  workflowCount: number;
};

export type IcpCoverageSnapshot = {
  segmentLabel: string;
  totalFollowers: number;
  totalAddressableUsers: number;
  warmAccounts: number;
  contactedAccounts: number;
  repliedAccounts: number;
  engagedAccounts: number;
  deltaPctPoints: number;
};

export type IcpCoverageAction = ReportRecommendedAction & {
  step: string;
  channel: string;
  assistantMessage: string;
  userPrompt: string;
  blocker: string;
  expectedLift: string;
};

export type CommunityQualityInputs = {
  score: number;
  max: number;
  followersTotal: number;
  smartsTotal: number;
  kolsTotal: number;
  tradersTotal: number;
  verifiedTotal: number;
  topRegions?: Record<string, number> | null;
  categoryData?: Record<string, number> | null;
  valueAccountsData?: Record<string, number> | null;
  engagementMetric?: string;
};

export type CommunityInsight = {
  scoreBand: string;
  scoreDeltaLabel: string;
  summary: string;
  kpis: Array<{
    id: string;
    label: string;
    value: string;
    helperText: string;
  }>;
  blockers: string[];
  recommendedActions: ReportRecommendedAction[];
  activity: ReportActivityItem[];
};

export type CompetitiveGapSnapshot = {
  whitespaceScore: number;
  summary: string;
  metrics: Array<{
    id: string;
    label: string;
    value: string;
    helperText: string;
  }>;
  segments: Array<{
    id: string;
    title: string;
    description: string;
    value: string;
  }>;
  actions: ReportRecommendedAction[];
  activity: ReportActivityItem[];
  setupSuggestions: string[];
};

const REPORT_LOOKUP = new Map(PROFILE_REPORTS.map((report) => [report.id, report]));

export const ICP_COVERAGE_SNAPSHOT: IcpCoverageSnapshot = {
  segmentLabel: "Web3 growth teams",
  totalFollowers: 10_000,
  totalAddressableUsers: 20_000,
  warmAccounts: 980,
  contactedAccounts: 240,
  repliedAccounts: 88,
  engagedAccounts: 52,
  deltaPctPoints: 1.3,
};

export type IcpCoverageTopMatch = {
  handle: string;
  avatarInitial: string;
  followersLabel: string;
  matchPct: number;
};

/** Sample top ICP rows for the actionable coverage layout (demo data). */
export const ICP_COVERAGE_TOP_MATCHES: IcpCoverageTopMatch[] = [
  {
    handle: "vitalik_dev",
    avatarInitial: "V",
    followersLabel: "142K",
    matchPct: 98,
  },
  {
    handle: "solana_builder",
    avatarInitial: "S",
    followersLabel: "89K",
    matchPct: 96,
  },
  {
    handle: "defi_analyst",
    avatarInitial: "D",
    followersLabel: "54K",
    matchPct: 94,
  },
  {
    handle: "growth_ops_maya",
    avatarInitial: "M",
    followersLabel: "32K",
    matchPct: 92,
  },
  {
    handle: "nft_strategist",
    avatarInitial: "N",
    followersLabel: "28K",
    matchPct: 91,
  },
  {
    handle: "zk_researcher",
    avatarInitial: "Z",
    followersLabel: "19K",
    matchPct: 90,
  },
];

/** Demo token-buyer segment rows — same shape as ICP matches, different accounts. */
export const TOKEN_BUYER_TOP_MATCHES: IcpCoverageTopMatch[] = [
  {
    handle: "whale_watch_eth",
    avatarInitial: "W",
    followersLabel: "210K",
    matchPct: 99,
  },
  {
    handle: "token_maxi_alex",
    avatarInitial: "A",
    followersLabel: "76K",
    matchPct: 97,
  },
  {
    handle: "dex_trader_mia",
    avatarInitial: "M",
    followersLabel: "48K",
    matchPct: 95,
  },
  {
    handle: "airdrop_hunter_jo",
    avatarInitial: "J",
    followersLabel: "41K",
    matchPct: 93,
  },
  {
    handle: "l2_rotator",
    avatarInitial: "L",
    followersLabel: "29K",
    matchPct: 92,
  },
  {
    handle: "perps_sam",
    avatarInitial: "S",
    followersLabel: "22K",
    matchPct: 90,
  },
];

const ICP_ACTION_BLUEPRINTS: Array<
  Omit<IcpCoverageAction, "priority" | "reportId"> & {
    score: (snapshot: IcpCoverageSnapshot) => number;
  }
> = [
  {
    id: "warm-dm",
    step: "01",
    title: "Run a warm DM sprint",
    description:
      "Start with the right accounts already close to you before spending energy on colder reach.",
    channel: "Warm outreach",
    icon: MessageSquare,
    ctaHref: "/studio/dm-actions",
    ctaLabel: "Launch DM campaign",
    assistantMessage:
      "I can draft the messages, split the list into batches, and line up the first outreach run.",
    userPrompt: "Plan a warm DM sprint for the right-fit accounts already within reach.",
    blocker: "Too many reachable accounts still have not heard from you directly.",
    expectedLift: "Expected lift: +8 to +12 pts in contact coverage across warm accounts.",
    impactLabel: "Increase direct conversations fastest",
    status: "ready",
    score: (snapshot) =>
      70 +
      ((snapshot.warmAccounts - snapshot.contactedAccounts) /
        Math.max(snapshot.warmAccounts, 1)) *
        20,
  },
  {
    id: "reply-wave",
    step: "02",
    title: "Run a reply wave",
    description:
      "Show up where right-fit accounts are already talking and stack lighter touches before outreach.",
    channel: "Organic distribution",
    icon: Repeat,
    ctaHref: "/studio/reply-actions",
    ctaLabel: "Start reply workflow",
    assistantMessage:
      "I can turn this into a reply workflow with priority accounts, daily prompts, and tone guidance.",
    userPrompt: "Set up a reply wave for right-fit accounts still outside our reach.",
    blocker: "Too little reply coverage means awareness is not compounding outside the warm list.",
    expectedLift: "Expected lift: +1.0 to +1.4 pts in ICP coverage over the next cycle.",
    impactLabel: "Create repeated touches outside the warm list",
    status: "ready",
    score: (snapshot) =>
      60 +
      ((snapshot.contactedAccounts - snapshot.repliedAccounts) /
        Math.max(snapshot.contactedAccounts, 1)) *
        18,
  },
  {
    id: "creator-burst",
    step: "03",
    title: "Launch a creator explainer burst",
    description: "Use trusted voices to close the credibility gap with the wider market.",
    channel: "Paid awareness",
    icon: Rocket,
    ctaHref: "/studio/campaigns/create/new",
    ctaLabel: "Create creator campaign",
    assistantMessage:
      "I can outline the creator brief, the incentive structure, and the first version of the campaign.",
    userPrompt: "Create the creator explainer burst for this ICP.",
    blocker: "The unreachable market is still too large for direct touches alone.",
    expectedLift: "Expected lift: +3.0 pts top-of-funnel ICP reach.",
    impactLabel: "Expand reach into the untouched market",
    status: "ready",
    score: (snapshot) =>
      48 +
      ((snapshot.totalAddressableUsers - snapshot.warmAccounts) /
        Math.max(snapshot.totalAddressableUsers, 1)) *
        24,
  },
  {
    id: "follow-campaign",
    step: "04",
    title: "Launch a qualified follow campaign",
    description: "Use incentives to attract the right accounts instead of generic follower volume.",
    channel: "Incentivized growth",
    icon: Users,
    ctaHref: "/studio/campaigns/create/new",
    ctaLabel: "Design follow campaign",
    assistantMessage:
      "I can shape the follow campaign so it attracts qualified accounts instead of vanity volume.",
    userPrompt: "Design the qualified follow campaign for this ICP.",
    blocker: "ICP discovery is working, but too few target accounts convert into warm reach.",
    expectedLift: "Expected lift: +250 to +400 net new warm ICP accounts.",
    impactLabel: "Increase warm reach with better-fit accounts",
    status: "ready",
    score: (snapshot) =>
      44 +
      ((snapshot.totalAddressableUsers - snapshot.warmAccounts) /
        Math.max(snapshot.totalAddressableUsers, 1)) *
        18,
  },
  {
    id: "proof-content",
    step: "05",
    title: "Ship a proof-content sprint",
    description:
      "Publish proof-heavy assets that help the market understand why the product matters.",
    channel: "Owned content",
    icon: Sparkles,
    ctaHref: "/chat",
    ctaLabel: "Open content chat",
    assistantMessage:
      "I can generate a proof-heavy content sprint tied to this segment's most urgent jobs-to-be-done.",
    userPrompt: "Write the proof content sprint for this ICP.",
    blocker: "The market needs sharper proof before it converts from awareness into engagement.",
    expectedLift: "Expected lift: stronger reply and DM acceptance rates.",
    impactLabel: "Improve conversion from attention to replies",
    status: "ready",
    score: (snapshot) =>
      38 +
      ((snapshot.repliedAccounts - snapshot.engagedAccounts) /
        Math.max(snapshot.repliedAccounts, 1)) *
        18,
  },
  {
    id: "intro-map",
    step: "06",
    title: "Build an intro map",
    description: "Use founders, investors, partners, and mutuals to open the hardest doors faster.",
    channel: "Relationship-led",
    icon: Target,
    ctaHref: "/chat",
    ctaLabel: "Open intro planning chat",
    assistantMessage:
      "I can map the intro strategy, suggest who to approach first, and turn it into a simple plan.",
    userPrompt: "Build the intro map for this ICP.",
    blocker: "A subset of high-value targets will need warm intros, not just workflow volume.",
    expectedLift: "Expected lift: higher reply quality on the top accounts.",
    impactLabel: "Unlock the hardest high-value accounts",
    status: "ready",
    score: (snapshot) =>
      34 +
      ((snapshot.warmAccounts - snapshot.engagedAccounts) /
        Math.max(snapshot.warmAccounts, 1)) *
        14,
  },
];

function getReport(reportId: string): ProfileReportDefinition {
  const report = REPORT_LOOKUP.get(reportId);
  if (!report) {
    throw new Error(`Unknown report id: ${reportId}`);
  }
  return report;
}

function formatPercent(value: number) {
  return `${Number(value.toFixed(1)).toString()}%`;
}

function formatCompact(value: number) {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function formatFull(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function ratioToPercent(numerator: number, denominator: number) {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) {
    return 0;
  }

  const percent = (numerator / denominator) * 100;
  return Math.min(100, Math.max(0, percent));
}

function getTopEntry(
  record: Record<string, number> | null | undefined
): [string, number] | null {
  if (!record || Object.keys(record).length === 0) return null;
  return Object.entries(record).sort((a, b) => b[1] - a[1])[0] ?? null;
}

export function buildIcpCoverageStats(snapshot: IcpCoverageSnapshot = ICP_COVERAGE_SNAPSHOT) {
  const coverageRate = ratioToPercent(snapshot.warmAccounts, snapshot.totalAddressableUsers);
  const followerFitRate = ratioToPercent(snapshot.warmAccounts, snapshot.totalFollowers);
  const contactCoverageRate = ratioToPercent(snapshot.contactedAccounts, snapshot.warmAccounts);
  const replyCoverageRate = ratioToPercent(snapshot.repliedAccounts, snapshot.warmAccounts);
  const engagementRate = ratioToPercent(snapshot.engagedAccounts, snapshot.warmAccounts);
  const untouchedAccounts = Math.max(snapshot.totalAddressableUsers - snapshot.warmAccounts, 0);

  return {
    coverageRate,
    followerFitRate,
    contactCoverageRate,
    replyCoverageRate,
    engagementRate,
    untouchedAccounts,
  };
}

export function buildIcpCoverageActions(
  snapshot: IcpCoverageSnapshot = ICP_COVERAGE_SNAPSHOT
): IcpCoverageAction[] {
  return ICP_ACTION_BLUEPRINTS.map((action) => ({
    ...action,
    reportId: "target-users",
    priority: action.score(snapshot),
  }))
    .sort((a, b) => b.priority - a.priority)
    .map((action, index) => ({
      ...action,
      step: `${index + 1}`.padStart(2, "0"),
    }));
}

export function buildIcpCoverageBlockers(
  snapshot: IcpCoverageSnapshot = ICP_COVERAGE_SNAPSHOT
) {
  const stats = buildIcpCoverageStats(snapshot);

  return [
    `Only ${formatPercent(stats.contactCoverageRate)} of warm ICP accounts have a direct touch so far.`,
    `Reply coverage is still ${formatPercent(stats.replyCoverageRate)}, which limits repeated exposure.`,
    `${formatFull(stats.untouchedAccounts)} target accounts still sit outside current reach.`,
  ];
}

export function buildDailyBrief(signals: ProfileReportSignals): ReportDailyBrief {
  const icpStats = buildIcpCoverageStats();
  const icpReport = getReport("target-users");
  const communityReport = getReport("community");
  const competitorsReport = getReport("competitors");

  const movers: ReportKpiDelta[] = [
    {
      id: "icp-coverage",
      reportId: icpReport.id,
      label: icpReport.uiTitle,
      value: formatPercent(icpStats.coverageRate),
      changeLabel: `+${ICP_COVERAGE_SNAPSHOT.deltaPctPoints.toFixed(1)} pts`,
      trend: "up",
      insight: `${formatFull(ICP_COVERAGE_SNAPSHOT.warmAccounts)} right-fit accounts are already within reach. The next gain is turning more of them into direct conversations.`,
      href: icpReport.href,
    },
    {
      id: "community-quality",
      reportId: communityReport.id,
      label: communityReport.uiTitle,
      value: "6.8/10",
      changeLabel: "+0.4 pts",
      trend: "up",
      insight: "Audience quality is improving, but trusted voices and repeat engagement still need more depth.",
      href: communityReport.href,
    },
    {
      id: "competitive-gaps",
      reportId: competitorsReport.id,
      label: competitorsReport.uiTitle,
      value: signals.competitors ? `${Math.max(signals.competitorCount * 14, 42)}` : "Setup",
      changeLabel: signals.competitors ? "+12 whitespace accounts" : "Needs benchmarks",
      trend: signals.competitors ? "up" : "steady",
      insight: signals.competitors
        ? "Benchmarks are live. Use them to spot valuable accounts competitors reach and you do not."
        : "Add benchmark accounts so the brief can show who competitors reach and you do not.",
      href: competitorsReport.href,
    },
  ];

  const recommendedActions: ReportRecommendedAction[] = [
    buildIcpCoverageActions()[0],
    {
      id: "community-reply-wave",
      reportId: "community",
      title: "Run a reply wave with high-signal accounts",
      description:
        "Show up in front of the smartest followers and creators already close to your market.",
      impactLabel: "Increase repeat engagement from the people most likely to amplify you",
      ctaLabel: "Open reply workflow",
      ctaHref: "/studio/reply-actions",
      status: "ready",
      priority: 76,
      icon: Repeat,
    },
    signals.competitors
      ? {
          id: "competitor-whitespace",
          reportId: "competitors",
          title: "Review competitor whitespace",
          description:
            "Turn competitor overlap into a shortlist of valuable accounts you should reach next.",
          impactLabel: "Turn benchmark gaps into target accounts",
          ctaLabel: "Open competitive gaps",
          ctaHref: competitorsReport.href,
          status: "ready",
          priority: 74,
          icon: Target,
        }
      : {
          id: "competitor-setup",
          reportId: "competitors",
          title: "Add your first benchmark set",
          description:
            "Add 3-5 competitors so the brief can show who they reach and you do not.",
          impactLabel: "Unlock competitor comparisons",
          ctaLabel: "Add competitors",
          ctaHref: competitorsReport.href,
          status: "setup",
          priority: 72,
          icon: Users,
        },
  ].sort((a, b) => b.priority - a.priority);

  const activity: ReportActivityItem[] = [
    {
      id: "activity-1",
      reportId: "target-users",
      title: "ICP list refreshed",
      detail: `${formatFull(ICP_COVERAGE_SNAPSHOT.warmAccounts)} right-fit accounts were re-scored using the latest audience signals.`,
      statusLabel: "Synced",
      timeLabel: "10 minutes ago",
      impact: "The next warm outreach batch is ready.",
    },
    {
      id: "activity-2",
      reportId: "community",
      title: "Audience quality refreshed",
      detail:
        "Follower quality, creator density, and concentration flags were recalculated from the latest data.",
      statusLabel: "Analyzed",
      timeLabel: "28 minutes ago",
      impact: "Community actions are ready to prioritize.",
    },
    {
      id: "activity-3",
      reportId: "competitors",
      title: signals.competitors ? "Benchmark check complete" : "No benchmark set yet",
      detail: signals.competitors
        ? `${signals.competitorCount} benchmark accounts are ready for gap review.`
        : "Add competitor accounts to see which valuable accounts they reach and you do not.",
      statusLabel: signals.competitors ? "Ready" : "Setup",
      timeLabel: "1 hour ago",
      impact: signals.competitors
        ? "You can prioritize competitor gaps today."
        : "Competitive context is still missing from the brief.",
    },
  ];

  return {
    headline: "Daily AI Brief",
    subheadline:
      "See what changed, why it matters, and the next action most likely to move the number.",
    movers,
    recommendedActions,
    activity,
  };
}

export function buildFounderJourney(
  signals: ProfileReportSignals
): FounderJourneyBrief {
  const dailyBrief = buildDailyBrief(signals);
  const leadAction = dailyBrief.recommendedActions[0];
  const competitiveStatus = signals.competitors ? "improving" : "not-started";
  const strategyStatus = signals.workflows ? "improving" : "not-started";
  const tokenStatus = signals.canAccessTargetTokenBuyers ? "later" : "token-only";

  const stages: FounderJourneyStage[] = [
    {
      id: "market-basics",
      title: "Find Your Market",
      subtitle: "Make sure the right people actually care.",
      learningGoal:
        "A founder should be able to name the right people, the message that lands with them, and the gap between their product and the competition.",
      topics: [
        {
          id: "journey-icp-coverage",
          title: "ICP Coverage",
          stageId: "market-basics",
          kpiLabel: "Reachable ICP coverage",
          description: "See whether the right people are already within reach.",
          whyItMatters:
            "If the right people are not within reach, every later growth move gets harder and more expensive.",
          goodLooksLike:
            "A growing pool of warm accounts, with more of them contacted and replying each week.",
          decisionPrompt: "Are we reaching the right people yet, or just collecting broad attention?",
          status: "start-here",
          href: getReport("target-users").href,
        },
        {
          id: "journey-message-resonance",
          title: "Message Resonance",
          stageId: "market-basics",
          kpiLabel: "Message resonance",
          description: "See whether people understand the problem you solve.",
          whyItMatters:
            "If the message is fuzzy, every post, ad, creator brief, and sales conversation performs worse.",
          goodLooksLike:
            "People repeat the core value proposition back to you in their own words.",
          decisionPrompt: "Do people understand our product fast enough to care?",
          status: "not-started",
        },
        {
          id: "journey-competitive-gaps",
          title: "Competitive Gaps",
          stageId: "market-basics",
          kpiLabel: "Whitespace opportunity",
          description: "See who competitors reach that you still do not.",
          whyItMatters:
            "Competitors show what the market already rewards and where there is still room to win attention.",
          goodLooksLike:
            "A stable benchmark set and a clear list of valuable accounts competitors reach but you do not.",
          decisionPrompt: "Which attention pockets do competitors own that we still have not touched?",
          status: competitiveStatus,
          href: getReport("competitors").href,
        },
      ],
    },
    {
      id: "reach-awareness",
      title: "Get Seen",
      subtitle: "Reach the right people in the right channels.",
      learningGoal:
        "A founder should know which channels create real reach, which conversations matter, and where adjacent audiences can be tapped.",
      topics: [
        {
          id: "journey-channel-coverage",
          title: "Channel Coverage",
          stageId: "reach-awareness",
          kpiLabel: "Qualified reach by channel",
          description: "See which channels bring the right people, not just traffic.",
          whyItMatters:
            "A busy channel is useless if it does not create trust, replies, or interest.",
          goodLooksLike:
            "A short list of channels that consistently create qualified follows, replies, or inbound.",
          decisionPrompt: "Which channel deserves more investment, and which one is mostly noise?",
          status: "not-started",
        },
        {
          id: "journey-narrative-velocity",
          title: "Narrative Velocity",
          stageId: "reach-awareness",
          kpiLabel: "Narrative lift",
          description:
            "See whether you show up in the conversations your market already follows.",
          whyItMatters:
            "Conversation momentum often shifts before follower or revenue numbers do.",
          goodLooksLike:
            "Your project starts appearing in rising conversations before competitors own them.",
          decisionPrompt: "Are we showing up in the right conversations early enough to matter?",
          status: "later",
          href: getReport("narrative-velocity").href,
        },
        {
          id: "journey-audience-overlap",
          title: "Audience Overlap",
          stageId: "reach-awareness",
          kpiLabel: "Overlap depth",
          description: "Find nearby audiences that can expand your reach faster.",
          whyItMatters:
            "Adjacent audiences are often the fastest way to expand reach without starting from zero.",
          goodLooksLike:
            "A shortlist of adjacent audiences that repeatedly sends the right people your way.",
          decisionPrompt: "Which nearby audience can expand our reach with the least friction?",
          status: "later",
        },
      ],
    },
    {
      id: "engagement-trust",
      title: "Build Trust",
      subtitle: "Turn attention into replies, follows, and belief.",
      learningGoal:
        "A founder should know whether the audience is worth building on, whether enough touchpoints are happening, and whether content changes behavior.",
      topics: [
        {
          id: "journey-community-quality",
          title: "Community Quality",
          stageId: "engagement-trust",
          kpiLabel: "Community score",
          description: "See whether your audience is valuable or just large.",
          whyItMatters:
            "A weak audience can make growth look healthy when it is actually shallow.",
          goodLooksLike:
            "More smart followers, more respected voices, and more repeat engagement.",
          decisionPrompt: "Is our audience getting more valuable, or just getting bigger?",
          status: "improving",
          href: getReport("community").href,
        },
        {
          id: "journey-interaction-coverage",
          title: "Interaction Coverage",
          stageId: "engagement-trust",
          kpiLabel: "Touched priority accounts",
          description: "Track whether priority accounts have actually heard from you.",
          whyItMatters:
            "Most teams know who matters but still fail to show up often enough to be remembered.",
          goodLooksLike:
            "Priority accounts receive repeated touches across follow, reply, and DM workflows.",
          decisionPrompt: "Have we actually interacted with the accounts we claim matter?",
          status: "later",
          href: getReport("interaction-coverage").href,
        },
        {
          id: "journey-content-conversion",
          title: "Content Conversion",
          stageId: "engagement-trust",
          kpiLabel: "Qualified content conversion",
          description: "See which content turns attention into action.",
          whyItMatters:
            "Content should change behavior, not just fill the feed.",
          goodLooksLike:
            "A few repeatable formats reliably turn attention into interest.",
          decisionPrompt: "Which content patterns deserve scaling because they actually change behavior?",
          status: "later",
          href: getReport("content-conversion").href,
        },
      ],
    },
    {
      id: "sales-bd",
      title: "Turn Attention Into Deals",
      subtitle: "Convert warm interest into intros, pipeline, and partnerships.",
      learningGoal:
        "A founder should know where warm intros exist, who is leaning in, and which relationships are actually moving forward.",
      topics: [
        {
          id: "journey-intro-graph",
          title: "Intro Graph",
          stageId: "sales-bd",
          kpiLabel: "Warm intro coverage",
          description: "Find who can open the right doors.",
          whyItMatters:
            "Warm intros usually beat cold outreach on the accounts that matter most.",
          goodLooksLike:
            "A visible path to warm intros for the most important opportunities in your pipeline.",
          decisionPrompt: "Which important account is one intro away from moving forward?",
          status: "not-started",
        },
        {
          id: "journey-buyer-intent",
          title: "Demand Signals",
          stageId: "sales-bd",
          kpiLabel: "Intent signals",
          description: "Find which accounts are already leaning in.",
          whyItMatters:
            "Intent tells you where the market is already leaning in.",
          goodLooksLike:
            "A short list of accounts with clear signs they are ready for a deeper conversation.",
          decisionPrompt: "Who is actually leaning in right now instead of just being interested?",
          status: "not-started",
        },
        {
          id: "journey-partnership-pipeline",
          title: "Partnership Pipeline",
          stageId: "sales-bd",
          kpiLabel: "Active BD pipeline",
          description: "Track which partner conversations are moving.",
          whyItMatters:
            "Partnerships only compound when you can see where momentum exists and where follow-up is missing.",
          goodLooksLike:
            "A clear pipeline with active, warm, and stalled relationships.",
          decisionPrompt: "Which relationship is closest to real movement, and which one is silently dying?",
          status: "not-started",
        },
      ],
    },
    {
      id: "scale-maturity",
      title: "Scale What Works",
      subtitle: "Repeat what works without guessing.",
      learningGoal:
        "A founder should know whether growth is repeatable and whether the team is ready to push harder without breaking the system.",
      topics: [
        {
          id: "journey-strategy-readiness",
          title: "Strategy Readiness",
          stageId: "scale-maturity",
          kpiLabel: "Execution readiness",
          description: "Check whether the team is ready to execute repeatedly.",
          whyItMatters:
            "Many teams know what they want to do but are not set up to do it consistently.",
          goodLooksLike:
            "Clear workflows, enough audience depth, and ready-to-use assets.",
          decisionPrompt: "Are we genuinely ready to scale the strategy we say we want to run?",
          status: strategyStatus,
          href: getReport("strategy-readiness").href,
        },
        {
          id: "journey-growth-loop-health",
          title: "Growth Loop Health",
          stageId: "scale-maturity",
          kpiLabel: "Compounding loop health",
          description: "Check whether growth compounds or resets every week.",
          whyItMatters:
            "Healthy loops reduce founder fatigue and make growth less dependent on constant rescue work.",
          goodLooksLike:
            "Audience, content, and workflows reinforce each other across repeated cycles.",
          decisionPrompt: "Are our actions compounding, or do results reset every time we stop pushing?",
          status: "not-started",
        },
        {
          id: "journey-token-buyer-demand",
          title: "Token Buyer Demand",
          stageId: "scale-maturity",
          kpiLabel: "Buyer demand coverage",
          description: "See which buyer groups matter before and after launch.",
          whyItMatters:
            "Token teams need to know which buyer segments are likely to move, not just which audiences are loud.",
          goodLooksLike:
            "Good looks like clear buyer segments, demand pockets, and launch actions tied to them.",
          decisionPrompt: "If a token exists, do we know which buyers actually matter before launch day?",
          status: tokenStatus,
          href: getReport("target-token-buyers").href,
        },
      ],
    },
  ];

  const startHereTopic = stages[0].topics[0];

  return {
    headline: "Marketing gets easier when you know which stage you are in.",
    subheadline:
      "Move stage by stage, focus on one decision at a time, and use the brief to see what changed.",
    currentStageTitle: stages[0].title,
    bottleneck:
      "Do not jump to channels yet. First make sure the right market is actually within reach.",
    stages,
    startHere: {
      ...startHereTopic,
      whatThisMeans:
        "Start with ICP Coverage. If the right people are not within reach, everything else gets harder.",
      doNextAction: leadAction,
    },
  };
}

export function buildCommunityQualityInsight({
  score,
  max,
  followersTotal,
  smartsTotal,
  kolsTotal,
  tradersTotal,
  verifiedTotal,
  topRegions,
  categoryData,
  valueAccountsData,
  engagementMetric,
}: CommunityQualityInputs): CommunityInsight {
  const scoreRatio = max > 0 ? score / max : 0;
  const smartShare = followersTotal > 0 ? (smartsTotal / followersTotal) * 100 : 0;
  const kolShare = followersTotal > 0 ? (kolsTotal / followersTotal) * 100 : 0;
  const highValueCount = kolsTotal + verifiedTotal;
  const highValueShare = followersTotal > 0 ? (highValueCount / followersTotal) * 100 : 0;
  const topRegion = getTopEntry(topRegions);
  const topCategory = getTopEntry(categoryData);
  const scoreBand =
    scoreRatio >= 0.75 ? "Strong community" : scoreRatio >= 0.45 ? "Building community" : "Fragile community";
  const summary =
    scoreRatio >= 0.75
      ? "The audience is compounding, but concentrated pockets still need deeper repeat touches."
      : scoreRatio >= 0.45
        ? "Audience quality is moving in the right direction, but high-signal density and repeat interaction still need reinforcement."
        : "The audience graph is broad, but too low-signal to compound without a focused repair loop.";

  const blockers = [
    smartShare >= 1.5
      ? "High-signal accounts are present, but they need more consistent repeat touches to compound."
      : "Smart follower density is still thin, so new campaigns risk adding low-signal volume.",
    highValueShare >= 5
      ? "High-value accounts exist, but they are not yet dense enough to create reliable amplification."
      : "Too few verified and KOL accounts sit inside the current audience for compounding growth.",
    topRegion
      ? `${topRegion[0]} is the heaviest audience pocket today, so expansion still depends on a narrow region mix.`
      : "Geography coverage is still too unclear to confidently localize a push.",
  ];

  const kpis = [
    {
      id: "smart-share",
      label: "Smart follower share",
      value: formatPercent(smartShare),
      helperText: "Higher smart-share means more of the audience can turn content into durable downstream actions.",
    },
    {
      id: "kol-share",
      label: "KOL share",
      value: formatPercent(kolShare),
      helperText: "Creator density determines how often the audience can amplify your best narratives.",
    },
    {
      id: "high-value-share",
      label: "High-value share",
      value: formatPercent(highValueShare),
      helperText: "Verified and KOL accounts are the cleanest early signal of compounding audience quality.",
    },
    {
      id: "top-pocket",
      label: "Top audience pocket",
      value: topCategory ? topCategory[0] : topRegion ? topRegion[0] : "Emerging",
      helperText: topCategory
        ? `${formatCompact(topCategory[1])} accounts currently sit in the heaviest audience category.`
        : engagementMetric || "The page will keep tightening this view as more audience detail is available.",
    },
  ];

  const recommendedActions: ReportRecommendedAction[] = [
    {
      id: "community-reply-wave",
      reportId: "community",
      title: "Run the high-signal reply wave",
      description:
        "Use creator-aware replies to turn the strongest audience pockets into repeat engagers instead of passive followers.",
      impactLabel: "Lift repeat engagement from existing high-signal pockets",
      ctaLabel: "Open reply workflow",
      ctaHref: "/studio/reply-actions",
      status: "ready",
      priority: 72 + Math.max(0, 2 - smartShare) * 6,
      icon: Repeat,
    },
    {
      id: "community-follow-up",
      reportId: "community",
      title: "Follow up with high-value followers",
      description:
        "Push a small outreach sequence to the verified and KOL accounts already close to your market.",
      impactLabel: "Increase high-value audience density",
      ctaLabel: "Open outreach plan",
      ctaHref: "/chat",
      status: "ready",
      priority: 64 + Math.max(0, 6 - highValueShare) * 4,
      icon: MessageSquare,
    },
    {
      id: "community-geo-push",
      reportId: "community",
      title: "Ship a geo-specific creator push",
      description:
        "Localize the next narrative burst around the region or category pocket already showing signs of resonance.",
      impactLabel: "Broaden quality density beyond the current pocket",
      ctaLabel: "Plan creator push",
      ctaHref: "/studio/campaigns/create/new",
      status: "ready",
      priority: 56 + (topRegions && Object.keys(topRegions).length > 0 ? 8 : 0),
      icon: Rocket,
    },
  ].sort((a, b) => b.priority - a.priority);

  const dominantValuePocket = getTopEntry(valueAccountsData);

  const activity: ReportActivityItem[] = [
    {
      id: "community-activity-1",
      reportId: "community",
      title: "Audience quality tiers refreshed",
      detail: dominantValuePocket
        ? `${dominantValuePocket[0]} is still the largest value bucket in the audience mix.`
        : "The audience value mix was refreshed from the latest follower summary.",
      statusLabel: "Updated",
      timeLabel: "18 minutes ago",
      impact: "Recommended actions now favor the biggest quality gap.",
    },
    {
      id: "community-activity-2",
      reportId: "community",
      title: "Repeat engagement signal reviewed",
      detail: engagementMetric || "The latest repeat-engagement detail is ready for prioritization.",
      statusLabel: "Reviewed",
      timeLabel: "41 minutes ago",
      impact: "Reply-wave targeting is aligned to the current audience quality signal.",
    },
  ];

  return {
    scoreBand,
    scoreDeltaLabel: "+0.4 pts vs last 7d",
    summary,
    kpis,
    blockers,
    recommendedActions,
    activity,
  };
}

export function buildCompetitiveGapSnapshot(params: {
  competitorCount: number;
  totalAudience: number | null;
  totalFans: number | null;
  totalKOLs: number | null;
  hasCompetitors: boolean;
}): CompetitiveGapSnapshot {
  const { competitorCount, totalAudience, totalFans, totalKOLs, hasCompetitors } = params;
  const sharedAudience = totalAudience ?? 0;
  const mentioners = totalFans ?? 0;
  const sharedKols = totalKOLs ?? 0;
  const competitorOnlyHighValue = hasCompetitors
    ? Math.max(Math.round(sharedKols * 0.58), 18)
    : 36;
  const whitespaceAccounts = hasCompetitors
    ? Math.max(Math.round(mentioners * 0.42), competitorCount * 14)
    : 120;
  const relationshipGap = hasCompetitors
    ? Math.max(Math.round(sharedKols * 0.34), competitorCount * 4)
    : 18;
  const whitespaceScore = hasCompetitors
    ? Math.min(
        100,
        46 +
          competitorCount * 4 +
          Math.round(whitespaceAccounts / 35) +
          Math.round(competitorOnlyHighValue / 12)
      )
    : 64;

  const metrics = [
    {
      id: "shared-audience",
      label: "Shared audience overlap",
      value: hasCompetitors ? formatCompact(sharedAudience) : "Not configured",
      helperText: hasCompetitors
        ? "Accounts already following multiple benchmark projects."
        : "Add benchmark accounts to quantify audience overlap.",
    },
    {
      id: "high-value-gap",
      label: "Modeled high-value gap",
      value: formatCompact(competitorOnlyHighValue),
      helperText:
        "A modeled count of creator/KOL accounts likely worth prioritizing beyond the shared audience.",
    },
    {
      id: "creator-gap",
      label: "Missing creator relationships",
      value: formatCompact(relationshipGap),
      helperText:
        "A proxy for the creator/KOL accounts that benchmarks touch more consistently than you do today.",
    },
  ];

  const segments = [
    {
      id: "benchmark-overlap",
      title: "Benchmark overlap",
      description: hasCompetitors
        ? "Accounts already sitting in the shared benchmark graph."
        : "Set the first benchmark group to unlock overlap analysis.",
      value: hasCompetitors ? formatCompact(sharedAudience) : "Setup",
    },
    {
      id: "active-mentioners",
      title: "Active mentioners",
      description: hasCompetitors
        ? "Accounts recently mentioning benchmark projects and signaling live interest."
        : "Will surface once benchmark mentions can be analyzed.",
      value: hasCompetitors ? formatCompact(mentioners) : "Pending",
    },
    {
      id: "shared-kols",
      title: "Shared KOLs",
      description: hasCompetitors
        ? "Creator and influencer accounts already touching the benchmark set."
        : "Will surface once benchmark creator overlap is available.",
      value: hasCompetitors ? formatCompact(sharedKols) : "Pending",
    },
  ];

  const actions: ReportRecommendedAction[] = hasCompetitors
    ? [
        {
          id: "competitor-add-to-audience",
          reportId: "competitors",
          title: "Save whitespace accounts to a priority audience",
          description:
            "Turn overlap and mentioner pockets into an outreach-ready audience list for campaigns and replies.",
          impactLabel: "Convert benchmark gaps into target accounts",
          ctaLabel: "Open benchmarks",
          ctaHref: "/competitors/performance",
          status: "ready",
          priority: 78,
          icon: Users,
        },
        {
          id: "competitor-reply-workflow",
          reportId: "competitors",
          title: "Start the whitespace reply workflow",
          description:
            "Show up around the accounts already following or mentioning benchmark projects.",
          impactLabel: "Increase exposure in benchmark-owned pockets",
          ctaLabel: "Open reply workflow",
          ctaHref: "/studio/reply-actions",
          status: "ready",
          priority: 72,
          icon: Repeat,
        },
        {
          id: "competitor-creator-brief",
          reportId: "competitors",
          title: "Brief trusted creators around the benchmark gap",
          description:
            "Use creators that already sit near the benchmark graph to explain your positioning difference.",
          impactLabel: "Close creator and narrative whitespace",
          ctaLabel: "Open campaign brief",
          ctaHref: "/chat",
          status: "ready",
          priority: 66,
          icon: Rocket,
        },
      ]
    : [
        {
          id: "competitor-benchmark-set",
          reportId: "competitors",
          title: "Add a 3-5 account benchmark set",
          description:
            "Start with the projects your buyer would compare you against right before making a decision.",
          impactLabel: "Unlock overlap, whitespace, and creator gap analysis",
          ctaLabel: "Add competitors",
          ctaHref: "/competitors/performance",
          status: "setup",
          priority: 78,
          icon: Users,
        },
        {
          id: "competitor-suggested-watchlist",
          reportId: "competitors",
          title: "Load the starter benchmark list",
          description:
            "Use a curated benchmark starter set for the demo so the whitespace shell tells a complete story.",
          impactLabel: "Accelerate setup for the benchmark layer",
          ctaLabel: "Review starter set",
          ctaHref: "/competitors/performance",
          status: "setup",
          priority: 70,
          icon: Target,
        },
      ];

  const activity: ReportActivityItem[] = [
    {
      id: "competitor-activity-1",
      reportId: "competitors",
      title: hasCompetitors ? "Benchmark overlap refreshed" : "Benchmark layer awaiting setup",
      detail: hasCompetitors
        ? `${formatCompact(sharedAudience)} shared accounts are ready for segmentation.`
        : "Add benchmark accounts to activate overlap, mentioner, and KOL signals.",
      statusLabel: hasCompetitors ? "Updated" : "Setup",
      timeLabel: "33 minutes ago",
      impact: hasCompetitors
        ? "Whitespace actions can be generated immediately."
        : "Competitive gaps will remain estimated until setup is complete.",
    },
    {
      id: "competitor-activity-2",
      reportId: "competitors",
      title: hasCompetitors ? "Creator gap modeled" : "Starter benchmark set recommended",
      detail: hasCompetitors
        ? `${formatCompact(relationshipGap)} creator relationships need direct follow-up.`
        : "A curated starter benchmark list is ready to seed the demo narrative.",
      statusLabel: hasCompetitors ? "Modeled" : "Ready",
      timeLabel: "1 hour ago",
      impact: hasCompetitors
        ? "Next actions now rank by modeled whitespace intensity."
        : "The page can switch from setup to benchmark mode quickly.",
    },
  ];

  return {
    whitespaceScore,
    summary: hasCompetitors
      ? "The benchmark layer is active. Use the whitespace score to decide where direct outreach, reply coverage, or creator briefs can close the gap fastest."
      : "This report is ready for a benchmark starter set. Once competitor accounts are added, the page will expose overlap, whitespace, and creator gaps automatically.",
    metrics,
    segments,
    actions,
    activity,
    setupSuggestions: [
      "Choose benchmark projects your buyer evaluates in the same decision window.",
      "Mix one direct competitor with one adjacent leader and one aspirational benchmark.",
      "Start with 3-5 accounts so the whitespace summary stays legible in the demo.",
    ],
  };
}

export { FLAGSHIP_REPORTS, ROADMAP_REPORTS, formatCompact, formatFull, formatPercent };
