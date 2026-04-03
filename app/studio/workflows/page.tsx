"use client";

import "@xyflow/react/dist/style.css";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Copy, Plus, Trash2 } from "@/components/icons";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { PageHeader } from "@/components/ui/page-header";
import { Switch } from "@/components/ui/switch";
import {
  useWorkflows,
  usePauseWorkflow,
  useResumeWorkflow,
  useArchiveWorkflow,
  WORKFLOW_TEMPLATES,
  getWorkflowTemplate,
  type WorkflowTemplate,
} from "@/features/workflows";
import { ConnectDmButton } from "@/features/xdm/components";
import { WorkflowCanvas } from "@/features/workflows/builder/components";
import { buildBuilderGraphFromForm } from "@/features/workflows/builder/core";
import type { WorkflowBuilderForm } from "@/features/workflows/builder/core/types";

function workflowTypeLabel(value: "mass_dm" | "reply_guy") {
  return value === "mass_dm" ? "Mass DM Prospecting" : "Reply Guy";
}

function statusVariant(value: "active" | "paused" | "archived"): "green" | "yellow" | "subtle" {
  if (value === "active") return "green";
  if (value === "paused") return "yellow";
  return "subtle";
}

function buildTemplateGraph(template: WorkflowTemplate) {
  const form: WorkflowBuilderForm = {
    name: template.name,
    workflow_type: template.workflow_type,
    audience_source_kind: template.audience_source_kind,
    audience_id: "",
    manual_handles_text: template.manual_handles.join("\n"),
    message_template: template.message_template,
    execution_mode: template.execution_mode,
    global_daily_cap: template.global_daily_cap,
    workflow_daily_cap: template.workflow_daily_cap,
    confidence_threshold: template.confidence_threshold,
    auto_reply_enabled: template.auto_reply_enabled,
    telegram_alerts_enabled: template.workflow_type === "reply_guy",
  };
  return buildBuilderGraphFromForm(form, 0, { sent: 0, alerted: 0, suggested: 0 });
}

export default function WorkflowStudioLibraryPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const { data: workflows = [], isLoading } = useWorkflows();
  const [previewTemplateId, setPreviewTemplateId] = useState<string | null>(null);
  const [archiveTargetId, setArchiveTargetId] = useState<string | null>(null);
  const [archivedSectionExpanded, setArchivedSectionExpanded] = useState(false);
  const pauseMutation = usePauseWorkflow();
  const resumeMutation = useResumeWorkflow();
  const archiveMutation = useArchiveWorkflow();

  const activeView = searchParams?.get("view") === "drafts" ? "drafts" : "hosted";

  const activeCount = useMemo(
    () => workflows.filter((workflow) => workflow.status === "active").length,
    [workflows],
  );

  const activeWorkflows = useMemo(
    () => workflows.filter((w) => w.status === "active" || w.status === "paused"),
    [workflows],
  );
  const archivedWorkflows = useMemo(
    () => workflows.filter((w) => w.status === "archived"),
    [workflows],
  );
  const draftWorkflows = useMemo(
    () => workflows.filter((w) => w.status === "paused"),
    [workflows],
  );
  const visibleWorkflows = activeView === "drafts" ? draftWorkflows : activeWorkflows;

  const previewTemplate = getWorkflowTemplate(previewTemplateId);
  const previewGraph = useMemo(
    () => (previewTemplate ? buildTemplateGraph(previewTemplate) : null),
    [previewTemplate],
  );
  const handleToggleActive = (workflowId: string, isActive: boolean) => {
    const mutation = isActive ? pauseMutation : resumeMutation;
    mutation.mutate(workflowId, {
      onSuccess: () => {
        toast({
          title: isActive ? "Workflow paused" : "Workflow activated",
          description: isActive
            ? "The workflow has been paused and will not run until activated."
            : "The workflow is now active and will run according to its schedule.",
        });
      },
      onError: (error) => {
        toast({
          title: "Status update failed",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  };

  const handleArchiveClick = (workflowId: string) => {
    setArchiveTargetId(workflowId);
  };

  const handleArchiveConfirm = () => {
    if (!archiveTargetId) return;
    archiveMutation.mutate(archiveTargetId, {
      onSuccess: () => setArchiveTargetId(null),
    });
  };

  const previewForm = useMemo<WorkflowBuilderForm | null>(
    () =>
      previewTemplate
        ? {
            name: previewTemplate.name,
            workflow_type: previewTemplate.workflow_type,
            audience_source_kind: previewTemplate.audience_source_kind,
            audience_id: "",
            manual_handles_text: "",
            message_template: previewTemplate.message_template,
            execution_mode: previewTemplate.execution_mode,
            global_daily_cap: previewTemplate.global_daily_cap,
            workflow_daily_cap: previewTemplate.workflow_daily_cap,
            confidence_threshold: previewTemplate.confidence_threshold,
            auto_reply_enabled: previewTemplate.auto_reply_enabled,
            telegram_alerts_enabled: previewTemplate.workflow_type === "reply_guy",
          }
        : null,
    [previewTemplate],
  );

  return (
    <div className="min-h-screen-minus-header">
      <PageHeader
        title="Workflow Studio"
        description="Launch from templates, then open each workflow in a dedicated builder."
        size="lg"
      />

      <div className="flex flex-wrap items-center justify-between gap-3 py-3 border-y border-neutral-border">
        <div className="flex flex-wrap items-center gap-3">
          <Button asChild size="sm" variant={activeView === "hosted" ? "default" : "secondary"}>
            <Link href="/studio/workflows?view=hosted">Hosted by you</Link>
          </Button>
          <Button asChild size="sm" variant={activeView === "drafts" ? "default" : "secondary"}>
            <Link href="/studio/workflows?view=drafts">Drafts</Link>
          </Button>
          <Badge variant="subtle">{activeWorkflows.length} workflows</Badge>
          <Badge variant="subtle">{activeCount} active</Badge>
          <Badge variant="subtle">
            {activeWorkflows.filter((workflow) => workflow.workflow_type === "reply_guy").length} reply workflows
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <ConnectDmButton />
          <Button asChild variant="default" >
            <Link href="/studio/workflows/new">
              <Plus className="h-4 w-4 mr-1" />
              New Workflow
            </Link>
          </Button>
        </div>
      </div>

      {/* Two-column: workflows center, templates right sidebar */}
      <div className="mt-4 grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_300px] items-start">
        {/* Center: Your Workflows */}
        <section className="xl:pr-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-heading font-semibold text-primary-text">Your Workflows</h2>
            <p className="text-sm text-secondary-text">
              Open any workflow to configure, run, and inspect outcomes.
            </p>
          </div>

          <div className="rounded-xl border border-subtle-border bg-secondary-bg">
            {isLoading && (
              <p className="p-4 text-sm text-secondary-text">Loading workflows...</p>
            )}
            {!isLoading && visibleWorkflows.length === 0 && archivedWorkflows.length === 0 && (
              <div className="p-10 text-center space-y-2">
                <p className="text-base font-medium text-primary-text">
                  {activeView === "drafts" ? "No drafts yet" : "No workflows yet"}
                </p>
                <p className="text-sm text-secondary-text">
                  {activeView === "drafts"
                    ? "Your in-progress strategies will appear here."
                    : "Pick a template from the panel on the right to get started quickly, or create one from scratch."}
                </p>
                <Button asChild className="mt-2">
                  <Link href="/studio/workflows/new">
                    <Plus className="h-4 w-4 mr-1" />
                    Create from scratch
                  </Link>
                </Button>
              </div>
            )}
            {!isLoading && activeView !== "drafts" && activeWorkflows.length === 0 && archivedWorkflows.length > 0 && (
              <div className="p-10 text-center space-y-2">
                <p className="text-base font-medium text-primary-text">No active workflows</p>
                <p className="text-sm text-secondary-text">
                  Your archived workflows are in the section below. Activate any to restore it.
                </p>
              </div>
            )}
            {!isLoading && visibleWorkflows.length > 0 && (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 p-3">
                {visibleWorkflows.map((workflow) => (
                  <div
                    key={workflow.id}
                    className="rounded-lg border border-subtle-border bg-primary-bg p-4 transition-colors hover:border-primary-text/30"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className="flex-1 min-w-0 cursor-pointer"
                        onClick={() => router.push(`/studio/workflows/${workflow.id}`)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) =>
                          e.key === "Enter" && router.push(`/studio/workflows/${workflow.id}`)
                        }
                      >
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-primary-text truncate">
                            {workflow.name}
                          </h3>
                          <Badge variant={statusVariant(workflow.status)}>{workflow.status}</Badge>
                        </div>
                        <p className="text-sm text-secondary-text mt-1">
                          {workflowTypeLabel(workflow.workflow_type)} • {workflow.execution_mode}
                        </p>
                        <p className="text-xs text-secondary-text mt-2">
                          {workflow.audience_id
                            ? `Audience: ${workflow.audience_id}`
                            : "Audience not set"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-secondary-text">Active</span>
                          <Switch
                            checked={workflow.status === "active"}
                            onCheckedChange={() =>
                              handleToggleActive(workflow.id, workflow.status === "active")
                            }
                            disabled={
                              (pauseMutation.isPending && pauseMutation.variables === workflow.id) ||
                              (resumeMutation.isPending && resumeMutation.variables === workflow.id)
                            }
                          />
                        </div>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-secondary-text hover:text-red-500 hover:bg-red-500/10"
                          onClick={() => handleArchiveClick(workflow.id)}
                          disabled={archiveMutation.isPending}
                          title="Archive workflow"
                          aria-label="Archive workflow"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Collapsible Archived section */}
            {!isLoading && activeView !== "drafts" && archivedWorkflows.length > 0 && (
              <div className="border-t border-subtle-border">
                <button
                  type="button"
                  onClick={() => setArchivedSectionExpanded((prev) => !prev)}
                  className="w-full flex items-center gap-2 px-3 py-3 text-sm text-secondary-text hover:text-primary-text hover:bg-primary-bg/50 transition-colors"
                >
                  {archivedSectionExpanded ? (
                    <ChevronDown className="h-4 w-4 shrink-0" />
                  ) : (
                    <ChevronRight className="h-4 w-4 shrink-0" />
                  )}
                  <span>
                    {archivedWorkflows.length} archived workflow
                    {archivedWorkflows.length !== 1 ? "s" : ""}
                  </span>
                  <Badge variant="subtle" className="ml-1">
                    {archivedWorkflows.length}
                  </Badge>
                </button>
                {archivedSectionExpanded && (
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 p-3 pt-0">
                    {archivedWorkflows.map((workflow) => (
                      <div
                        key={workflow.id}
                        className="rounded-lg border border-subtle-border bg-primary-bg/60 p-4 transition-colors hover:border-primary-text/20 opacity-90"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div
                            className="flex-1 min-w-0 cursor-pointer"
                            onClick={() => router.push(`/studio/workflows/${workflow.id}`)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) =>
                              e.key === "Enter" && router.push(`/studio/workflows/${workflow.id}`)
                            }
                          >
                            <div className="flex items-center gap-2">
                              <h3 className="font-semibold text-primary-text truncate">
                                {workflow.name}
                              </h3>
                              <Badge variant={statusVariant(workflow.status)}>{workflow.status}</Badge>
                            </div>
                            <p className="text-sm text-secondary-text mt-1">
                              {workflowTypeLabel(workflow.workflow_type)} • {workflow.execution_mode}
                            </p>
                            <p className="text-xs text-secondary-text mt-2">
                              {workflow.audience_id
                                ? `Audience: ${workflow.audience_id}`
                                : "Audience not set"}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs text-secondary-text">Active</span>
                              <Switch
                                checked={workflow.status === "active"}
                                onCheckedChange={() =>
                                  handleToggleActive(workflow.id, workflow.status === "active")
                                }
                                disabled={
                                  (pauseMutation.isPending && pauseMutation.variables === workflow.id) ||
                                  (resumeMutation.isPending && resumeMutation.variables === workflow.id)
                                }
                              />
                            </div>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              className="text-secondary-text hover:text-red-500 hover:bg-red-500/10"
                              onClick={() => handleArchiveClick(workflow.id)}
                              disabled={archiveMutation.isPending}
                              title="Archive workflow"
                              aria-label="Archive workflow"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Right sidebar: Workflow Templates — sticky + independently scrollable */}
        <aside className="xl:sticky xl:top-4 xl:border-l xl:border-subtle-border xl:pl-6 xl:max-h-[calc(100vh-160px)] xl:overflow-y-auto">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-heading font-semibold text-primary-text">Workflow Templates</h2>
            <p className="text-xs text-secondary-text">Copy to draft</p>
          </div>

          <div className="space-y-3">
            {WORKFLOW_TEMPLATES.map((template) => (
              <div
                key={template.id}
                className={`rounded-lg border bg-secondary-bg p-4 border-l-[3px] ${
                  template.workflow_type === "mass_dm"
                    ? "border-subtle-border border-l-amber-400/70"
                    : "border-subtle-border border-l-sky-400/70"
                }`}
              >
                {/* Header: name + type tag */}
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-primary-text leading-snug">
                    {template.name}
                  </p>
                  <Badge
                    variant="subtle"
                    className={`shrink-0 text-2xs px-1.5 py-0.5 mt-0.5 ${
                      template.workflow_type === "mass_dm"
                        ? "bg-amber-50/60 text-amber-700 border-amber-200/60 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800/40"
                        : "bg-sky-50/60 text-sky-700 border-sky-200/60 dark:bg-sky-950/30 dark:text-sky-400 dark:border-sky-800/40"
                    }`}
                  >
                    {template.workflow_type === "mass_dm" ? "Mass DM" : "Reply Guy"}
                  </Badge>
                </div>

                {/* Description */}
                <p className="text-xs text-secondary-text mt-1.5 line-clamp-2 leading-relaxed">
                  {template.description}
                </p>

                {/* Stats — inline text, scannable */}
                <p className="text-xs text-secondary-text mt-2.5">
                  {template.execution_mode}
                  <span className="mx-1.5 opacity-40">·</span>
                  {Math.round(template.confidence_threshold * 100)}% threshold
                  <span className="mx-1.5 opacity-40">·</span>
                  {template.workflow_daily_cap} / day
                </p>

                {/* Actions */}
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewTemplateId(template.id)}
                    className="flex-1 h-8 rounded-md border border-subtle-border bg-primary-bg text-xs font-medium text-secondary-text hover:text-primary-text hover:border-primary-text/20 transition-colors"
                  >
                    Preview
                  </button>
                  <Link
                    href={`/studio/workflows/new?template=${template.id}`}
                    className="flex-1 h-8 rounded-md bg-primary text-primary-foreground flex items-center justify-center gap-1.5 text-xs font-medium hover:bg-primary/90 transition-colors"
                  >
                    <Copy className="h-3 w-3" />
                    Copy
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>

      {/* Archive confirmation */}
      <AlertDialog open={!!archiveTargetId} onOpenChange={(open) => !open && setArchiveTargetId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive workflow?</AlertDialogTitle>
            <AlertDialogDescription>
              This will soft-delete the workflow. You can restore it later by activating it again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel asChild>
              <Button variant="secondary">Cancel</Button>
            </AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button
                variant="destructive"
                onClick={handleArchiveConfirm}
              >
                Archive
              </Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Template Preview Dialog — React Flow canvas */}
      <Dialog
        open={!!previewTemplate}
        onOpenChange={(open) => !open && setPreviewTemplateId(null)}
      >
        <DialogContent className="max-w-2xl bg-primary-bg border-subtle-border p-0 overflow-hidden">
          <DialogHeader className="px-5 pt-5 pb-4 border-b border-subtle-border">
            <DialogTitle>{previewTemplate?.name ?? "Template Preview"}</DialogTitle>
            {previewTemplate && (
              <p className="text-sm text-secondary-text mt-1">{previewTemplate.description}</p>
            )}
          </DialogHeader>

          {previewTemplate && previewGraph && previewForm && (
            <>
              <div className="h-[480px]">
                <WorkflowCanvas
                  graph={previewGraph}
                  form={previewForm}
                  audiences={[]}
                  onNodeSelect={() => {}}
                  onNodeEdit={() => {}}
                />
              </div>
              <div className="px-5 py-4 border-t border-subtle-border flex justify-end">
                <Button asChild>
                  <Link href={`/studio/workflows/new?template=${previewTemplate.id}`}>
                    <Copy className="h-4 w-4 mr-1" />
                    Copy Template
                  </Link>
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
