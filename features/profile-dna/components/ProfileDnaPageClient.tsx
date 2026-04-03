"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Rocket,
  Shield,
  Star,
  TrendingUp,
  User,
} from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import type { OnboardingState } from "@/features/onboarding/types";
import { fetchProjectDnaSummaryViaRoute } from "@/features/project/api/project-dna";
import { getProjectProfileSummaryData } from "@/features/project/api/profile-summary";
import { useProfileDNA } from "@/features/profile-dna/useProfileDNA";
import type {
  ProjectDnaSourceRow,
  ProjectNamedItem,
  ProjectProfileSummaryResponse,
  ProjectReference,
} from "@/features/project/types";

interface ProfileDnaPageClientProps {
  profileHandle: string;
}

type SourceEntry = {
  id: string;
  href?: string | null;
  label: string;
  posted?: string;
};

type FactSource = "System" | "User" | "Both" | "Missing";
type FactCluster = "Identity" | "Strategy" | "Token" | "Distribution" | "Growth";

type ProfileFactRow = {
  label: string;
  cluster: FactCluster;
  value: string;
  source: FactSource;
  missing: boolean;
  note?: string;
};

const WIKI_PARAGRAPH_CLASS_NAME =
  "mt-3 text-base leading-7 text-secondary-text body-readable";
const WIKI_SECTION_HEADING_CLASS_NAME =
  "text-2xl font-heading font-medium tracking-[-0.02em] text-primary-text";
const WIKI_LINK_CLASS_NAME = "text-blue underline decoration-[0.08em] underline-offset-2";

const SOURCE_BADGE_VARIANT: Record<FactSource, "green" | "blue" | "subtle" | "yellow"> = {
  Both: "green",
  User: "blue",
  System: "subtle",
  Missing: "yellow",
};
const NOTHING_FOUND = "Nothing found";
const ONBOARDING_EDIT_HREF = "/onboarding?origin=%2Fprofile-dna";

const CONTENT_SECTIONS = [
  { id: "profile-facts", label: "Profile facts" },
  { id: "identity", label: "Identity" },
  { id: "swot", label: "SWOT analysis" },
  { id: "team", label: "Team & leadership" },
  { id: "presence", label: "Presence" },
  { id: "market-context", label: "Market context" },
  { id: "audience-signal", label: "Audience signal" },
  { id: "execution-readiness", label: "Execution readiness" },
  { id: "funding", label: "Funding & investors" },
  { id: "token-economics", label: "Token economics" },
  { id: "sources", label: "Sources" },
] as const;

function hasText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function clean(value: string | null | undefined): string | null {
  return hasText(value) ? value.trim() : null;
}

function labelize(value: string): string {
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function toText(value: string | null | undefined, fallback = "Not stated"): string {
  return hasText(value) ? value.trim() : fallback;
}

function toList(values: string[] | null | undefined): string[] {
  if (!Array.isArray(values)) return [];
  return values.filter((value): value is string => hasText(value)).map((value) => value.trim());
}

function toNamedItems(values: ProjectNamedItem[] | null | undefined): ProjectNamedItem[] {
  if (!Array.isArray(values)) return [];
  return values.filter((item): item is ProjectNamedItem => Boolean(item) && hasText(item.name));
}

function formatHandle(handle: string): string {
  const normalized = handle.trim().replace(/^@/, "");
  return normalized.length > 0 ? `@${normalized}` : "@unknown";
}

function formatPostedDate(value?: string | null): string {
  if (!hasText(value)) return "Date unknown";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function normalizeForCompare(value: string): string {
  return value.trim().toLowerCase();
}

function mergeFact(
  label: string,
  cluster: FactCluster,
  options: {
    systemValue?: string | null;
    userValue?: string | null;
  }
): ProfileFactRow {
  const systemValue = clean(options.systemValue);
  const userValue = clean(options.userValue);

  if (userValue && systemValue) {
    if (normalizeForCompare(userValue) === normalizeForCompare(systemValue)) {
      return {
        label,
        cluster,
        value: userValue,
        source: "Both",
        missing: false,
      };
    }

    return {
      label,
      cluster,
      value: userValue,
      source: "Both",
      missing: false,
      note: `System also identified: ${systemValue}`,
    };
  }

  if (userValue) {
    return {
      label,
      cluster,
      value: userValue,
      source: "User",
      missing: false,
    };
  }

  if (systemValue) {
    return {
      label,
      cluster,
      value: systemValue,
      source: "System",
      missing: false,
    };
  }

  return {
    label,
    cluster,
    value: NOTHING_FOUND,
    source: "Missing",
    missing: true,
  };
}

function toReadableList(value: string[] | null | undefined): string | null {
  const items = toList(value);
  return items.length > 0 ? items.map(labelize).join(", ") : null;
}

function collectSocialLinks(onboarding: Partial<OnboardingState> | null | undefined): {
  website: string | null;
  telegram: string | null;
  otherLinks: string | null;
} {
  const socialEntries = Object.entries(onboarding?.socialLinks ?? {}).filter(
    ([, value]) => hasText(value)
  );
  const website =
    clean(onboarding?.socialLinks?.website) ?? clean(onboarding?.brandStageDetails?.websiteOrAppLink);
  const telegram = clean(onboarding?.socialLinks?.telegram);

  const otherLinks = socialEntries
    .filter(([key]) => key !== "website" && key !== "telegram")
    .map(([key, value]) => `${labelize(key)}: ${value.trim()}`)
    .join(" | ");

  return {
    website,
    telegram,
    otherLinks: clean(otherLinks),
  };
}

function appendReference(
  bucket: SourceEntry[],
  seen: Set<string>,
  label: string,
  reference: ProjectReference | null | undefined
) {
  const tweetId = reference?.tweetId?.trim();
  if (!tweetId) {
    return;
  }

  const id = `tweet:${tweetId}`;
  if (seen.has(id)) {
    return;
  }

  seen.add(id);
  bucket.push({
    id,
    href: `https://x.com/i/status/${tweetId}`,
    label,
    posted: reference?.posted ?? undefined,
  });
}

function formatSourceTypeLabel(value?: string | null): string {
  if (!hasText(value)) return "Source";

  return value
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function toPublicSourceHref(source: ProjectDnaSourceRow): string | null {
  const candidate = clean(source.sourceUrl) ?? clean(source.sourceRef);
  if (!candidate) {
    return null;
  }

  if (/api(\.|\.test)?\.dopamyn\.fun/i.test(candidate)) {
    return null;
  }

  return candidate;
}

function buildSourceLabel(source: ProjectDnaSourceRow): string {
  const payloadTitle =
    (typeof source.payload?.title === "string" && source.payload.title.trim()) ||
    (typeof source.payload?.displayName === "string" && source.payload.displayName.trim()) ||
    (typeof source.payload?.handle === "string" && source.payload.handle.trim()) ||
    null;

  if (payloadTitle) {
    return `${formatSourceTypeLabel(source.sourceType)}: ${payloadTitle}`;
  }

  if (hasText(source.sourceRef) && !/^https?:\/\//i.test(source.sourceRef)) {
    return `${formatSourceTypeLabel(source.sourceType)}: ${source.sourceRef.trim()}`;
  }

  return formatSourceTypeLabel(source.sourceType);
}

function appendSourceRow(bucket: SourceEntry[], seen: Set<string>, source: ProjectDnaSourceRow) {
  const href = toPublicSourceHref(source);
  const id = href ? `href:${href}` : `source:${source.id}`;

  if (seen.has(id)) {
    return;
  }

  seen.add(id);
  bucket.push({
    id,
    href,
    label: buildSourceLabel(source),
    posted: source.fetchedAt ?? source.createdAt ?? undefined,
  });
}

function collectSources(data: ProjectProfileSummaryResponse): SourceEntry[] {
  const sources: SourceEntry[] = [];
  const seen = new Set<string>();

  data.funding_info?.previous_rounds?.forEach((round) => {
    appendReference(sources, seen, toText(round.stage, "Funding round"), round.reference);
  });

  toNamedItems(data.core_technology?.product_ecosystem).forEach((item) => {
    appendReference(sources, seen, `Product: ${item.name}`, item.reference);
  });

  toNamedItems(data.recent_developments).forEach((item) => {
    appendReference(sources, seen, `Update: ${item.name}`, item.reference);
  });

  toNamedItems(data.community_initiatives).forEach((item) => {
    appendReference(sources, seen, `Initiative: ${item.name}`, item.reference);
  });

  toNamedItems(data.strategic_partnerships?.community_growth).forEach((item) => {
    appendReference(sources, seen, `Partnership: ${item.name}`, item.reference);
  });

  toNamedItems(data.strategic_partnerships?.strategic_alliances).forEach((item) => {
    appendReference(sources, seen, `Alliance: ${item.name}`, item.reference);
  });

  toNamedItems(data.strategic_partnerships?.technology_integrations).forEach((item) => {
    appendReference(sources, seen, `Integration: ${item.name}`, item.reference);
  });

  appendReference(sources, seen, "Market strength", data.market_strength?.reference);
  appendReference(
    sources,
    seen,
    "User adoption",
    data.market_performance?.user_adoption?.reference
  );
  appendReference(
    sources,
    seen,
    "Financial performance",
    data.market_performance?.financial_performance?.reference
  );

  data.events_participation?.attended?.forEach((event) => {
    appendReference(
      sources,
      seen,
      `Event: ${toText(event.name, "Conference")}`,
      event.reference
    );
  });

  data.__projectDnaMeta?.sourceRows?.forEach((source) => {
    appendSourceRow(sources, seen, source);
  });

  return sources;
}

export default function ProfileDnaPageClient({ profileHandle }: ProfileDnaPageClientProps) {
  const fallbackData = useMemo(() => getProjectProfileSummaryData(profileHandle), [profileHandle]);
  const [data, setData] = useState(fallbackData);
  const [isCheckingLiveData, setIsCheckingLiveData] = useState(true);
  const { onboardingState } = useProfileDNA();

  useEffect(() => {
    let isCancelled = false;

    setData(fallbackData);
    setIsCheckingLiveData(true);

    async function loadProjectDna() {
      try {
        const liveData = await fetchProjectDnaSummaryViaRoute(profileHandle);
        if (!isCancelled && liveData) {
          setData(liveData);
        }
      } catch (error) {
        console.error("Failed to load live Project DNA summary:", error);
      } finally {
        if (!isCancelled) {
          setIsCheckingLiveData(false);
        }
      }
    }

    void loadProjectDna();

    return () => {
      isCancelled = true;
    };
  }, [fallbackData, profileHandle]);

  const [activeSection, setActiveSection] = useState<string>(CONTENT_SECTIONS[0].id);
  const navBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const sectionIds = CONTENT_SECTIONS.map((s) => s.id);
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter(Boolean) as HTMLElement[];

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
            break;
          }
        }
      },
      { rootMargin: "-20% 0px -60% 0px", threshold: 0 }
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [data]);

  const scrollNavItemIntoView = useCallback((sectionId: string) => {
    const navBar = navBarRef.current;
    if (!navBar) return;
    const pill = navBar.querySelector(`[data-section="${sectionId}"]`) as HTMLElement | null;
    if (pill?.scrollIntoView) {
      pill.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    }
  }, []);

  useEffect(() => {
    scrollNavItemIntoView(activeSection);
  }, [activeSection, scrollNavItemIntoView]);

  const formattedHandle = formatHandle(data.handle);
  const systemNarratives = toReadableList(data.narratives);
  const userNarratives = toReadableList(onboardingState?.narratives ?? null);
  const userGoals = toReadableList(onboardingState?.goals ?? null);
  const marketingAgencies = toList(data.investors?.["Marketing agencies"] ?? []);
  const tokenUtilitySummary = data.executive_summary?.["Token Utility"]?.summary;
  const projectIdentitySummary = data.executive_summary?.["Project Identity"]?.summary;
  const businessModelSummary = data.executive_summary?.["Business Model"]?.summary;
  const targetAudienceSummary = data.executive_summary?.["Target Audience"]?.summary;
  const competitiveAdvantageSummary = data.executive_summary?.["Competitive Advantage"]?.summary;
  const missionSummary = data.executive_summary?.["Problem Solved/Mission"]?.summary;
  const productEcosystem = toNamedItems(data.core_technology?.product_ecosystem);
  const coreFeatures = toNamedItems(data.core_technology?.core_features);
  const communityInitiatives = toNamedItems(data.community_initiatives);
  const communityGrowthPartners = toNamedItems(data.strategic_partnerships?.community_growth);
  const strategicAlliances = toNamedItems(data.strategic_partnerships?.strategic_alliances);
  const technologyIntegrations = toNamedItems(data.strategic_partnerships?.technology_integrations);
  const recentDevelopments = toNamedItems(data.recent_developments);
  const sources = collectSources(data);
  const liveSummaryMeta = data.__projectDnaMeta;
  const hasLiveSummary =
    Boolean(liveSummaryMeta?.summaryShape) || (liveSummaryMeta?.sourceRows?.length ?? 0) > 0;

  const swot = data.swot_analysis;
  const hasSwot =
    (swot?.strengths?.length ?? 0) > 0 ||
    (swot?.weaknesses?.length ?? 0) > 0 ||
    (swot?.opportunities?.length ?? 0) > 0 ||
    (swot?.threats?.length ?? 0) > 0;

  const teamMembers = (data.team_and_leadership?.core_team_members ?? []).filter(
    (m) => hasText(m?.name_or_handle) || hasText(m?.role)
  );
  const teamOverview = clean(data.team_and_leadership?.team_overview_and_culture);
  const technicalExpertise = toList(data.team_and_leadership?.technical_expertise_demonstrated);
  const milestones = toList(
    data.team_and_leadership?.execution_track_record_and_milestones_achieved
  );
  const hasTeam = teamMembers.length > 0 || hasText(teamOverview);

  const fundingRounds = (data.funding_info?.previous_rounds ?? []).filter(
    (r) => hasText(r?.stage) || hasText(r?.amount_raised?.toString())
  );
  const investorGroups = Object.entries(data.investors ?? {}).filter(
    ([, values]) => Array.isArray(values) && values.length > 0
  );
  const hasFunding = fundingRounds.length > 0 || investorGroups.length > 0;

  const tokenEcon = data.token_economics;
  const tokenFunctions = toList(tokenEcon?.functions);
  const hasTokenEcon =
    tokenFunctions.length > 0 ||
    hasText(tokenEcon?.distribution) ||
    hasText(tokenEcon?.token_buybacks_burns);

  const socialLinks = collectSocialLinks(onboardingState);

  const userRole = onboardingState?.individualRole
    ? labelize(onboardingState.individualRole)
    : onboardingState?.brandType
      ? labelize(onboardingState.brandType)
      : null;

  const userAffiliation =
    clean(onboardingState?.affiliationProject) ??
    (onboardingState?.affiliation ? labelize(onboardingState.affiliation) : null);

  const userTokenStatus = onboardingState?.token?.tokenStatus
    ? labelize(onboardingState.token.tokenStatus)
    : onboardingState?.brandStageDetails?.launchStatus
      ? labelize(onboardingState.brandStageDetails.launchStatus)
      : null;

  const userTokenTicker =
    clean(onboardingState?.token?.cashtag) ?? clean(onboardingState?.token?.ticker);

  const systemTokenTicker =
    clean(data.token_symbol) ?? clean(data.token_name) ?? clean(data.token_type);

  const profileFacts: ProfileFactRow[] = [
    mergeFact("Handle", "Identity", { systemValue: formattedHandle }),
    mergeFact("Flow type", "Identity", {
      userValue: onboardingState?.flowType ? labelize(onboardingState.flowType) : null,
    }),
    mergeFact("Role / project type", "Identity", { userValue: userRole }),
    mergeFact("Affiliation", "Identity", { userValue: userAffiliation }),
    mergeFact("Narratives", "Strategy", {
      systemValue: systemNarratives,
      userValue: userNarratives,
    }),
    mergeFact("Goals", "Strategy", { userValue: userGoals }),
    mergeFact("Token status", "Token", { userValue: userTokenStatus }),
    mergeFact("Token ticker / cashtag", "Token", {
      systemValue: systemTokenTicker,
      userValue: userTokenTicker,
    }),
    mergeFact("Blockchain", "Token", {
      userValue:
        clean(onboardingState?.token?.blockchain) ?? clean(onboardingState?.brandStageDetails?.chain),
    }),
    mergeFact("Contract address", "Token", {
      userValue: clean(onboardingState?.token?.contractAddress),
    }),
    mergeFact("Website or app", "Distribution", {
      userValue: socialLinks.website,
    }),
    mergeFact("Telegram", "Distribution", {
      userValue: socialLinks.telegram,
    }),
    mergeFact("Other links", "Distribution", {
      userValue: socialLinks.otherLinks,
    }),
    mergeFact("Total users", "Growth", {
      systemValue: clean(data.market_performance?.user_adoption?.total_users),
    }),
    mergeFact("Active participants", "Growth", {
      systemValue: clean(data.market_performance?.user_adoption?.active_users),
    }),
    mergeFact("Rewards distributed", "Growth", {
      systemValue: clean(data.market_performance?.user_adoption?.transaction_volume_platform),
    }),
    mergeFact("Recognition", "Growth", {
      systemValue: clean(data.market_strength?.industry_recognition),
    }),
  ];

  const hasMissingFacts = profileFacts.some((row) => row.missing);

  const sourceCounts = profileFacts.reduce(
    (accumulator, row) => {
      accumulator[row.source] += 1;
      return accumulator;
    },
    { System: 0, User: 0, Both: 0, Missing: 0 } satisfies Record<FactSource, number>
  );

  const [
    profileFactsSection,
    identitySection,
    swotSection,
    teamSection,
    presenceSection,
    marketContextSection,
    audienceSignalSection,
    executionReadinessSection,
    fundingSection,
    tokenEconSection,
    sourcesSection,
  ] = CONTENT_SECTIONS;

  const coverageCount = profileFacts.length - sourceCounts.Missing;
  const coveragePercent = Math.round((coverageCount / profileFacts.length) * 100);

  return (
    <div className="min-h-screen bg-primary-bg text-primary-text">
      <article className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
        <header className="border-b border-subtle-border pb-6">
          <p className="text-xs font-body uppercase tracking-[0.12em] text-tertiary-text">
            Profile DNA
          </p>
          <h1 className="mt-2 text-3xl leading-tight font-heading font-medium tracking-[-0.03em] text-primary-text">
            {formattedHandle} Profile Summary
          </h1>
          <p className="mt-3 max-w-4xl text-base leading-7 text-secondary-text body-readable">
            {toText(data.one_line_description)}
          </p>

          {data.narratives && data.narratives.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {data.narratives.map((narrative) => (
                <Badge key={narrative} variant="subtle">
                  {labelize(narrative)}
                </Badge>
              ))}
            </div>
          ) : null}

          <div className="mt-4 rounded-2xl border border-subtle-border bg-secondary-bg px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={isCheckingLiveData ? "subtle" : hasLiveSummary ? "green" : "yellow"}>
                {isCheckingLiveData
                  ? "Loading public context"
                  : hasLiveSummary
                    ? "Public context ready"
                    : "Public context unavailable"}
              </Badge>
              {hasText(liveSummaryMeta?.sourceProvider) ? (
                <Badge variant="subtle">Provider: {liveSummaryMeta?.sourceProvider}</Badge>
              ) : null}
              {hasText(liveSummaryMeta?.modelUsed) ? (
                <Badge variant="subtle">Model: {liveSummaryMeta?.modelUsed}</Badge>
              ) : null}
              {hasText(liveSummaryMeta?.summaryShape) ? (
                <Badge variant="subtle">Shape: {liveSummaryMeta?.summaryShape}</Badge>
              ) : null}
            </div>
            <p className="mt-2 text-sm leading-6 text-secondary-text">
              {isCheckingLiveData
                ? "Checking the latest Project DNA record for this handle."
                : hasLiveSummary
                  ? "This page is reading the latest Project DNA dossier returned by the live backend."
                  : "No live Project DNA dossier has been attached yet, so the page is falling back to local defaults."}
            </p>
          </div>

          <div className="mt-4 flex items-center gap-4">
            <div className="flex-1 max-w-xs">
              <div className="flex items-baseline justify-between mb-1.5">
                <span className="text-xs font-medium text-secondary-text">
                  Profile completeness
                </span>
                <span className="text-xs font-medium text-primary-text">
                  {coverageCount}/{profileFacts.length}
                </span>
              </div>
              <Progress value={coveragePercent} className="h-2" />
            </div>
            <span className="text-xs text-tertiary-text">
              {sources.length} source references
            </span>
          </div>
        </header>

        <nav
          ref={navBarRef}
          aria-label="Contents"
          className="sticky top-[var(--app-sticky-top)] z-10 -mx-4 mt-6 overflow-x-auto border-b border-subtle-border bg-primary-bg/95 px-4 backdrop-blur-sm sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
          style={{ scrollbarWidth: "none" }}
        >
          <div className="flex gap-1 py-2">
            {CONTENT_SECTIONS.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                data-section={section.id}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                  activeSection === section.id
                    ? "bg-primary-text text-inverse-text"
                    : "text-secondary-text hover:bg-subtle-bg hover:text-primary-text"
                }`}
              >
                {section.label}
              </a>
            ))}
          </div>
        </nav>

        <div className="mt-8 space-y-10">
            <section id={profileFactsSection.id} className="border-t border-subtle-border pt-5">
              <h2 className={WIKI_SECTION_HEADING_CLASS_NAME}>{profileFactsSection.label}</h2>
              <p className={WIKI_PARAGRAPH_CLASS_NAME}>
                System-identified context and onboarding inputs are merged in one record. If both
                exist, user-provided values are prioritized and system variance is preserved as a note.
              </p>

              <div className="mt-4 overflow-x-auto rounded-2xl border border-subtle-border">
                <table className="w-full min-w-[680px] border-collapse text-sm leading-6">
                  <thead>
                    <tr className="border-b border-subtle-border bg-table-header-bg">
                      <th className="w-[28%] px-3 py-2 text-left text-xs font-medium uppercase tracking-[0.08em] text-table-header-text">
                        Fact
                      </th>
                      <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-[0.08em] text-table-header-text">
                        Value
                      </th>
                      <th className="w-[96px] px-3 py-2 text-left text-xs font-medium uppercase tracking-[0.08em] text-table-header-text">
                        Source
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {profileFacts.map((row, index) => (
                      <tr
                        key={row.label}
                        className={`${index > 0 ? "border-t border-subtle-border" : ""}${row.missing ? " border-l-2 border-l-yellow" : ""}`}
                      >
                        <th
                          scope="row"
                          className="px-3 py-2 align-top text-left text-sm font-medium text-primary-text"
                        >
                          {row.label}
                          <span className="ml-2 text-xs font-normal uppercase tracking-[0.06em] text-tertiary-text">
                            {row.cluster}
                          </span>
                        </th>
                        <td className="px-3 py-2 align-top text-sm text-secondary-text">
                          {row.missing ? (
                            <>
                              <span className="text-tertiary-text">{row.value}.</span>{" "}
                              <Link href={ONBOARDING_EDIT_HREF} className={WIKI_LINK_CLASS_NAME}>
                                Fill onboarding details
                              </Link>
                            </>
                          ) : (
                            <span>{row.value}</span>
                          )}
                          {row.note ? (
                            <p className="mt-1 text-sm text-tertiary-text">{row.note}</p>
                          ) : null}
                        </td>
                        <td className="px-3 py-2 align-top">
                          <Badge variant={SOURCE_BADGE_VARIANT[row.source]}>{row.source}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {hasMissingFacts ? (
                <p className={WIKI_PARAGRAPH_CLASS_NAME}>
                  Missing rows can be completed through onboarding. {" "}
                  <Link href={ONBOARDING_EDIT_HREF} className={WIKI_LINK_CLASS_NAME}>
                    Open onboarding
                  </Link>
                  .
                </p>
              ) : null}
            </section>

            <section id={identitySection.id} className="border-t border-subtle-border pt-5">
              <h2 className={WIKI_SECTION_HEADING_CLASS_NAME}>{identitySection.label}</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-subtle-border bg-secondary-bg px-4 py-3">
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">Project identity</p>
                  <p className="mt-2 text-sm leading-6 text-primary-text">{toText(projectIdentitySummary)}</p>
                </div>
                <div className="rounded-xl border border-subtle-border bg-secondary-bg px-4 py-3">
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">Target audience</p>
                  <p className="mt-2 text-sm leading-6 text-primary-text">{toText(targetAudienceSummary)}</p>
                </div>
                <div className="rounded-xl border border-subtle-border bg-secondary-bg px-4 py-3">
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">Narratives</p>
                  <p className="mt-2 text-sm leading-6 text-primary-text">{systemNarratives ?? "Not stated"}</p>
                </div>
                <div className="rounded-xl border border-subtle-border bg-secondary-bg px-4 py-3">
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">Token utility</p>
                  <p className="mt-2 text-sm leading-6 text-primary-text">{toText(tokenUtilitySummary)}</p>
                </div>
              </div>
            </section>

            {hasSwot ? (
              <section id={swotSection.id} className="border-t border-subtle-border pt-5">
                <h2 className={WIKI_SECTION_HEADING_CLASS_NAME}>{swotSection.label}</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {(toList(swot?.strengths).length > 0) ? (
                    <div className="rounded-xl border border-subtle-border bg-green-bg/40 px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Star className="h-4 w-4 text-green" />
                        <p className="text-xs font-medium uppercase tracking-[0.08em] text-green">Strengths</p>
                      </div>
                      <ul className="mt-2 space-y-1 text-sm leading-6 text-primary-text">
                        {toList(swot!.strengths).map((item) => (
                          <li key={item} className="flex gap-2">
                            <span className="shrink-0 text-green">+</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {(toList(swot?.weaknesses).length > 0) ? (
                    <div className="rounded-xl border border-subtle-border bg-yellow-bg/40 px-4 py-3">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-yellow" />
                        <p className="text-xs font-medium uppercase tracking-[0.08em] text-yellow">Weaknesses</p>
                      </div>
                      <ul className="mt-2 space-y-1 text-sm leading-6 text-primary-text">
                        {toList(swot!.weaknesses).map((item) => (
                          <li key={item} className="flex gap-2">
                            <span className="shrink-0 text-yellow">-</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {(toList(swot?.opportunities).length > 0) ? (
                    <div className="rounded-xl border border-subtle-border bg-blue-bg/40 px-4 py-3">
                      <div className="flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 text-blue" />
                        <p className="text-xs font-medium uppercase tracking-[0.08em] text-blue">Opportunities</p>
                      </div>
                      <ul className="mt-2 space-y-1 text-sm leading-6 text-primary-text">
                        {toList(swot!.opportunities).map((item) => (
                          <li key={item} className="flex gap-2">
                            <span className="shrink-0 text-blue">+</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {(toList(swot?.threats).length > 0) ? (
                    <div className="rounded-xl border border-subtle-border bg-red-bg/40 px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Shield className="h-4 w-4 text-red" />
                        <p className="text-xs font-medium uppercase tracking-[0.08em] text-red">Threats</p>
                      </div>
                      <ul className="mt-2 space-y-1 text-sm leading-6 text-primary-text">
                        {toList(swot!.threats).map((item) => (
                          <li key={item} className="flex gap-2">
                            <span className="shrink-0 text-red">!</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              </section>
            ) : null}

            {hasTeam ? (
              <section id={teamSection.id} className="border-t border-subtle-border pt-5">
                <h2 className={WIKI_SECTION_HEADING_CLASS_NAME}>{teamSection.label}</h2>

                {teamOverview ? (
                  <p className={WIKI_PARAGRAPH_CLASS_NAME}>{teamOverview}</p>
                ) : null}

                {teamMembers.length > 0 ? (
                  <div className="mt-4 space-y-2">
                    {teamMembers.map((member, idx) => (
                      <div
                        key={member.name_or_handle ?? idx}
                        className="flex items-start gap-3 rounded-xl border border-subtle-border bg-secondary-bg px-4 py-3"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-subtle-bg">
                          <User className="h-4 w-4 text-tertiary-text" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium text-primary-text">
                              {toText(member.name_or_handle)}
                            </p>
                            {hasText(member.role) ? (
                              <Badge variant="subtle">{member.role}</Badge>
                            ) : null}
                          </div>
                          {hasText(member.profile_summary) ? (
                            <p className="mt-1 text-sm leading-6 text-secondary-text">
                              {member.profile_summary}
                            </p>
                          ) : null}
                          {hasText(member.linkedin_or_profile_link) ? (
                            <a
                              href={member.linkedin_or_profile_link!}
                              target="_blank"
                              rel="noreferrer"
                              className={`mt-1 inline-flex items-center gap-1 text-xs ${WIKI_LINK_CLASS_NAME}`}
                            >
                              Profile <ArrowUpRight className="h-3 w-3" />
                            </a>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}

                {technicalExpertise.length > 0 ? (
                  <div className="mt-4">
                    <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
                      Technical expertise
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {technicalExpertise.map((skill) => (
                        <Badge key={skill} variant="subtle">{skill}</Badge>
                      ))}
                    </div>
                  </div>
                ) : null}

                {milestones.length > 0 ? (
                  <div className="mt-4">
                    <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
                      Milestones
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {milestones.map((milestone, idx) => (
                        <li key={milestone} className="flex items-start gap-2 text-sm leading-6 text-secondary-text">
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-subtle-bg text-xs font-medium text-tertiary-text">
                            {idx + 1}
                          </span>
                          <span>{milestone}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </section>
            ) : null}

            <section id={presenceSection.id} className="border-t border-subtle-border pt-5">
              <h2 className={WIKI_SECTION_HEADING_CLASS_NAME}>{presenceSection.label}</h2>

              {productEcosystem.length > 0 ? (
                <>
                  <p className="mt-4 text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">Product ecosystem</p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-base leading-7 text-secondary-text">
                    {productEcosystem.map((item) => (
                      <li key={item.name}>
                        <span className="font-medium text-primary-text">{item.name}:</span>{" "}
                        {toText(item.description)}
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className={WIKI_PARAGRAPH_CLASS_NAME}>No product ecosystem entries are available.</p>
              )}

              {marketingAgencies.length > 0 ? (
                <>
                  <p className="mt-4 text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">Marketing agencies</p>
                  <p className="mt-2 text-base leading-7 text-secondary-text">
                    {marketingAgencies.join(", ")}.
                  </p>
                </>
              ) : null}

              {communityInitiatives.length > 0 ? (
                <>
                  <p className="mt-4 text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">Community initiatives</p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-base leading-7 text-secondary-text">
                    {communityInitiatives.map((initiative) => (
                      <li key={initiative.name}>
                        <span className="font-medium text-primary-text">{initiative.name}:</span>{" "}
                        {toText(initiative.description)}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </section>

            <section id={marketContextSection.id} className="border-t border-subtle-border pt-5">
              <h2 className={WIKI_SECTION_HEADING_CLASS_NAME}>{marketContextSection.label}</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-subtle-border bg-secondary-bg px-4 py-3">
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">Market analysis</p>
                  <p className="mt-2 text-sm leading-6 text-primary-text">{toText(data.market_analysis?.target_audience)}</p>
                </div>
                <div className="rounded-xl border border-subtle-border bg-secondary-bg px-4 py-3">
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">Market trends</p>
                  <p className="mt-2 text-sm leading-6 text-primary-text">{toText(data.market_analysis?.market_trends)}</p>
                </div>
                <div className="rounded-xl border border-subtle-border bg-secondary-bg px-4 py-3">
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">Mission</p>
                  <p className="mt-2 text-sm leading-6 text-primary-text">{toText(missionSummary)}</p>
                </div>
                <div className="rounded-xl border border-subtle-border bg-secondary-bg px-4 py-3">
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">Industry recognition</p>
                  <p className="mt-2 text-sm leading-6 text-primary-text">{toText(data.market_strength?.industry_recognition)}</p>
                </div>
              </div>
            </section>

            <section id={audienceSignalSection.id} className="border-t border-subtle-border pt-5">
              <h2 className={WIKI_SECTION_HEADING_CLASS_NAME}>{audienceSignalSection.label}</h2>
              <p className={WIKI_PARAGRAPH_CLASS_NAME}>{toText(data.market_strength?.user_growth_momentum)}</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-subtle-border bg-secondary-bg px-4 py-4">
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">Total users</p>
                  <p className="mt-2 text-2xl font-heading font-medium tracking-[-0.03em] text-primary-text">
                    {toText(data.market_performance?.user_adoption?.total_users)}
                  </p>
                </div>
                <div className="rounded-2xl border border-subtle-border bg-secondary-bg px-4 py-4">
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">Active users</p>
                  <p className="mt-2 text-2xl font-heading font-medium tracking-[-0.03em] text-primary-text">
                    {toText(data.market_performance?.user_adoption?.active_users)}
                  </p>
                </div>
                <div className="rounded-2xl border border-subtle-border bg-secondary-bg px-4 py-4">
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">Rewards distributed</p>
                  <p className="mt-2 text-2xl font-heading font-medium tracking-[-0.03em] text-primary-text">
                    {toText(data.market_performance?.user_adoption?.transaction_volume_platform)}
                  </p>
                </div>
                <div className="rounded-2xl border border-subtle-border bg-secondary-bg px-4 py-4">
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">Adoption details</p>
                  <p className="mt-2 text-sm leading-6 text-primary-text">
                    {toText(data.market_performance?.user_adoption?.other_adoption_metrics)}
                  </p>
                </div>
              </div>
              {hasText(data.market_performance?.financial_performance?.revenue) ? (
                <div className="mt-3 rounded-xl border border-subtle-border bg-secondary-bg px-4 py-3">
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">Financial performance</p>
                  <p className="mt-2 text-sm leading-6 text-primary-text">
                    {data.market_performance!.financial_performance!.revenue}
                  </p>
                </div>
              ) : null}
            </section>

            <section id={executionReadinessSection.id} className="border-t border-subtle-border pt-5">
              <h2 className={WIKI_SECTION_HEADING_CLASS_NAME}>{executionReadinessSection.label}</h2>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-subtle-border bg-secondary-bg px-4 py-3">
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">Business model</p>
                  <p className="mt-2 text-sm leading-6 text-primary-text">{toText(businessModelSummary)}</p>
                </div>
                <div className="rounded-xl border border-subtle-border bg-secondary-bg px-4 py-3">
                  <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">Competitive advantage</p>
                  <p className="mt-2 text-sm leading-6 text-primary-text">{toText(competitiveAdvantageSummary)}</p>
                </div>
              </div>

              {coreFeatures.length > 0 ? (
                <>
                  <p className="mt-4 text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">Core features</p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-base leading-7 text-secondary-text">
                    {coreFeatures.map((feature) => (
                      <li key={feature.name}>
                        <span className="font-medium text-primary-text">{feature.name}:</span>{" "}
                        {toText(feature.description)}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}

              {data.future_outlook?.roadmap_highlights?.length ? (
                <>
                  <p className="mt-4 text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">Roadmap highlights</p>
                  <p className="mt-2 text-base leading-7 text-secondary-text">
                    {toList(data.future_outlook.roadmap_highlights).join("; ")}.
                  </p>
                </>
              ) : null}

              {recentDevelopments.length > 0 ? (
                <>
                  <p className="mt-4 text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">Recent shipping cadence</p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-base leading-7 text-secondary-text">
                    {recentDevelopments.slice(0, 6).map((item) => (
                      <li key={item.name}>
                        <span className="font-medium text-primary-text">{item.name}:</span>{" "}
                        {toText(item.description)}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}

              {communityGrowthPartners.length > 0 ||
              strategicAlliances.length > 0 ||
              technologyIntegrations.length > 0 ? (
                <>
                  <p className="mt-4 text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">Key ecosystem links</p>
                  <p className="mt-2 text-base leading-7 text-secondary-text">
                    {communityGrowthPartners.map((item) => item.name).join(", ")}
                    {communityGrowthPartners.length > 0 &&
                    (strategicAlliances.length > 0 || technologyIntegrations.length > 0)
                      ? "; "
                      : ""}
                    {strategicAlliances.map((item) => item.name).join(", ")}
                    {strategicAlliances.length > 0 && technologyIntegrations.length > 0 ? "; " : ""}
                    {technologyIntegrations.map((item) => item.name).join(", ")}.
                  </p>
                </>
              ) : null}
            </section>

            {hasFunding ? (
              <section id={fundingSection.id} className="border-t border-subtle-border pt-5">
                <h2 className={WIKI_SECTION_HEADING_CLASS_NAME}>{fundingSection.label}</h2>

                {fundingRounds.length > 0 ? (
                  <div className="mt-4 space-y-2">
                    {fundingRounds.map((round, idx) => (
                      <div
                        key={round.stage ?? idx}
                        className="flex items-start gap-3 rounded-xl border border-subtle-border bg-secondary-bg px-4 py-3"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-bg">
                          <Rocket className="h-4 w-4 text-blue" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-medium text-primary-text">
                              {toText(round.stage)}
                            </p>
                            {hasText(round.amount_raised?.toString()) ? (
                              <Badge variant="green">{round.amount_raised}</Badge>
                            ) : null}
                          </div>
                          {round.lead_investors && round.lead_investors.length > 0 ? (
                            <p className="mt-1 text-sm text-secondary-text">
                              Lead: {round.lead_investors.join(", ")}
                            </p>
                          ) : null}
                          {hasText(round.date) ? (
                            <p className="mt-0.5 text-xs text-tertiary-text">
                              {formatPostedDate(round.date)}
                            </p>
                          ) : null}
                        </div>
                        {round.reference?.tweetId ? (
                          <a
                            href={`https://x.com/i/status/${round.reference.tweetId}`}
                            target="_blank"
                            rel="noreferrer"
                            className="shrink-0 text-tertiary-text hover:text-blue"
                          >
                            <ArrowUpRight className="h-4 w-4" />
                          </a>
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : null}

                {investorGroups.length > 0 ? (
                  <div className="mt-4">
                    <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
                      Investors & partners
                    </p>
                    <div className="mt-2 space-y-2">
                      {investorGroups.map(([type, names]) => (
                        <div key={type} className="flex items-start gap-3">
                          <Badge variant="subtle" className="shrink-0 mt-0.5">{type}</Badge>
                          <p className="text-sm text-secondary-text">
                            {(names as string[]).join(", ")}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </section>
            ) : null}

            {hasTokenEcon ? (
              <section id={tokenEconSection.id} className="border-t border-subtle-border pt-5">
                <h2 className={WIKI_SECTION_HEADING_CLASS_NAME}>{tokenEconSection.label}</h2>
                <div className="mt-4 rounded-xl border border-subtle-border bg-secondary-bg px-4 py-4">
                  {hasText(tokenEcon?.token_ticker) ? (
                    <div className="flex items-center gap-2 mb-3">
                      <p className="text-lg font-heading font-medium text-primary-text">
                        ${tokenEcon!.token_ticker}
                      </p>
                    </div>
                  ) : null}

                  {tokenFunctions.length > 0 ? (
                    <div className="mb-3">
                      <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
                        Token functions
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {tokenFunctions.map((fn) => (
                          <Badge key={fn} variant="blue">{fn}</Badge>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {hasText(tokenEcon?.distribution) ? (
                    <div className="mb-3">
                      <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
                        Distribution
                      </p>
                      <p className="mt-1 text-sm leading-6 text-primary-text">
                        {tokenEcon!.distribution}
                      </p>
                    </div>
                  ) : null}

                  {hasText(tokenEcon?.token_buybacks_burns) ? (
                    <div>
                      <p className="text-xs font-medium uppercase tracking-[0.08em] text-tertiary-text">
                        Buybacks & burns
                      </p>
                      <p className="mt-1 text-sm leading-6 text-primary-text">
                        {tokenEcon!.token_buybacks_burns}
                      </p>
                    </div>
                  ) : null}
                </div>
              </section>
            ) : null}

            <section id={sourcesSection.id} className="border-t border-subtle-border pt-5">
              <h2 className={WIKI_SECTION_HEADING_CLASS_NAME}>{sourcesSection.label}</h2>
              {sources.length > 0 ? (
                <div className="mt-4 space-y-2">
                  {sources.map((source) => (
                    source.href ? (
                      <a
                        key={source.id}
                        href={source.href}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between gap-3 rounded-xl border border-subtle-border bg-secondary-bg px-4 py-3 transition-colors hover:border-blue"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-primary-text">{source.label}</p>
                          <p className="mt-0.5 text-xs text-tertiary-text">{formatPostedDate(source.posted)}</p>
                        </div>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-tertiary-text" />
                      </a>
                    ) : (
                      <div
                        key={source.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-subtle-border bg-secondary-bg px-4 py-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-primary-text">{source.label}</p>
                          <p className="mt-0.5 text-xs text-tertiary-text">{formatPostedDate(source.posted)}</p>
                        </div>
                      </div>
                    )
                  ))}
                </div>
              ) : (
                <p className={WIKI_PARAGRAPH_CLASS_NAME}>No source references are currently attached.</p>
              )}
            </section>
        </div>
      </article>
    </div>
  );
}
