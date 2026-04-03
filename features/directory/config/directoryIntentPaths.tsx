import type { ComponentType } from "react";
import {
  Building2,
  Globe,
  Landmark,
  MessageSquare,
  Sparkles,
  Target,
  Users,
} from "@/components/icons";
import { buildDirectoryAssistantHref } from "@/features/directory/assistant/shared";

export type DirectoryIntentCategory = {
  id: string;
  label: string;
};

export type DirectoryIntentTemplate = {
  id: string;
  categoryId: string;
  eyebrow: string;
  title: string;
  description: string;
  query?: string;
  href?: string;
  icon: ComponentType<{ className?: string }>;
};

export type DirectoryIntentQuickLink = {
  id: string;
  label: string;
  href: string;
};

export const DIRECTORY_INTENT_CATEGORIES: readonly DirectoryIntentCategory[] = [
  {
    id: "recommended",
    label: "Recommended",
  },
  {
    id: "customers",
    label: "Customers",
  },
  {
    id: "creators",
    label: "Creators",
  },
  {
    id: "investors",
    label: "Investors",
  },
  {
    id: "teams",
    label: "Teams",
  },
] as const;

export const DIRECTORY_INTENT_TEMPLATES: readonly DirectoryIntentTemplate[] = [
  {
    id: "recommended-customers",
    categoryId: "recommended",
    eyebrow: "Companies",
    title: "Find likely customers",
    description:
      "Start from companies that already look close to your market.",
    href: buildDirectoryAssistantHref({
      entityType: "organization",
    }),
    icon: Target,
  },
  {
    id: "recommended-creators-rwa",
    categoryId: "recommended",
    eyebrow: "Creators",
    title: "Creators in RWA",
    description:
      "Surface RWA creators with enough reach to matter.",
    query: "Find creators in RWA with more than 10k followers.",
    icon: Sparkles,
  },
  {
    id: "recommended-company-teams",
    categoryId: "recommended",
    eyebrow: "Teams",
    title: "Map company teams",
    description:
      "See who works where when the question is about teams.",
    href: "/directory/companies",
    icon: Building2,
  },
  {
    id: "customers-defi-analytics",
    categoryId: "customers",
    eyebrow: "Customers",
    title: "DeFi analytics customers",
    description:
      "Find projects that look like a fit for a DeFi analytics product.",
    query: "Show likely customers for a DeFi analytics product.",
    icon: Target,
  },
  {
    id: "customers-growth-teams",
    categoryId: "customers",
    eyebrow: "Customers",
    title: "Growth teams in infra",
    description:
      "Look for infra companies with growth or BD teams already in place.",
    query: "Find infrastructure companies with growth or business development leads.",
    icon: Globe,
  },
  {
    id: "customers-event-followups",
    categoryId: "customers",
    eyebrow: "Customers",
    title: "Token2049 follow-ups",
    description:
      "Use event participation as a warmer starting point.",
    query: "Find projects going to Token2049 with strong quality scores.",
    icon: MessageSquare,
  },
  {
    id: "creators-rwa",
    categoryId: "creators",
    eyebrow: "Creators",
    title: "RWA creators with reach",
    description:
      "Start from creators already talking about RWAs.",
    query: "Find creators in RWA with more than 10k followers.",
    icon: Sparkles,
  },
  {
    id: "creators-high-signal",
    categoryId: "creators",
    eyebrow: "Creators",
    title: "High-signal people",
    description:
      "Open the people view with stronger smart-follower signals.",
    href: buildDirectoryAssistantHref({
      entityType: "person",
      smart_followers_count_gte: "25",
    }),
    icon: Users,
  },
  {
    id: "creators-event",
    categoryId: "creators",
    eyebrow: "Creators",
    title: "Event follow-up creators",
    description:
      "Find people to message after a major conference.",
    query: "Find creators and operators going to Token2049.",
    icon: MessageSquare,
  },
  {
    id: "investors-us-vcs",
    categoryId: "investors",
    eyebrow: "Investors",
    title: "US VCs",
    description:
      "Find VC-tagged people based in the US.",
    query: "Show me VCs based in the US.",
    icon: Landmark,
  },
  {
    id: "investors-rwa",
    categoryId: "investors",
    eyebrow: "Investors",
    title: "RWA investors",
    description:
      "Find investors already close to RWA.",
    query: "Find investors and VCs active in RWA.",
    icon: Landmark,
  },
  {
    id: "investors-operators",
    categoryId: "investors",
    eyebrow: "Investors",
    title: "Operator investors",
    description:
      "Look for investors with operator and DeFi proximity.",
    query: "Find investor operators in DeFi based in the US.",
    icon: Users,
  },
  {
    id: "teams-company-view",
    categoryId: "teams",
    eyebrow: "Teams",
    title: "Browse company teams",
    description:
      "Open the company view when your question is about roles and employers.",
    href: "/directory/companies",
    icon: Building2,
  },
  {
    id: "teams-all-people",
    categoryId: "teams",
    eyebrow: "People",
    title: "Open all people",
    description:
      "Go straight to the raw people directory.",
    href: "/directory/all",
    icon: Users,
  },
  {
    id: "teams-employees",
    categoryId: "teams",
    eyebrow: "Teams",
    title: "Employees at target companies",
    description:
      "Narrow to employees inside the companies you care about.",
    query: "Find employees of web3 companies in DeFi.",
    icon: Building2,
  },
] as const;

export const DIRECTORY_INTENT_QUICK_LINKS: readonly DirectoryIntentQuickLink[] = [
  {
    id: "all-people",
    label: "All people",
    href: "/directory/all",
  },
  {
    id: "company-teams",
    label: "Company teams",
    href: "/directory/companies",
  },
  {
    id: "saved-lists",
    label: "Saved audiences",
    href: "/saved-by-you",
  },
] as const;
