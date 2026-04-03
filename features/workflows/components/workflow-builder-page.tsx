"use client";

import "@xyflow/react/dist/style.css";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CircleCheck,
  CircleDot,
  Loader2,
  Rocket,
  Settings2,
  Trash2,
  Zap,
} from "@/components/icons";
import { useIsMobile } from "@/components/ui/use-mobile";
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { ConnectDmButton } from "@/features/xdm/components";
import { useAudiencesList } from "@/features/audiences/api";
import {
  getWorkflowTemplate,
  useArchiveWorkflow,
  useCreateWorkflow,
  usePatchWorkflowConfig,
  usePatchWorkflowMeta,
  usePauseWorkflow,
  useResumeWorkflow,
  useRunWorkflow,
  useWorkflow,
  useWorkflowCandidates,
  useWorkflowRuns,
  type Workflow,
} from "@/features/workflows";
import { workflowNodeRegistry } from "@/features/workflows/builder/core/registry";
import { InspectorPanel, RunsTray, WorkflowCanvas } from "@/features/workflows/builder/components";
import { useWorkflowBuilderState } from "@/features/workflows/builder/state";

type BuilderMode = "draft" | "existing";

type AudienceSummary = {
  short_id: string;
  audience_name: string;
  type: "static" | "dynamic";
  items_count: number;
};

function formatTimestamp(value?: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

function getStatusBadgeVariant(
  value: "active" | "paused" | "archived",
): "green" | "yellow" | "subtle" {
  if (value === "active") return "green";
  if (value === "paused") return "yellow";
  return "subtle";
}

function getSaveStateChip(
  state: "idle" | "saving" | "saved" | "unsaved" | "error",
  policyDirty: boolean,
) {
  if (state === "saving") {
    return {
      icon: <Loader2 className="h-3.5 w-3.5 animate-spin" />,
      label: "Saving...",
      variant: "subtle" as const,
    };
  }
  if (state === "error") {
    return {
      icon: <CircleDot className="h-3.5 w-3.5" />,
      label: "Save failed",
      variant: "yellow" as const,
    };
  }
  if (policyDirty || state === "unsaved") {
    return {
      icon: <CircleDot className="h-3.5 w-3.5" />,
      label: "Unsaved changes",
      variant: "yellow" as const,
    };
  }
  if (state === "saved") {
    return {
      icon: <CircleCheck className="h-3.5 w-3.5" />,
      label: "Saved",
      variant: "green" as const,
    };
  }
  return {
    icon: <CircleDot className="h-3.5 w-3.5" />,
    label: "Draft",
    variant: "subtle" as const,
  };
}

function parseRunCandidates(value: string): unknown[] {
  const parsed = JSON.parse(value || "[]");
  return Array.isArray(parsed) ? parsed : [];
}

function parseHandles(value: string): string[] {
  const seen = new Set<string>();
  return value
    .split(/[\n,]/)
    .map((item) => item.trim().replace(/^@+/, "").toLowerCase())
    .filter((item) => {
      if (!item || seen.has(item)) return false;
      seen.add(item);
      return true;
    });
}

export function WorkflowBuilderPage({
  mode,
  workflowId,
  templateId,
}: {
  mode: BuilderMode;
  workflowId?: string;
  templateId?: string | null;
}) {
  const workflowBuilderAttioShellEnabled =
    process.env.NEXT_PUBLIC_WORKFLOW_BUILDER_ATTIO_SHELL_ENABLED !== "false";
  const router = useRouter();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const [showArchiveDialog, setShowArchiveDialog] = useState(false);

  const template = getWorkflowTemplate(templateId);

  const workflowQuery = useWorkflow(mode === "existing" ? workflowId : undefined);
  const runsQuery = useWorkflowRuns(mode === "existing" ? workflowId : undefined);
  const candidatesQuery = useWorkflowCandidates(mode === "existing" ? workflowId : undefined);
  const audiencesQuery = useAudiencesList({});

  const patchMetaMutation = usePatchWorkflowMeta();
  const patchConfigMutation = usePatchWorkflowConfig();
  const createMutation = useCreateWorkflow();
  const runMutation = useRunWorkflow();
  const pauseMutation = usePauseWorkflow();
  const resumeMutation = useResumeWorkflow();
  const archiveMutation = useArchiveWorkflow();

  const workflow = workflowQuery.data;
  const runs = useMemo(() => runsQuery.data || [], [runsQuery.data]);
  const candidates = useMemo(() => candidatesQuery.data || [], [candidatesQuery.data]);
  const audiences = useMemo(
    () => (audiencesQuery.data?.audiences || []) as AudienceSummary[],
    [audiencesQuery.data?.audiences],
  );

  const patchWorkflowMeta = useMemo(
    () =>
      mode === "existing" && workflowId
        ? async (payload: { name: string }) => {
            await patchMetaMutation.mutateAsync({ workflowId, body: payload });
          }
        : undefined,
    [mode, workflowId],
  );
  const patchWorkflowConfig = useMemo(
    () =>
      mode === "existing" && workflowId
        ? async (payload: Record<string, unknown>) => {
            await patchConfigMutation.mutateAsync({ workflowId, body: payload });
          }
        : undefined,
    [mode, workflowId],
  );

  const builderState = useWorkflowBuilderState({
    mode,
    workflow,
    template,
    runs,
    candidates,
    patchWorkflowMeta,
    patchWorkflowConfig,
  });

  const selectedRun = builderState.selectedRun;
  const candidateCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const candidate of candidates) {
      counts[candidate.status] = (counts[candidate.status] || 0) + 1;
    }
    return counts;
  }, [candidates]);

  const inspectorView = useMemo(() => {
    if (!builderState.inspectorNode) return null;
    return workflowNodeRegistry[builderState.inspectorNode.kind].renderInspector({
      node: builderState.inspectorNode,
      form: builderState.form,
      audiences,
    });
  }, [builderState.inspectorNode, builderState.form, audiences]);

  const saveChip = getSaveStateChip(builderState.saveState, builderState.policyDirty);

  const onCreateWorkflow = () => {
    const form = builderState.form;
    if (!form.name.trim()) {
      toast({
        title: "Name required",
        description: "Please add a workflow name.",
        variant: "destructive",
      });
      return;
    }

    createMutation.mutate(
      {
        name: form.name.trim(),
        workflow_type: form.workflow_type,
        execution_mode: form.execution_mode,
        global_daily_cap: form.global_daily_cap,
        workflow_daily_cap: form.workflow_daily_cap,
        auto_reply_enabled: form.auto_reply_enabled,
        confidence_threshold: form.confidence_threshold,
        audience_id: form.audience_source_kind === "saved_list" ? form.audience_id || null : null,
        config: {
          audience_source_kind: form.audience_source_kind,
          manual_handles: builderState.parsedManualHandles,
          message_template: form.message_template,
          telegram_alerts_enabled: form.telegram_alerts_enabled,
          builder: builderState.graph,
        },
      } as Partial<Workflow>,
      {
        onSuccess: (createdWorkflow) => {
          toast({
            title: "Workflow created",
            description: `${createdWorkflow.name} is ready.`,
          });
          router.push(`/studio/workflows/${createdWorkflow.id}`);
        },
        onError: (error) => {
          toast({
            title: "Create failed",
            description: error.message,
            variant: "destructive",
          });
        },
      },
    );
  };

  const onToggleActive = () => {
    if (!workflowId || !workflow) return;
    const isActive = workflow.status === "active";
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

  const onArchiveConfirm = () => {
    if (!workflowId) return;
    archiveMutation.mutate(workflowId, {
      onSuccess: () => {
        toast({ title: "Workflow archived", description: "Redirecting to workflow list." });
        router.push("/studio/workflows");
      },
      onError: (error) => {
        toast({
          title: "Archive failed",
          description: error.message,
          variant: "destructive",
        });
      },
    });
    setShowArchiveDialog(false);
  };

  const onRunWorkflow = () => {
    if (!workflowId) return;
    const form = builderState.form;

    let body: Record<string, unknown> = { triggered_by: "manual" };
    if (form.workflow_type === "mass_dm") {
      const handles = parseHandles(builderState.runPayloadHandles);
      if (!form.message_template.trim()) {
        toast({
          title: "Template required",
          description: "Add a message template before running.",
          variant: "destructive",
        });
        return;
      }

      if (!handles.length) {
        if (form.audience_source_kind === "saved_list" && !form.audience_id) {
          toast({
            title: "Audience required",
            description: "Select a Saved-by-You list or provide run override handles.",
            variant: "destructive",
          });
          return;
        }
        if (form.audience_source_kind === "manual_handles" && !builderState.parsedManualHandles.length) {
          toast({
            title: "Manual handles required",
            description: "Add manual handles or provide run override handles.",
            variant: "destructive",
          });
          return;
        }
      }

      body = {
        ...body,
        message: form.message_template,
        handles,
      };
    } else {
      try {
        body = {
          ...body,
          candidates: parseRunCandidates(builderState.runCandidatesJson),
        };
      } catch {
        toast({
          title: "Invalid JSON",
          description: "Candidates input must be valid JSON array.",
          variant: "destructive",
        });
        return;
      }
    }

    runMutation.mutate(
      { workflowId, body },
      {
        onSuccess: () => {
          toast({
            title: "Workflow run started",
            description: "Run request accepted.",
          });
        },
        onError: (error) => {
          toast({
            title: "Run failed",
            description: error.message,
            variant: "destructive",
          });
        },
      },
    );
  };

  if (mode === "existing" && workflowQuery.isLoading) {
    return (
      <div className="max-w-[1500px] m-2 sm:mt-0 xl:mx-auto p-2 sm:p-4 rounded-xl">
        <section className="rounded-xl border border-subtle-border bg-secondary-bg overflow-hidden">
          <div className="p-6 text-sm text-secondary-text">Loading workflow...</div>
        </section>
      </div>
    );
  }

  if (!workflowBuilderAttioShellEnabled) {
    return (
      <div className="max-w-[1500px] m-2 sm:mt-0 xl:mx-auto p-2 sm:p-4 rounded-xl">
        <section className="rounded-xl border border-subtle-border bg-secondary-bg overflow-hidden">
          <div className="p-6">
            <p className="text-sm text-secondary-text">
              Workflow builder is currently disabled by feature flag.
            </p>
            <Button asChild variant="outline" className="mt-3">
              <Link href="/studio/workflows">Back to Workflow Library</Link>
            </Button>
          </div>
        </section>
      </div>
    );
  }

  if (mode === "existing" && !workflow) {
    return (
      <div className="max-w-[1500px] m-2 sm:mt-0 xl:mx-auto p-2 sm:p-4 rounded-xl">
        <section className="rounded-xl border border-subtle-border bg-secondary-bg overflow-hidden">
          <div className="p-6">
            <p className="text-sm text-secondary-text">Workflow not found.</p>
            <Button asChild variant="outline" className="mt-3">
              <Link href="/studio/workflows">Back to Workflow Library</Link>
            </Button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="max-w-[1500px] m-2 sm:mt-0 xl:mx-auto p-2 sm:p-4 rounded-xl">
      <section className="rounded-xl border border-subtle-border bg-secondary-bg overflow-hidden">
        <div className="px-4 py-3 border-b border-subtle-border flex flex-wrap items-center justify-between gap-4">
          {/* Identity & status */}
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
            <Input
              value={builderState.form.name}
              onChange={(event) => builderState.setForm({ name: event.target.value })}
              disabled={mode === "existing" && patchMetaMutation.isPending}
              className="h-10 min-w-[140px] max-w-[360px] flex-shrink-0 bg-transparent border-none shadow-none px-0 text-lg font-semibold focus-visible:ring-0"
              placeholder="Workflow name"
            />
            <div className="flex items-center gap-2">
              {mode === "existing" &&
                (builderState.saveState === "unsaved" || builderState.policyDirty) && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void builderState.saveAll()}
                  disabled={
                    builderState.policySaving ||
                    patchConfigMutation.isPending ||
                    patchMetaMutation.isPending
                  }
                  className="gap-1 shrink-0"
                >
                  {builderState.policySaving || patchConfigMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CircleCheck className="h-3.5 w-3.5" />
                  )}
                  Save
                </Button>
              )}
              <Badge variant="subtle" className="gap-1 shrink-0">
                {saveChip.icon}
                {saveChip.label}
              </Badge>
              {mode === "existing" && workflow && (
                <Badge
                  variant={getStatusBadgeVariant(workflow.status)}
                  className="shrink-0"
                >
                  {workflow.status}
                </Badge>
              )}
              {mode === "existing" && (
                <Badge variant="subtle" className="shrink-0">
                  {runs.length} runs
                </Badge>
              )}
            </div>
          </div>

          {/* Actions: Runs, connection, control — dividers hidden when sidebar compresses width */}
          <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-4 min-w-0">
            {mode === "existing" && (
              <div className="flex items-center gap-2 border-r border-subtle-border pr-2 sm:pr-4 max-md:border-r-0 max-md:pr-0">
                <Button
                  variant="dropdown"
                  onClick={builderState.toggleRunsTray}
                  className="h-8 gap-1 px-3 text-sm"
                >
                  <Zap className="h-4 w-4" />
                  Runs
                </Button>
              </div>
            )}

            <div className="flex items-center gap-2 border-r border-subtle-border pr-2 sm:pr-4 max-md:border-r-0 max-md:pr-0">
              <ConnectDmButton showConnectAnother={false} />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {mode === "existing" && builderState.saveState === "error" && (
                <Button
                  variant="secondary"
                  onClick={builderState.retrySaves}
                  disabled={builderState.policySaving || patchConfigMutation.isPending}
                >
                  Retry Save
                </Button>
              )}
              {mode === "existing" && workflow && (
                <>
                  <div className="flex items-center gap-1.5 border-r border-subtle-border pr-2 sm:pr-4 max-md:border-r-0 max-md:pr-0">
                    <span className="text-xs text-secondary-text hidden sm:inline">Active</span>
                    <Switch
                      checked={workflow.status === "active"}
                      onCheckedChange={onToggleActive}
                      disabled={pauseMutation.isPending || resumeMutation.isPending}
                    />
                  </div>
                  <Button
                    variant="tertiary"
                    size="icon-sm"
                    className="text-secondary-text hover:text-red-500 hover:bg-red-500/10 shrink-0"
                    onClick={() => setShowArchiveDialog(true)}
                    disabled={archiveMutation.isPending}
                    title="Archive workflow"
                    aria-label="Archive workflow"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </>
              )}
              {mode === "existing" ? (
                <Button
                  variant="primary"
                  size="sm"
                  className="shrink-0 px-2 overflow-hidden transition-all duration-200 hover:px-3 gap-1.5 group"
                  onClick={onRunWorkflow}
                  disabled={runMutation.isPending}
                  title="Run Now"
                  aria-label="Run Now"
                >
                  {runMutation.isPending ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                  ) : (
                    <Rocket className="h-4 w-4 shrink-0" />
                  )}
                  <span className="max-w-0 overflow-hidden whitespace-nowrap transition-all duration-200 group-hover:max-w-24">Run Now</span>
                </Button>
              ) : (
                <Button variant="primary" onClick={onCreateWorkflow} disabled={createMutation.isPending}>
                  {createMutation.isPending ? (
                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                  ) : (
                    <CircleCheck className="h-4 w-4 mr-1" />
                  )}
                  {createMutation.isPending ? "Creating..." : "Create Workflow"}
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="px-4 border-b border-subtle-border">
          <div className="flex items-center gap-1 py-2">
            {["editor", "runs"].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => builderState.setActiveTab(tab as "editor" | "runs")}
                className={`rounded-md px-3 py-2 text-sm font-medium ${
                  builderState.activeTab === tab
                    ? "bg-primary-bg text-primary-text border border-subtle-border"
                    : "text-secondary-text hover:bg-primary-bg/60"
                }`}
              >
                {tab === "editor" ? "Editor" : "Runs"}
              </button>
            ))}
          </div>
        </div>

        {builderState.activeTab === "editor" && (
          <div className="relative h-[calc(100vh-250px)] bg-primary-bg">
            <WorkflowCanvas
              graph={builderState.graph}
              form={builderState.form}
              audiences={audiences}
              onNodeSelect={builderState.handleNodeSelect}
              onNodeEdit={builderState.handleNodeEdit}
              onNodePositionsChange={builderState.handleNodePositionsChange}
            />

            {!isMobile && inspectorView && builderState.inspectorNode && (
              <InspectorPanel
                open={builderState.inspectorOpen}
                node={builderState.inspectorNode}
                view={inspectorView}
                form={builderState.form}
                audiences={audiences}
                onFormPatch={builderState.setForm}
                onClose={builderState.closeInspector}
                onRunWorkflow={onRunWorkflow}
                runPayloadHandles={builderState.runPayloadHandles}
                setRunPayloadHandles={builderState.setRunPayloadHandles}
                runCandidatesJson={builderState.runCandidatesJson}
                setRunCandidatesJson={builderState.setRunCandidatesJson}
                runPending={runMutation.isPending}
                onSavePolicy={() => {
                  void builderState.savePolicy();
                }}
                policyDirty={builderState.policyDirty}
                policySaving={builderState.policySaving || patchConfigMutation.isPending}
              />
            )}

            {!isMobile && (
              <RunsTray
                open={builderState.runsTrayOpen}
                onClose={builderState.closeRunsTray}
                runs={runs}
                selectedRunId={builderState.selectedRunId}
                onSelectRun={builderState.setSelectedRunId}
                onOpenRunsTab={() => {
                  builderState.setActiveTab("runs");
                  builderState.closeRunsTray();
                }}
              />
            )}
          </div>
        )}

        {builderState.activeTab === "runs" && (
          <div className="grid grid-cols-1 xl:grid-cols-[320px_minmax(0,1fr)] min-h-[640px]">
            <aside className="border-r border-subtle-border bg-primary-bg p-3 space-y-2">
              {runs.map((run) => (
                <button
                  key={run.id}
                  type="button"
                  onClick={() => builderState.setSelectedRunId(run.id)}
                  className={`w-full rounded-lg border p-3 text-left ${
                    builderState.selectedRunId === run.id
                      ? "border-green/40 bg-green-bg/20"
                      : "border-subtle-border hover:bg-subtle-bg"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-mono text-xs text-primary-text">{run.id.slice(0, 8)}</p>
                    <Badge variant="subtle">{run.status}</Badge>
                  </div>
                  <p className="text-xs text-secondary-text mt-1">{formatTimestamp(run.started_at)}</p>
                </button>
              ))}
              {runs.length === 0 && <p className="text-sm text-secondary-text p-2">No runs yet.</p>}
            </aside>

            <div className="p-4 space-y-4 bg-secondary-bg">
              <div className="rounded-xl border border-subtle-border bg-primary-bg p-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-base font-semibold text-primary-text">Run Details</h3>
                  {selectedRun && <Badge variant="subtle">{selectedRun.status}</Badge>}
                </div>
                {selectedRun ? (
                  <div className="mt-3 space-y-1 text-sm">
                    <p className="text-primary-text font-mono">{selectedRun.id}</p>
                    <p className="text-secondary-text">Started: {formatTimestamp(selectedRun.started_at)}</p>
                    <p className="text-secondary-text">Triggered by: {selectedRun.triggered_by}</p>
                    {selectedRun.error_message && (
                      <p className="text-red text-xs">{selectedRun.error_message}</p>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-secondary-text mt-3">No run selected.</p>
                )}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {[
                  ["sent", candidateCounts.sent || 0],
                  ["alerted", candidateCounts.alerted || 0],
                  ["suggested", candidateCounts.suggested || 0],
                  ["total", candidates.length],
                ].map(([label, count]) => (
                  <div key={label} className="rounded-lg border border-subtle-border bg-primary-bg p-3">
                    <p className="text-xs text-secondary-text uppercase tracking-wide">{label}</p>
                    <p className="text-lg font-semibold text-primary-text mt-1">{count}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-subtle-border bg-primary-bg overflow-hidden">
                <div className="px-4 py-3 border-b border-subtle-border flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-primary-text">Candidates</h3>
                  <Button variant="secondary" onClick={onRunWorkflow} disabled={runMutation.isPending}>
                    <Rocket className="h-4 w-4 mr-1" />
                    Run Again
                  </Button>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Target</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Decision</TableHead>
                      <TableHead>Score</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {candidates.slice(0, 24).map((candidate) => (
                      <TableRow key={candidate.id}>
                        <TableCell>@{candidate.target_author_handle || "-"}</TableCell>
                        <TableCell>{candidate.status}</TableCell>
                        <TableCell>{candidate.decision_source || "-"}</TableCell>
                        <TableCell>{candidate.readiness_score?.toFixed(2)}</TableCell>
                      </TableRow>
                    ))}
                    {candidates.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} className="text-secondary-text">
                          No candidates yet
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>
        )}
      </section>

      {isMobile && inspectorView && builderState.inspectorNode && (
        <Sheet open={builderState.inspectorOpen} onOpenChange={(open) => !open && builderState.closeInspector()}>
          <SheetContent side="right" className="w-[92vw] sm:max-w-sm p-0 bg-secondary-bg border-subtle-border">
            <SheetHeader className="p-4 border-b border-subtle-border">
              <SheetTitle>{inspectorView.title}</SheetTitle>
              <SheetDescription>{inspectorView.description}</SheetDescription>
            </SheetHeader>
            <InspectorPanel
              open
              embedded
              node={builderState.inspectorNode}
              view={inspectorView}
              form={builderState.form}
              audiences={audiences}
              onFormPatch={builderState.setForm}
              onClose={builderState.closeInspector}
              onRunWorkflow={onRunWorkflow}
              runPayloadHandles={builderState.runPayloadHandles}
              setRunPayloadHandles={builderState.setRunPayloadHandles}
              runCandidatesJson={builderState.runCandidatesJson}
              setRunCandidatesJson={builderState.setRunCandidatesJson}
              runPending={runMutation.isPending}
              onSavePolicy={() => {
                void builderState.savePolicy();
              }}
              policyDirty={builderState.policyDirty}
              policySaving={builderState.policySaving || patchConfigMutation.isPending}
            />
          </SheetContent>
        </Sheet>
      )}

      {isMobile && (
        <Sheet open={builderState.runsTrayOpen} onOpenChange={(open) => !open && builderState.closeRunsTray()}>
          <SheetContent side="right" className="w-[92vw] sm:max-w-sm p-0 bg-secondary-bg border-subtle-border">
            <SheetHeader className="p-4 border-b border-subtle-border">
              <SheetTitle>Recent Runs</SheetTitle>
              <SheetDescription>Quick run timeline while staying in editor.</SheetDescription>
            </SheetHeader>
            <div className="p-3 space-y-2 overflow-auto">
              {runs.map((run) => (
                <button
                  key={run.id}
                  type="button"
                  onClick={() => builderState.setSelectedRunId(run.id)}
                  className={`w-full rounded-lg border p-3 text-left ${
                    builderState.selectedRunId === run.id
                      ? "border-green/40 bg-green-bg/20"
                      : "border-subtle-border bg-primary-bg"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-mono text-xs text-primary-text">{run.id.slice(0, 8)}</p>
                    <Badge variant="subtle">{run.status}</Badge>
                  </div>
                  <p className="text-xs text-secondary-text mt-1">{formatTimestamp(run.started_at)}</p>
                </button>
              ))}
            </div>
            <div className="p-3 border-t border-subtle-border">
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  builderState.setActiveTab("runs");
                  builderState.closeRunsTray();
                }}
              >
                <Settings2 className="h-4 w-4 mr-1" />
                Open Runs Tab
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      )}

      <AlertDialog open={showArchiveDialog} onOpenChange={setShowArchiveDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive workflow?</AlertDialogTitle>
            <AlertDialogDescription>
              This will soft-delete the workflow. You can restore it from the workflow list by
              activating it again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel asChild>
              <Button variant="secondary">Cancel</Button>
            </AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button variant="destructive" onClick={onArchiveConfirm}>
                Archive
              </Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
