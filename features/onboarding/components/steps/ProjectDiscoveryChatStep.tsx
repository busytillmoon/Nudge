"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Task, TaskContent, TaskItem, TaskTrigger } from "@/components/ai-elements/task";
import { CheckCircle2, Circle, Loader2 } from "@/components/icons";
import { cn } from "@/lib/utils";
import { OnboardingHeader } from "../OnboardingHeader";
import DopamynIcon from "@/public/icons/DopamynIcon";

type StepStatus = "pending" | "loading" | "completed";

interface ProjectDiscoveryChatStepProps {
  twitterHandle: string;
  website: string;
  onComplete: () => void;
}

type IcpResponse = {
  schema_version: string;
  project_overview: {
    project_name: string;
    project_handle: string;
    one_line_description: string;
    category: string;
    subcategory: string;
    stage: string;
    value_proposition: string;
    key_differentiators: string[];
  };
  personas: Array<{
    persona_id: string;
    persona_label: string;
    description: string;
    estimated_audience_size: string;
    conversion_likelihood: string;
    psychographics: {
      values: string[];
      motivations: string[];
      risk_tolerance: string;
      tech_savviness: string;
      decision_drivers: string[];
      personality_traits: string[];
    };
    behavioral_signals: {
      twitter_bio_keywords: string[];
      twitter_topics: string[];
      twitter_hashtags: string[];
      twitter_accounts_they_follow: string[];
      twitter_engagement_patterns: string[];
      twitter_language_patterns: string[];
      content_consumption: string[];
      online_communities: string[];
      search_keywords: string[];
      platforms_used: string[];
    };
    pain_points: string[];
    how_product_helps: string[];
    where_to_find: {
      twitter_spaces: string[];
      communities: string[];
      events: string[];
      publications: string[];
    };
    messaging_hooks: string[];
  }>;
  anti_icp: Array<{
    label: string;
    description: string;
    why_not_target: string[];
    identifying_signals: string[];
  }>;
  primary_channels: Array<{
    channel: string;
    priority: string;
    rationale: string;
    tactics: string[];
  }>;
  positioning_statement: string;
  keyword_universe: {
    primary_keywords: string[];
    secondary_keywords: string[];
    hashtags: string[];
    negative_keywords: string[];
  };
  content_themes: Array<{
    theme: string;
    description: string;
    persona_relevance: string[];
    content_formats: string[];
  }>;
  confidence: {
    overall_score: number;
    reasons: string[];
    data_gaps: string[];
    recommendations_to_improve: string[];
  };
};

const USER_MESSAGE_DELAY_MS = 260;
const ANALYSIS_BLOCK_DELAY_MS = 720;
const STEP_DURATION_MS = 850;
const RESPONSE_DELAY_MS = 500;

const MOCK_ICP_RESPONSE: IcpResponse = {
  schema_version: "icp_v1",
  project_overview: {
    project_name: "Dopamyn",
    project_handle: "dopamyn_fun",
    one_line_description: "AI-guided growth engine for Web3 brands and creator-driven campaigns.",
    category: "Web3 Marketing",
    subcategory: "Audience Intelligence",
    stage: "Growth",
    value_proposition:
      "Dopamyn helps Web3 teams identify the right audience, activate creators faster, and measure campaign ROI with more transparency.",
    key_differentiators: [
      "AI-assisted ICP discovery from public project signals",
      "Creator and campaign workflows in one operating layer",
      "More transparent incentive and attribution loops for Web3 growth teams",
    ],
  },
  personas: [
    {
      persona_id: "p1",
      persona_label: "Web3 Growth-Focused Founder / Marketing Lead",
      description:
        "Early to mid-stage Web3 operators looking for scalable user acquisition, stronger campaign attribution, and leaner growth execution.",
      estimated_audience_size: "Medium",
      conversion_likelihood: "High",
      psychographics: {
        values: ["Efficiency", "Transparency", "Measurable results"],
        motivations: ["User acquisition", "ROI optimization", "Scalable growth"],
        risk_tolerance: "High for new tools, medium for unclear spend",
        tech_savviness: "High",
        decision_drivers: ["Proof of ROI", "Automation", "Cost efficiency"],
        personality_traits: ["Analytical", "Ambitious", "Results-oriented"],
      },
      behavioral_signals: {
        twitter_bio_keywords: ["Founder", "Growth", "Marketing Lead", "Web3", "DeFi"],
        twitter_topics: ["User acquisition", "Campaign analytics", "Community growth"],
        twitter_hashtags: ["#Web3Marketing", "#CryptoMarketing", "#GrowthHacking"],
        twitter_accounts_they_follow: ["Messari", "Nansen", "Web3 founders", "Growth operators"],
        twitter_engagement_patterns: [
          "Engages with growth strategy threads",
          "Shares launch milestones and campaign results",
        ],
        twitter_language_patterns: ["ROI", "traction", "GTM", "community growth"],
        content_consumption: ["Research reports", "Launch breakdowns", "Growth case studies"],
        online_communities: ["Founder groups", "Web3 marketing Discords", "DAO operator chats"],
        search_keywords: ["Web3 user acquisition", "crypto marketing platform", "AI marketing Web3"],
        platforms_used: ["Twitter/X", "Discord", "Notion", "Nansen", "Dune"],
      },
      pain_points: [
        "Campaign ROI is difficult to prove in Web3.",
        "Creator activation is manual and slow.",
        "Audience discovery is fragmented across channels and tools.",
      ],
      how_product_helps: [
        "Pulls likely ICP segments from live project signals.",
        "Shortens campaign setup with AI-assisted audience context.",
        "Gives teams a more measurable growth narrative before execution.",
      ],
      where_to_find: {
        twitter_spaces: ["Founder AMAs", "Growth strategy spaces", "Launchpad discussions"],
        communities: ["Web3 founder Telegram groups", "Marketing operator Discords"],
        events: ["Token2049", "Consensus", "ETHGlobal"],
        publications: ["The Block", "Bankless", "Messari", "Decrypt"],
      },
      messaging_hooks: [
        "Automate your Web3 growth with stronger audience intelligence.",
        "Prove campaign ROI with clearer targeting and execution context.",
      ],
    },
    {
      persona_id: "p2",
      persona_label: "Web3 Content Creator / Micro-Influencer",
      description:
        "Crypto-native creators with an engaged niche audience who want reliable ways to monetize attention and partner with legitimate Web3 brands.",
      estimated_audience_size: "Large",
      conversion_likelihood: "High",
      psychographics: {
        values: ["Fair compensation", "Transparency", "Ease of earning"],
        motivations: ["Monetization", "Audience growth", "Access to quality campaigns"],
        risk_tolerance: "Medium",
        tech_savviness: "High",
        decision_drivers: ["Payout clarity", "Platform trust", "Ease of use"],
        personality_traits: ["Curious", "Proactive", "Community-minded"],
      },
      behavioral_signals: {
        twitter_bio_keywords: ["Web3 Creator", "Analyst", "DeFi", "Content", "Influencer"],
        twitter_topics: ["Project launches", "Airdrops", "Creator monetization"],
        twitter_hashtags: ["#Web3Creator", "#EarnCrypto", "#ContentCreator"],
        twitter_accounts_they_follow: ["Launchpads", "Creators", "Crypto media", "Protocols"],
        twitter_engagement_patterns: [
          "Joins engagement campaigns",
          "Posts commentary on launches and narrative shifts",
        ],
        twitter_language_patterns: ["alpha", "WAGMI", "shill", "gm", "DYOR"],
        content_consumption: ["Creator newsletters", "X threads", "Project docs", "YouTube breakdowns"],
        online_communities: ["Creator DAOs", "Alpha groups", "Project Discords"],
        search_keywords: ["Web3 creator jobs", "paid crypto campaigns", "earn crypto on X"],
        platforms_used: ["Twitter/X", "Telegram", "Discord", "Wallets", "YouTube"],
      },
      pain_points: [
        "Paid opportunities are noisy and hard to trust.",
        "Payouts and campaign expectations are often unclear.",
        "Proving reach and fit to brands takes manual effort.",
      ],
      how_product_helps: [
        "Creates a clearer bridge between creators and relevant Web3 campaigns.",
        "Makes campaign context and expected value easier to understand.",
        "Supports more transparent creator-brand matching.",
      ],
      where_to_find: {
        twitter_spaces: ["Creator economy spaces", "Project launch spaces"],
        communities: ["Creator Discord servers", "Telegram alpha groups"],
        events: ["Online creator summits", "Web3 creator workshops"],
        publications: ["Mirror", "Decrypt", "CoinTelegraph"],
      },
      messaging_hooks: [
        "Find legitimate Web3 campaigns without the usual noise.",
        "Monetize your audience with more transparent creator opportunities.",
      ],
    },
  ],
  anti_icp: [
    {
      label: "Traditional Web2 Marketer",
      description:
        "Performance marketers with little crypto-native context and low alignment with on-chain or creator-led Web3 growth loops.",
      why_not_target: [
        "The Web3 incentive and attribution story will require too much education.",
        "Core value props like on-chain transparency and crypto-native campaigns will not land quickly.",
      ],
      identifying_signals: [
        "Bio focuses only on SEO, paid social, or B2B SaaS growth.",
        "Posts rarely mention blockchain, DeFi, NFTs, DAOs, or crypto communities.",
      ],
    },
    {
      label: "Hobbyist / Casual Crypto User",
      description:
        "People who casually follow crypto narratives but are not trying to run campaigns, build an audience, or monetize professionally.",
      why_not_target: [
        "Low urgency around campaign tooling or structured audience growth.",
        "Likely to engage sporadically without becoming a strong revenue user.",
      ],
      identifying_signals: [
        "Mostly posts about meme coins, personal bags, or general market chatter.",
        "No consistent content strategy, project role, or professional creator intent.",
      ],
    },
  ],
  primary_channels: [
    {
      channel: "Twitter/X",
      priority: "high",
      rationale:
        "The strongest intent and audience-fit signals already show up on X through founder posts, creator activity, and public engagement patterns.",
      tactics: ["Narrative threads", "Proof-based campaign breakdowns", "Creator-led launch amplification"],
    },
    {
      channel: "Telegram / Discord",
      priority: "medium",
      rationale:
        "These communities help validate intent after discovery and are where deeper community activation happens.",
      tactics: ["Closed feedback loops", "Creator outreach", "Operator community seeding"],
    },
  ],
  positioning_statement:
    "Dopamyn helps Web3 teams turn audience attention into measurable growth by combining AI-assisted ICP discovery with creator-aware campaign execution.",
  keyword_universe: {
    primary_keywords: ["Web3 marketing", "creator campaigns", "ICP discovery", "campaign ROI"],
    secondary_keywords: ["audience intelligence", "growth loops", "creator incentives", "on-chain rewards"],
    hashtags: ["#Web3Marketing", "#CryptoMarketing", "#CreatorEconomy", "#GrowthHacking"],
    negative_keywords: ["generic web2 ads", "casual crypto hobbyist", "passive holders"],
  },
  content_themes: [
    {
      theme: "Campaign ROI and Attribution",
      description: "Show how growth teams can connect execution to measurable outcomes.",
      persona_relevance: ["p1"],
      content_formats: ["Thread", "Case study", "Product explainer"],
    },
    {
      theme: "Creator Monetization With Trust",
      description: "Highlight transparent collaboration and reliable campaign opportunities for creators.",
      persona_relevance: ["p2"],
      content_formats: ["Carousel", "Short video", "Social proof post"],
    },
  ],
  confidence: {
    overall_score: 0.82,
    reasons: [
      "The project handle and website suggest a crypto-native growth product with strong creator and operator relevance.",
      "Public-facing language is consistent with Web3 marketing and campaign infrastructure.",
    ],
    data_gaps: [
      "No live enrichment yet for website entities, engagement quality, or follower overlap.",
      "No real-time pull from X or site metadata in this mocked onboarding flow.",
    ],
    recommendations_to_improve: [
      "Replace this mock object with the live ICP API response once the endpoint is wired.",
      "Fold in real content, social, and audience overlap signals to sharpen the persona ranking.",
    ],
  },
};

function isMeaningfulText(value: string | null | undefined) {
  return Boolean(value && value.trim() && value.trim() !== "...");
}

function cleanList(values: string[] | undefined) {
  return (values ?? []).filter((value) => isMeaningfulText(value));
}

function formatChatDate() {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());
}

function formatConfidenceScore(value: number) {
  return `${Math.round(value * 100)}%`;
}

export function ProjectDiscoveryChatStep({
  twitterHandle,
  website,
  onComplete,
}: ProjectDiscoveryChatStepProps) {
  const [showUserMessage, setShowUserMessage] = useState(false);
  const [showAnalysisBlock, setShowAnalysisBlock] = useState(false);
  const [showIcpResponse, setShowIcpResponse] = useState(false);
  const [stepStatuses, setStepStatuses] = useState<StepStatus[]>([
    "pending",
    "pending",
    "pending",
  ]);
  const hasScheduledResponseRef = useRef(false);

  const analysisSteps = useMemo(
    () => [
      {
        id: "x-profile",
        label: (
          <>
            Checking <span className="font-medium text-primary-text">@{twitterHandle}</span> on X
          </>
        ),
      },
      {
        id: "website",
        label: (
          <>
            Reading <span className="font-medium text-primary-text">{website}</span>
          </>
        ),
      },
      {
        id: "profile",
        label: "Pulling relevant project context and matching likely ICP segments",
      },
    ],
    [twitterHandle, website]
  );

  const topPersonas = MOCK_ICP_RESPONSE.personas.slice(0, 2);
  const antiSegments = MOCK_ICP_RESPONSE.anti_icp.slice(0, 2);
  const primaryChannels = MOCK_ICP_RESPONSE.primary_channels.slice(0, 2);
  const highlightedThemes = MOCK_ICP_RESPONSE.content_themes.slice(0, 2);
  const primaryKeywords = cleanList(MOCK_ICP_RESPONSE.keyword_universe.primary_keywords).slice(0, 6);
  const hashtags = cleanList(MOCK_ICP_RESPONSE.keyword_universe.hashtags).slice(0, 4);
  const keyDifferentiators = cleanList(MOCK_ICP_RESPONSE.project_overview.key_differentiators).slice(0, 3);
  const confidenceReasons = cleanList(MOCK_ICP_RESPONSE.confidence.reasons).slice(0, 2);
  const confidenceGaps = cleanList(MOCK_ICP_RESPONSE.confidence.data_gaps).slice(0, 2);

  useEffect(() => {
    const userMessageTimer = window.setTimeout(() => {
      setShowUserMessage(true);
    }, USER_MESSAGE_DELAY_MS);

    const analysisTimer = window.setTimeout(() => {
      setShowAnalysisBlock(true);
    }, ANALYSIS_BLOCK_DELAY_MS);

    return () => {
      window.clearTimeout(userMessageTimer);
      window.clearTimeout(analysisTimer);
    };
  }, []);

  useEffect(() => {
    if (!showAnalysisBlock) {
      return;
    }

    setStepStatuses((previous) => {
      if (previous[0] !== "pending") {
        return previous;
      }

      const next = [...previous];
      next[0] = "loading";
      return next;
    });

    const interval = window.setInterval(() => {
      setStepStatuses((previous) => {
        const next = [...previous];
        const loadingIndex = next.findIndex((status) => status === "loading");

        if (loadingIndex === -1) {
          return previous;
        }

        next[loadingIndex] = "completed";

        if (loadingIndex < next.length - 1) {
          next[loadingIndex + 1] = "loading";
        }

        return next;
      });
    }, STEP_DURATION_MS);

    return () => {
      window.clearInterval(interval);
    };
  }, [showAnalysisBlock]);

  useEffect(() => {
    const isFinished = stepStatuses.every((status) => status === "completed");

    if (!showAnalysisBlock || !isFinished || hasScheduledResponseRef.current) {
      return;
    }

    hasScheduledResponseRef.current = true;

    const responseTimer = window.setTimeout(() => {
      setShowIcpResponse(true);
    }, RESPONSE_DELAY_MS);

    return () => {
      window.clearTimeout(responseTimer);
    };
  }, [showAnalysisBlock, stepStatuses]);

  const getStatusIcon = (status: StepStatus) => {
    switch (status) {
      case "loading":
        return <Loader2 className="h-4 w-4 shrink-0 animate-spin text-red" />;
      case "completed":
        return <CheckCircle2 className="h-4 w-4 shrink-0 text-green" />;
      case "pending":
      default:
        return <Circle className="h-4 w-4 shrink-0 text-tertiary-text" />;
    }
  };

  return (
    <div className="w-full min-h-[calc(100vh-120px)]">
      <OnboardingHeader />

      <div className="mx-auto flex w-full max-w-[980px] flex-1 flex-col px-2 pb-8 pt-3 md:px-4 md:pt-6">
        <div className="flex justify-center">
          <span className="rounded-full border border-subtle-border bg-secondary-bg px-3 py-1 text-xs font-medium text-tertiary-text">
            {formatChatDate()}
          </span>
        </div>

        <div className="mt-6 flex flex-1 flex-col gap-5">
          <div className="animate-in fade-in-0 slide-in-from-left-4 duration-500">
            <div className="flex gap-3">
              <Avatar className="mt-0.5 h-10 w-10 border border-subtle-border bg-primary-card">
                <AvatarFallback className="bg-primary-card text-red">
                  <DopamynIcon width="22" height="22" aria-hidden="true" />
                </AvatarFallback>
              </Avatar>

              <div className="min-w-0">
                <p className="text-sm font-semibold text-primary-text">Dopamyn</p>
                <p className="mt-1 text-[15px] leading-7 text-primary-text">
                  Tell us about your Twitter handle and website.
                </p>
              </div>
            </div>
          </div>

          {showUserMessage ? (
            <div className="flex justify-end animate-in fade-in-0 slide-in-from-right-4 duration-500">
              <div className="max-w-[460px] rounded-[28px] border border-subtle-border bg-secondary-bg px-4 py-3 shadow-[var(--shadow-xs)]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-tertiary-text">
                  You
                </p>
                <div className="mt-2 space-y-2 text-sm text-primary-text">
                  <p>
                    <span className="mr-2 text-tertiary-text">Twitter</span>@{twitterHandle}
                  </p>
                  <p className="break-all">
                    <span className="mr-2 text-tertiary-text">Website</span>{website}
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          {showAnalysisBlock ? (
            <div className="animate-in fade-in-0 slide-in-from-bottom-4 duration-500">
              <div className="flex gap-3">
                <Avatar className="mt-0.5 h-10 w-10 border border-subtle-border bg-primary-card">
                  <AvatarFallback className="bg-primary-card text-red">
                    <DopamynIcon width="22" height="22" aria-hidden="true" />
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-primary-text">Dopamyn</p>
                  <p className="mt-1 text-[15px] leading-7 text-primary-text">
                    Let me dig into your project footprint and pull together the right context.
                  </p>

                  <Task defaultOpen className="mt-4 w-full rounded-[24px] border border-subtle-border bg-secondary-bg/70 px-4 py-3 shadow-[var(--shadow-xs)]">
                    <TaskTrigger title="Analyzing your project presence" />
                    <TaskContent>
                      <div className="space-y-3">
                        {analysisSteps.map((step, index) => (
                          <div
                            key={step.id}
                            className={cn(
                              "flex items-center gap-3 transition-all duration-300",
                              stepStatuses[index] === "pending" && "opacity-55"
                            )}
                          >
                            {getStatusIcon(stepStatuses[index] ?? "pending")}
                            <TaskItem
                              className={cn(
                                "flex items-center gap-2 transition-colors",
                                stepStatuses[index] === "loading" && "font-medium text-primary-text",
                                stepStatuses[index] === "completed" && "text-secondary-text",
                                stepStatuses[index] === "pending" && "text-tertiary-text"
                              )}
                            >
                              {step.label}
                            </TaskItem>
                          </div>
                        ))}
                      </div>
                    </TaskContent>
                  </Task>
                </div>
              </div>
            </div>
          ) : null}

          {showIcpResponse ? (
            <div className="animate-in fade-in-0 slide-in-from-bottom-4 duration-500">
              <div className="flex gap-3">
                <Avatar className="mt-0.5 h-10 w-10 border border-subtle-border bg-primary-card">
                  <AvatarFallback className="bg-primary-card text-red">
                    <DopamynIcon width="22" height="22" aria-hidden="true" />
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-primary-text">Dopamyn</p>
                  <p className="mt-1 text-[15px] leading-7 text-primary-text">
                    Here&apos;s the ICP coverage snapshot I&apos;d show after analyzing @{twitterHandle} and {website}.
                  </p>

                  <div className="mt-4 rounded-[28px] border border-subtle-border bg-secondary-bg/70 p-4 shadow-[var(--shadow-xs)] sm:p-5">
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="red">ICP coverage</Badge>
                      <Badge variant="blue">{topPersonas.length} likely personas</Badge>
                      <Badge variant="yellow">{antiSegments.length} exclusions</Badge>
                      <Badge variant="subtle">
                        Confidence {formatConfidenceScore(MOCK_ICP_RESPONSE.confidence.overall_score)}
                      </Badge>
                    </div>

                    <div className="mt-5 grid gap-3 lg:grid-cols-[1.2fr_0.8fr]">
                      <section className="rounded-[24px] border border-subtle-border bg-primary-card/80 p-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-heading font-medium text-primary-text">
                            Project overview
                          </h3>
                          <Badge variant="subtle">{MOCK_ICP_RESPONSE.project_overview.category}</Badge>
                          <Badge variant="subtle">{MOCK_ICP_RESPONSE.project_overview.stage}</Badge>
                        </div>
                        <p className="mt-3 text-sm font-semibold text-primary-text">
                          {MOCK_ICP_RESPONSE.project_overview.project_name} (@
                          {MOCK_ICP_RESPONSE.project_overview.project_handle})
                        </p>
                        <p className="mt-2 text-sm leading-6 text-secondary-text">
                          {MOCK_ICP_RESPONSE.project_overview.one_line_description}
                        </p>
                        <p className="mt-3 text-sm leading-6 text-secondary-text">
                          {MOCK_ICP_RESPONSE.positioning_statement}
                        </p>

                        <div className="mt-4">
                          <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
                            Key differentiators
                          </p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {keyDifferentiators.map((item) => (
                              <Badge key={item} variant="subtle" className="max-w-full whitespace-normal text-left">
                                {item}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </section>

                      <section className="rounded-[24px] border border-subtle-border bg-primary-card/80 p-4">
                        <h3 className="text-base font-heading font-medium text-primary-text">
                          Primary channels
                        </h3>
                        <div className="mt-3 space-y-3">
                          {primaryChannels.map((channel) => (
                            <article key={channel.channel} className="rounded-[20px] border border-subtle-border bg-secondary-bg/70 p-3">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-sm font-semibold text-primary-text">{channel.channel}</p>
                                <Badge variant={channel.priority === "high" ? "green" : "subtle"}>
                                  {channel.priority} priority
                                </Badge>
                              </div>
                              <p className="mt-2 text-sm leading-6 text-secondary-text">{channel.rationale}</p>
                              <div className="mt-3 flex flex-wrap gap-2">
                                {cleanList(channel.tactics).map((tactic) => (
                                  <Badge key={tactic} variant="subtle">
                                    {tactic}
                                  </Badge>
                                ))}
                              </div>
                            </article>
                          ))}
                        </div>
                      </section>
                    </div>

                    <div className="mt-6">
                      <h3 className="text-base font-heading font-medium text-primary-text">
                        Best-fit personas
                      </h3>
                      <p className="mt-1 text-sm leading-6 text-secondary-text">
                        These are the strongest segments to activate first once the live enrichment API is wired.
                      </p>

                      <div className="mt-4 grid gap-3 xl:grid-cols-2">
                        {topPersonas.map((persona) => (
                          <article
                            key={persona.persona_id}
                            className="rounded-[24px] border border-subtle-border bg-primary-card/80 p-4"
                          >
                            <div className="flex flex-wrap gap-2">
                              <Badge variant="green">{persona.conversion_likelihood} conversion</Badge>
                              <Badge variant="subtle">{persona.estimated_audience_size} audience</Badge>
                            </div>

                            <h4 className="mt-3 text-sm font-semibold text-primary-text">
                              {persona.persona_label}
                            </h4>
                            <p className="mt-2 text-sm leading-6 text-secondary-text">
                              {persona.description}
                            </p>

                            <div className="mt-4 grid gap-4 lg:grid-cols-2">
                              <div>
                                <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
                                  Pain points
                                </p>
                                <ul className="mt-2 space-y-2 text-sm leading-6 text-secondary-text">
                                  {cleanList(persona.pain_points).slice(0, 3).map((item) => (
                                    <li key={item} className="flex gap-2">
                                      <span className="text-tertiary-text">*</span>
                                      <span>{item}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>

                              <div>
                                <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
                                  Signal keywords
                                </p>
                                <div className="mt-2 flex flex-wrap gap-2">
                                  {cleanList(persona.behavioral_signals.twitter_bio_keywords)
                                    .slice(0, 5)
                                    .map((item) => (
                                      <Badge key={item} variant="subtle">
                                        {item}
                                      </Badge>
                                    ))}
                                </div>
                              </div>
                            </div>

                            <div className="mt-4">
                              <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
                                Messaging hooks
                              </p>
                              <div className="mt-2 flex flex-wrap gap-2">
                                {cleanList(persona.messaging_hooks).slice(0, 2).map((hook) => (
                                  <Badge
                                    key={hook}
                                    variant="subtle"
                                    className="max-w-full whitespace-normal text-left leading-5 text-secondary-text"
                                  >
                                    {hook}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          </article>
                        ))}
                      </div>
                    </div>

                    <div className="mt-6 grid gap-3 lg:grid-cols-[0.9fr_1.1fr]">
                      <section className="rounded-[24px] border border-subtle-border bg-primary-card/80 p-4">
                        <h3 className="text-base font-heading font-medium text-primary-text">
                          Keyword universe
                        </h3>

                        <div className="mt-4">
                          <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
                            Primary keywords
                          </p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {primaryKeywords.map((item) => (
                              <Badge key={item} variant="blue">
                                {item}
                              </Badge>
                            ))}
                          </div>
                        </div>

                        <div className="mt-4">
                          <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
                            Hashtags
                          </p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {hashtags.map((item) => (
                              <Badge key={item} variant="subtle">
                                {item}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </section>

                      <section className="rounded-[24px] border border-subtle-border bg-primary-card/80 p-4">
                        <h3 className="text-base font-heading font-medium text-primary-text">
                          Content themes
                        </h3>
                        <div className="mt-3 grid gap-3">
                          {highlightedThemes.map((theme) => (
                            <article key={theme.theme} className="rounded-[20px] border border-subtle-border bg-secondary-bg/70 p-3">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-sm font-semibold text-primary-text">{theme.theme}</p>
                                {cleanList(theme.content_formats).map((format) => (
                                  <Badge key={`${theme.theme}-${format}`} variant="subtle">
                                    {format}
                                  </Badge>
                                ))}
                              </div>
                              <p className="mt-2 text-sm leading-6 text-secondary-text">{theme.description}</p>
                            </article>
                          ))}
                        </div>
                      </section>
                    </div>

                    <div className="mt-6 grid gap-3 lg:grid-cols-[1.1fr_0.9fr]">
                      <section className="rounded-[24px] border border-subtle-border bg-primary-card/80 p-4">
                        <h3 className="text-base font-heading font-medium text-primary-text">
                          Segments to avoid
                        </h3>
                        <div className="mt-3 grid gap-3">
                          {antiSegments.map((segment) => (
                            <article key={segment.label} className="rounded-[20px] border border-subtle-border bg-secondary-bg/70 p-3">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-sm font-semibold text-primary-text">{segment.label}</p>
                                <Badge variant="yellow">Anti-ICP</Badge>
                              </div>
                              <p className="mt-2 text-sm leading-6 text-secondary-text">{segment.description}</p>
                              <ul className="mt-3 space-y-2 text-sm leading-6 text-secondary-text">
                                {cleanList(segment.why_not_target).slice(0, 2).map((item) => (
                                  <li key={item} className="flex gap-2">
                                    <span className="text-tertiary-text">*</span>
                                    <span>{item}</span>
                                  </li>
                                ))}
                              </ul>
                            </article>
                          ))}
                        </div>
                      </section>

                      <section className="rounded-[24px] border border-subtle-border bg-primary-card/80 p-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-heading font-medium text-primary-text">
                            Confidence
                          </h3>
                          <Badge variant="green">
                            {formatConfidenceScore(MOCK_ICP_RESPONSE.confidence.overall_score)}
                          </Badge>
                        </div>

                        <div className="mt-4">
                          <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
                            Why this looks strong
                          </p>
                          <ul className="mt-2 space-y-2 text-sm leading-6 text-secondary-text">
                            {confidenceReasons.map((item) => (
                              <li key={item} className="flex gap-2">
                                <span className="text-tertiary-text">*</span>
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="mt-4">
                          <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
                            Current data gaps
                          </p>
                          <ul className="mt-2 space-y-2 text-sm leading-6 text-secondary-text">
                            {confidenceGaps.map((item) => (
                              <li key={item} className="flex gap-2">
                                <span className="text-tertiary-text">*</span>
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </section>
                    </div>

                    <div className="mt-6 flex justify-end">
                      <Button onClick={onComplete} variant="primary" className="onboarding-btn onboarding-btn-primary min-w-[220px]">
                        Continue
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
