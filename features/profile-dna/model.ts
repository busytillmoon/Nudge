import type { OnboardingState } from "@/features/onboarding/types";
import type { UserType } from "@/lib/types";

export type ProfileDNAStatus = "complete" | "partial" | "missing";
export type ProfileDNATone = "green" | "yellow" | "subtle";

export type ProfileDNAItem = {
  label: string;
  value: string;
  missing?: boolean;
};

export type ProfileDNASection = {
  id: string;
  title: string;
  summary: string;
  status: ProfileDNAStatus;
  items: ProfileDNAItem[];
};

export type ProfileDNAFact = {
  label: string;
  value: string;
  tone: ProfileDNATone;
};

export type ProfileDNA = {
  headline: string;
  readinessLabel: string;
  readinessTone: ProfileDNATone;
  readinessSummary: string;
  coveragePercent: number;
  compactFacts: ProfileDNAFact[];
  primaryGap: string;
  missingCritical: string[];
  sections: ProfileDNASection[];
};

type BuildProfileDNAInput = {
  onboarding: Partial<OnboardingState> | null | undefined;
  user: UserType | null | undefined;
};

function labelize(value: string | null | undefined) {
  if (!value) return "";
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (match) => match.toUpperCase());
}

function formatCompactNumber(value: number | null | undefined) {
  if (typeof value !== "number" || Number.isNaN(value) || value <= 0) {
    return "Missing";
  }

  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function statusForItems(items: ProfileDNAItem[]): ProfileDNAStatus {
  const presentCount = items.filter((item) => !item.missing).length;

  if (presentCount === 0) return "missing";
  if (presentCount === items.length) return "complete";
  return "partial";
}

function toneForStatus(status: ProfileDNAStatus): ProfileDNATone {
  if (status === "complete") return "green";
  if (status === "partial") return "yellow";
  return "subtle";
}

function formatPersona(onboarding: Partial<OnboardingState> | null | undefined) {
  const role = onboarding?.role ?? onboarding?.roles?.[0];
  if (role) return labelize(role);

  if (onboarding?.brandType === "brand-project") return "Project";
  if (onboarding?.brandType === "community") return "Community";
  if (onboarding?.brandType === "dao") return "DAO";
  if (onboarding?.brandType === "marketing-agency") return "Agency";
  if (onboarding?.brandType === "asset") return "Asset";

  if (onboarding?.individualRole === "team-member") return "Team Member";
  if (onboarding?.individualRole) return labelize(onboarding.individualRole);

  return "";
}

function formatFlowType(onboarding: Partial<OnboardingState> | null | undefined) {
  if (!onboarding?.flowType) return "";
  return onboarding.flowType === "brand" ? "Brand" : "Individual";
}

function formatMarketState(onboarding: Partial<OnboardingState> | null | undefined) {
  const tokenStatus =
    onboarding?.token?.tokenStatus ?? onboarding?.brandStageDetails?.launchStatus;

  if (tokenStatus === "pre-tge") return "Pre-TGE";
  if (tokenStatus === "post-tge") return "Post-TGE";
  if (tokenStatus === "no-token") return "No token";
  if (tokenStatus === "launched") return "Launched";
  if (tokenStatus === "not_launched") return "Not launched";

  if (onboarding?.brandStage) return labelize(onboarding.brandStage);

  return "";
}

function collectWallets(user: UserType | null | undefined, onboarding: Partial<OnboardingState> | null | undefined) {
  const rawWallets = [
    user?.evm_wallet,
    user?.solana_wallet,
    user?.celo_wallet,
    user?.algorand_wallet,
    onboarding?.walletAddress,
  ];

  return [...new Set(rawWallets.filter((wallet): wallet is string => Boolean(wallet && wallet.trim())))]
}

function formatWalletSummary(wallets: string[]) {
  if (wallets.length === 0) return "Missing";
  if (wallets.length === 1) return "1 wallet connected";
  return `${wallets.length} wallets connected`;
}

function formatAudienceSignal(user: UserType | null | undefined) {
  const followers = user?.followers ?? 0;
  const smartFollowers = user?.smart_followers ?? 0;

  if (followers > 0 && smartFollowers > 0) {
    return `${formatCompactNumber(followers)} followers / ${formatCompactNumber(
      smartFollowers
    )} smart`;
  }

  if (followers > 0) {
    return `${formatCompactNumber(followers)} followers`;
  }

  if (smartFollowers > 0) {
    return `${formatCompactNumber(smartFollowers)} smart followers`;
  }

  return "Audience data missing";
}

export function buildProfileDNA({
  onboarding,
  user,
}: BuildProfileDNAInput): ProfileDNA {
  const handle = user?.x_handle?.trim() ?? "";
  const displayName = user?.name?.trim() ?? "";
  const persona = formatPersona(onboarding);
  const flowType = formatFlowType(onboarding);
  const marketState = formatMarketState(onboarding);
  const website =
    onboarding?.socialLinks?.website ??
    onboarding?.brandStageDetails?.websiteOrAppLink ??
    "";
  const telegram = user?.tg_username?.trim() ?? onboarding?.socialLinks?.telegram ?? "";
  const wallets = collectWallets(user, onboarding);
  const followers = user?.followers ?? 0;
  const smartFollowers = user?.smart_followers ?? 0;
  const goals = onboarding?.goals?.length ? onboarding.goals.join(", ") : "";
  const narratives = onboarding?.narratives?.length
    ? onboarding.narratives.join(", ")
    : "";
  const affiliation = onboarding?.affiliationProject?.trim() ?? "";
  const cashtag =
    onboarding?.token?.ticker ??
    onboarding?.brandStageDetails?.cashtag ??
    "";
  const chain =
    onboarding?.token?.blockchain ??
    onboarding?.brandStageDetails?.chain ??
    "";
  const strongestSignal =
    smartFollowers > 0
      ? `${formatCompactNumber(smartFollowers)} smart followers`
      : followers > 0
        ? `${formatCompactNumber(followers)} followers`
        : persona || "Core identity needs filling";

  const criticalGaps: string[] = [];
  if (!persona) criticalGaps.push("Primary persona");
  if (!marketState && !goals && !narratives) criticalGaps.push("Market context");
  if (!website && !telegram && wallets.length === 0) {
    criticalGaps.push("Reachable contact surface");
  }
  if (followers <= 0 && smartFollowers <= 0) {
    criticalGaps.push("Audience signal");
  }

  const identityItems: ProfileDNAItem[] = [
    { label: "Handle", value: handle ? `@${handle}` : "Missing", missing: !handle },
    { label: "Display name", value: displayName || "Missing", missing: !displayName },
    { label: "Persona", value: persona || "Missing", missing: !persona },
    { label: "Account type", value: flowType || "Missing", missing: !flowType },
  ];

  const presenceItems: ProfileDNAItem[] = [
    { label: "X profile", value: handle ? "Connected" : "Missing", missing: !handle },
    { label: "Website", value: website || "Missing", missing: !website },
    {
      label: "Telegram",
      value: telegram ? `@${telegram.replace(/^@/, "")}` : "Missing",
      missing: !telegram,
    },
    {
      label: "Wallets",
      value: formatWalletSummary(wallets),
      missing: wallets.length === 0,
    },
  ];

  const marketItems: ProfileDNAItem[] = [
    {
      label: "Market state",
      value: marketState || "Missing",
      missing: !marketState,
    },
    {
      label: "Affiliation",
      value: affiliation || "Missing",
      missing: !affiliation,
    },
    {
      label: "Goals or narratives",
      value: goals || narratives || "Missing",
      missing: !goals && !narratives,
    },
    {
      label: "Cashtag / chain",
      value: [cashtag && `$${cashtag}`, chain].filter(Boolean).join(" • ") || "Missing",
      missing: !cashtag && !chain,
    },
  ];

  const audienceItems: ProfileDNAItem[] = [
    {
      label: "Followers",
      value: followers > 0 ? formatCompactNumber(followers) : "Missing",
      missing: followers <= 0,
    },
    {
      label: "Smart followers",
      value: smartFollowers > 0 ? formatCompactNumber(smartFollowers) : "Missing",
      missing: smartFollowers <= 0,
    },
    {
      label: "Engagement score",
      value:
        typeof user?.engagement_score === "number"
          ? user.engagement_score.toFixed(1)
          : "Missing",
      missing: typeof user?.engagement_score !== "number",
    },
    {
      label: "Mindshare",
      value:
        typeof user?.mindshare === "number" ? user.mindshare.toFixed(2) : "Missing",
      missing: typeof user?.mindshare !== "number",
    },
  ];

  const sourceItems: ProfileDNAItem[] = [
    {
      label: "User profile",
      value: user ? "Available" : "Missing",
      missing: !user,
    },
    {
      label: "Onboarding profile",
      value: onboarding ? "Available" : "Missing",
      missing: !onboarding,
    },
    {
      label: "Directory evidence",
      value: "Coming later",
      missing: true,
    },
    {
      label: "Manual settings",
      value: website || telegram || wallets.length > 0 ? "Available" : "Thin",
      missing: !website && !telegram && wallets.length === 0,
    },
  ];

  const totalSignals = 10;
  const completedSignals = [
    Boolean(handle),
    Boolean(displayName),
    Boolean(persona),
    Boolean(flowType),
    Boolean(website),
    Boolean(telegram),
    wallets.length > 0,
    Boolean(marketState || goals || narratives),
    followers > 0,
    smartFollowers > 0 || typeof user?.engagement_score === "number",
  ].filter(Boolean).length;
  const coveragePercent = Math.round((completedSignals / totalSignals) * 100);

  let readinessLabel = "Thin profile";
  let readinessSummary =
    "Agents can start exploring, but important identity and market context are still missing.";
  let readinessTone: ProfileDNATone = "subtle";

  if (coveragePercent >= 80) {
    readinessLabel = "Ready for execution";
    readinessSummary =
      "There is enough identity, market, and audience context for agents to plan with confidence.";
    readinessTone = "green";
  } else if (coveragePercent >= 60) {
    readinessLabel = "Usable with gaps";
    readinessSummary =
      "Agents can work from this profile, but some missing context will weaken recommendations.";
    readinessTone = "yellow";
  } else if (coveragePercent >= 40) {
    readinessLabel = "Needs context";
    readinessSummary =
      "The profile has some useful signal, but agents should treat market and identity assumptions carefully.";
    readinessTone = "yellow";
  }

  const sections: ProfileDNASection[] = [
    {
      id: "identity",
      title: "Identity",
      summary: persona
        ? `${persona} profile with ${flowType || "partial account typing"}.`
        : "Core identity still needs more signal.",
      status: statusForItems(identityItems),
      items: identityItems,
    },
    {
      id: "presence",
      title: "Presence",
      summary:
        website || telegram || wallets.length > 0
          ? "There is at least one reachable surface tied to this profile."
          : "Contact and presence surfaces are still thin.",
      status: statusForItems(presenceItems),
      items: presenceItems,
    },
    {
      id: "market-context",
      title: "Market Context",
      summary:
        marketState || goals || narratives
          ? "The profile has some market-facing context agents can use."
          : "Role may be known, but market context is still weak.",
      status: statusForItems(marketItems),
      items: marketItems,
    },
    {
      id: "audience-signal",
      title: "Audience Signal",
      summary:
        followers > 0 || smartFollowers > 0
          ? `${formatAudienceSignal(user)} available for planning.`
          : "Audience signal is not populated yet.",
      status: statusForItems(audienceItems),
      items: audienceItems,
    },
    {
      id: "execution-readiness",
      title: "Execution Readiness",
      summary: readinessSummary,
      status: coveragePercent >= 80 ? "complete" : coveragePercent >= 40 ? "partial" : "missing",
      items: [
        { label: "Coverage", value: `${coveragePercent}%` },
        { label: "Status", value: readinessLabel },
        { label: "Strongest signal", value: strongestSignal },
        { label: "Priority gap", value: criticalGaps[0] ?? "No critical gaps" },
      ],
    },
    {
      id: "sources",
      title: "Sources",
      summary: "These are the inputs currently shaping Profile DNA.",
      status: statusForItems(sourceItems),
      items: sourceItems,
    },
  ];

  let headline = "This profile needs more structured context before agents can work confidently.";

  if (handle && persona && marketState) {
    headline = `@${handle} reads as a ${persona.toLowerCase()} profile with ${marketState.toLowerCase()} context.`;
  } else if (handle && persona) {
    headline = `@${handle} reads as a ${persona.toLowerCase()} profile, but market context is still incomplete.`;
  } else if (handle) {
    headline = `@${handle} has account signal, but the core role and market story are still thin.`;
  }

  return {
    headline,
    readinessLabel,
    readinessTone,
    readinessSummary,
    coveragePercent,
    compactFacts: [
      {
        label: "Persona",
        value: persona || "Missing",
        tone: persona ? "green" : "subtle",
      },
      {
        label: "Market",
        value: marketState || "Missing",
        tone: marketState ? "green" : "yellow",
      },
      {
        label: "Audience",
        value: formatAudienceSignal(user),
        tone: followers > 0 || smartFollowers > 0 ? "green" : "subtle",
      },
      {
        label: "Coverage",
        value: `${coveragePercent}%`,
        tone: readinessTone,
      },
    ],
    primaryGap: criticalGaps[0] ?? "No critical gaps",
    missingCritical: criticalGaps,
    sections,
  };
}
