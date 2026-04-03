import {
  Briefcase,
  Building2,
  Landmark,
  Sparkles,
  Users,
} from "@/components/icons";
import type { ComponentType } from "react";

export type DirectorySectionCard = {
  id: string;
  title: string;
  description: string;
  href?: string;
  icon: ComponentType<{ className?: string }>;
  status: "live" | "planned";
};

export type DirectorySectionDefinition = {
  id: string;
  title: string;
  cards: DirectorySectionCard[];
};

export const DIRECTORY_SECTIONS: DirectorySectionDefinition[] = [
  {
    id: "core-views",
    title: "Core views",
    cards: [
      {
        id: "all-people",
        title: "All people",
        description:
          "Browse the full web3 people directory with the live filters and ranking signals.",
        href: "/directory/all",
        icon: Users,
        status: "live",
      },
      {
        id: "employees",
        title: "Employees of Web3 companies",
        description:
          "Group people by the companies they currently work for and review roles inside each team.",
        href: "/directory/companies",
        icon: Building2,
        status: "live",
      },
    ],
  },
  {
    id: "planned-views",
    title: "More views",
    cards: [
      {
        id: "traders",
        title: "Traders",
        description:
          "A trader-focused slice when the backend exposes stronger asset and narrative-level coverage.",
        icon: Sparkles,
        status: "planned",
      },
      {
        id: "service-providers",
        title: "Service providers",
        description:
          "A dedicated view for agencies, auditors, recruiters, market makers, and other partners.",
        icon: Briefcase,
        status: "planned",
      },
      {
        id: "investors",
        title: "Investors and VCs",
        description:
          "A tighter investor directory view when we want to isolate funds and individual operators.",
        icon: Landmark,
        status: "planned",
      },
    ],
  },
];
