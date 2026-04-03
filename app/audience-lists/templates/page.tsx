"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight, Info, Lock } from "@/components/icons";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { NewDynamicListDialog } from "@/features/audiences/components/NewDynamicListDialog";
import type { AudienceFilterConfig } from "@/features/audiences/types";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type TemplateTier = "free" | "requires_input" | "subscriber";

type AudienceTemplate = {
  id: string;
  title: string;
  description: string;
  tier: TemplateTier;
  requiresSetup?: "competitors" | "audience" | null;
  presetFilterConfig?: AudienceFilterConfig;
};

const COMING_SOON_MODE = true;

const AUDIENCE_TEMPLATES: AudienceTemplate[] = [
  {
    id: "active-traders",
    title: "Active traders",
    description: "Collect active crypto traders by quality score and engagement velocity.",
    tier: "free",
    presetFilterConfig: { tags: "traders", quality_score_gte: "60" },
  },
  {
    id: "competitor-overlap",
    title: "Competitor overlap",
    description: "Find users who overlap with competitor audiences and engage on similar narratives.",
    tier: "free",
  },
  {
    id: "high-intent-creators",
    title: "High-intent creators",
    description: "Identify creators with strong consistency, smart followers, and campaign-fit signals.",
    tier: "subscriber",
  },
  {
    id: "workflow-targets",
    title: "Workflow targets",
    description: "Targets synced from strategy workflows for campaign activation.",
    tier: "requires_input",
    requiresSetup: "audience",
  },
  {
    id: "project-intel",
    title: "Project intel",
    description: "Track organization accounts and projects for strategic outreach.",
    tier: "free",
    presetFilterConfig: { tags: "project", entityType: "organization" },
  },
  {
    id: "smart-follower-priority",
    title: "Smart follower priority",
    description: "Prioritize accounts with high quality-score and smart-follower concentration.",
    tier: "subscriber",
  },
];

function tierVariant(tier: TemplateTier): "subtle" | "green" | "yellow" {
  if (tier === "free") return "green";
  if (COMING_SOON_MODE) return "yellow";
  if (tier === "requires_input") return "yellow";
  return "subtle";
}

function tierLabel(tier: TemplateTier): string {
  if (tier === "free") return "Free";
  if (COMING_SOON_MODE) return "Coming soon";
  if (tier === "requires_input") return "Requires input";
  return "Subscriber";
}

function tierTooltip(tier: TemplateTier): string {
  if (tier === "free") return "Available immediately for all users.";
  if (COMING_SOON_MODE) return "This template is coming soon.";
  if (tier === "requires_input") return "Unlocked after required setup steps are completed.";
  return "Available on an active subscriber plan.";
}

export default function AudienceTemplatesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [initialFilterConfig, setInitialFilterConfig] = useState<AudienceFilterConfig | null>(null);

  const action = searchParams?.get("action");
  useEffect(() => {
    if (action === "new-list") {
      setInitialFilterConfig(null);
      setIsDialogOpen(true);
    }
  }, [action]);

  const activeTemplates = useMemo(() => AUDIENCE_TEMPLATES, []);
  const partitionedTemplates = useMemo(() => {
    const available = activeTemplates.filter((template) => template.tier === "free");
    const locked = activeTemplates.filter((template) => template.tier !== "free");
    return { available, locked };
  }, [activeTemplates]);

  const renderTemplateCard = (template: AudienceTemplate) => {
    const isLocked = template.tier !== "free";
    const cardActionText = !isLocked ? "Use template" : "Coming soon";
    const showActionText = isLocked;

    const handleCardClick = () => {
      if (!isLocked) {
        setInitialFilterConfig(template.presetFilterConfig ?? null);
        setIsDialogOpen(true);
      }
    };

    return (
      <article
        key={template.id}
        role="button"
        tabIndex={0}
        onClick={handleCardClick}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            handleCardClick();
          }
        }}
        className="section-surface group relative cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-border hover:shadow-[var(--shadow-md)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red/20"
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="text-lg font-heading font-semibold text-primary-text">{template.title}</h3>
          <div className="flex items-center gap-1.5">
            <Badge variant={tierVariant(template.tier)}>{tierLabel(template.tier)}</Badge>
            <TooltipProvider delayDuration={120}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info className="h-3.5 w-3.5 cursor-help text-tertiary-text" />
                </TooltipTrigger>
                <TooltipContent side="top">{tierTooltip(template.tier)}</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>

        <p className="text-sm text-secondary-text">{template.description}</p>

        <div className="mt-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs text-secondary-text">
            {isLocked && (
              <>
                <Lock className="h-3.5 w-3.5 text-tertiary-text" />
              </>
            )}
            {showActionText && <span>{cardActionText}</span>}
          </div>

          <ArrowUpRight className="h-4 w-4 text-tertiary-text transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary-text" />
        </div>
      </article>
    );
  };

  return (
    <div className="page-stack">
      <PageHeader
        title="Audience Templates"
        description="Create lists from reusable templates. Some are gated by input or plan tier."
        action={
          <Button
            size="sm"
            onClick={() => {
              setInitialFilterConfig(null);
              setIsDialogOpen(true);
            }}
          >
            Create new list
          </Button>
        }
      />

      <section>
        <div className="section-heading">
          <h2 className="section-title">Available templates</h2>
        </div>
        {partitionedTemplates.available.length > 0 ? (
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {partitionedTemplates.available.map(renderTemplateCard)}
          </div>
        ) : (
          <div className="mt-3 rounded-lg border border-dashed border-neutral-border p-4 text-sm text-secondary-text">
            No available templates in this category yet.
          </div>
        )}
      </section>

      <section>
        <div className="section-heading">
          <h2 className="section-title">Locked templates</h2>
        </div>
        {partitionedTemplates.locked.length > 0 ? (
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {partitionedTemplates.locked.map(renderTemplateCard)}
          </div>
        ) : (
          <div className="mt-3 rounded-lg border border-dashed border-neutral-border p-4 text-sm text-secondary-text">
            No locked templates in this category.
          </div>
        )}
      </section>

      <NewDynamicListDialog
        open={isDialogOpen}
        onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open && action === "new-list") {
            router.replace("/audience-lists/templates");
          }
        }}
        initialFilterConfig={initialFilterConfig}
        nameOnlyMode
      />
    </div>
  );
}
