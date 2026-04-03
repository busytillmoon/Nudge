export type ProfileDNAIntelligenceKpi = {
  label: string;
  value: string;
  helper: string;
};

export type ProfileDNAIntelligenceCard = {
  title: string;
  body: string;
};

export type ProfileDNAIntelligenceFact = {
  label: string;
  value: string;
};

export type ProfileDNAIntelligenceTimelineItem = {
  title: string;
  date: string;
  description: string;
};

export type ProfileDNAIntelligence = {
  handle: string;
  name: string;
  oneLineDescription: string;
  marketPosition: string;
  methodology: string;
  overview: string[];
  facts: ProfileDNAIntelligenceFact[];
  badges: string[];
  narratives: string[];
  kpis: ProfileDNAIntelligenceKpi[];
  summaryCards: ProfileDNAIntelligenceCard[];
  productCapabilities: string[];
  recentMomentum: ProfileDNAIntelligenceTimelineItem[];
  partnershipSignals: string[];
  strengths: string[];
  opportunities: string[];
  roadmap: string[];
};

const DOPAMYN_PROFILE_DNA_INTELLIGENCE: ProfileDNAIntelligence = {
  handle: "@dopamyn_fun",
  name: "Dopamyn",
  oneLineDescription:
    "Dopamyn is an AI-powered Web3 marketing copilot that turns audience and market intelligence into quests, campaigns, and outreach with instant USDC rewards.",
  marketPosition:
    "AI marketing copilot for Web3 teams running performance-driven growth on X with automated on-chain rewards.",
  methodology:
    "This section is a structured editorial summary assembled from Profile DNA, public product updates, traction signals, and ecosystem references. It is context for agents and operators, not investment advice.",
  overview: [
    "Dopamyn appears to be building execution infrastructure for Web3 growth teams that want measurable community actions instead of broad, low-trust distribution tactics.",
    "The product is centered on rewarded social tasks, audience targeting, and campaign analytics, with AI used to generate quests, check submissions, and support narrative development.",
    "The strongest signal in the profile is execution speed: the team has shipped repeatedly across quest types, analytics, regional targeting, payout rails, and upcoming DM actions while showing early global adoption.",
  ],
  facts: [
    { label: "Handle", value: "@dopamyn_fun" },
    { label: "Category", value: "AI marketing copilot" },
    { label: "Primary market", value: "Web3 growth and quests" },
    { label: "Reward rail", value: "USDC on Base" },
    { label: "Token status", value: "No native token" },
    { label: "Core channel", value: "X with upcoming DM actions" },
    { label: "Public audience", value: "10.5K X followers" },
    { label: "Early traction", value: "49K users in first 3 months" },
  ],
  badges: [
    "No native token",
    "USDC on Base",
    "x402 rewards",
    "Award-winning",
  ],
  narratives: ["aiagent", "socialfi", "x-to-earn", "web3"],
  kpis: [
    { label: "Users", value: "49K", helper: "Reached within 3 months of launch" },
    { label: "Campaigns", value: "268", helper: "Marketing campaigns already run" },
    { label: "Rewards paid", value: "$13.6K+", helper: "Distributed on-chain to participants" },
    { label: "People rewarded", value: "4.5K+", helper: "Unique participants paid out" },
    { label: "Countries", value: "141", helper: "Global participation footprint" },
    { label: "X followers", value: "10.5K", helper: "Public audience signal today" },
  ],
  summaryCards: [
    {
      title: "Project identity",
      body:
        "Dopamyn positions itself as an AI copilot for marketing that replaces spray-and-pray growth with performance-driven quests, creator coordination, and authentic community actions.",
    },
    {
      title: "Business model",
      body:
        "Projects and AI agents fund campaigns in USDC, creators earn for verified social actions, and Dopamyn sits in the execution loop for campaign creation, verification, analytics, and payout.",
    },
    {
      title: "Distribution rail",
      body:
        "The product is centered on X activity, wallet-connected campaign publishing, Telegram notifications, and an installable PWA that keeps campaigns and earnings one tap away.",
    },
    {
      title: "Market signal",
      body:
        "Early traction plus demo-day wins suggest real demand from Web3 teams that want measurable community growth without relying on traditional airdrop mechanics.",
    },
  ],
  productCapabilities: [
    "AI agents generate quests and campaign setup flows automatically.",
    "USDC rewards are distributed on Base through the x402 payment protocol.",
    "Grok AI checks creator posts against campaign guidelines before submission.",
    "Campaign analytics cover performance, follower growth, and before/after lift.",
    "Geo-targeted creator selection supports region and country-level campaign targeting.",
    "The task system supports X actions like follows, retweets, bookmarks, likes, and upcoming DM actions.",
    "Dopamyn Copilot helps teams curate narratives and craft clearer brand messaging.",
  ],
  recentMomentum: [
    {
      date: "Mar 2026",
      title: "AI quest creation and new task types",
      description:
        "Dopamyn shipped AI agents for automated quest creation and added bookmark and like actions to the X task loop.",
    },
    {
      date: "Mar 2026",
      title: "New platform and DM actions direction",
      description:
        "The team launched a refreshed Dopamyn platform and signaled DM Actions as the next earning and outreach surface.",
    },
    {
      date: "Jan 2026",
      title: "Analytics stack expansion",
      description:
        "Campaign performance dashboards and follower growth analytics shipped to help teams understand lift and iterate faster.",
    },
    {
      date: "Jan 2026",
      title: "Regional targeting and PWA rollout",
      description:
        "Country-level creator targeting and an installable PWA expanded campaign usability and international execution.",
    },
  ],
  partnershipSignals: [
    "Coiniseasy supports South Korea community-growth and market-entry efforts.",
    "Superteam UAE and Cypherpunk Demo Day recognition strengthen ecosystem credibility.",
    "Base is the payment rail through USDC, with x402 handling automated reward distribution.",
    "The project is positioned to partner with Web3 ecosystems, DID/sybil-resistance layers, and additional social platforms.",
  ],
  strengths: [
    "Clear differentiation around instant on-chain rewards instead of delayed or opaque airdrop mechanics.",
    "Strong execution velocity across AI agents, verification, analytics, and campaign tooling.",
    "Early global traction across users, campaigns, countries, and paid participants.",
    "A credible story for authentic engagement because actions are tied to real X accounts and wallet-backed flows.",
  ],
  opportunities: [
    "Expand from X into additional social and community surfaces without abandoning the performance-driven core.",
    "Turn follower, audience, and competitor intelligence into a fuller GTM planning layer for projects.",
    "Deepen enterprise trust with stronger fraud detection, optimization, and premium analytics for larger campaigns.",
  ],
  roadmap: [
    "DM Actions as a new earning and outreach channel.",
    "Bigger campaigns during 2026.",
    "More earning opportunities and campaign types for users.",
    "Regional expansion, especially around market-entry support such as South Korea.",
  ],
};

function normalizeHandle(value: string | null | undefined) {
  return String(value || "")
    .trim()
    .replace(/^@+/, "")
    .toLowerCase();
}

export function getProfileDNAIntelligence(
  handle: string | null | undefined
): ProfileDNAIntelligence | null {
  const normalized = normalizeHandle(handle);

  if (normalized === "dopamyn" || normalized === "dopamyn_fun") {
    return DOPAMYN_PROFILE_DNA_INTELLIGENCE;
  }

  return null;
}
