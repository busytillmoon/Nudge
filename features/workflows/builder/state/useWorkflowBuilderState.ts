"use client";

import { useEffect, useMemo, useState } from "react";
import type { WorkflowTemplate } from "@/features/workflows/templates";
import type {
  ReplyWorkflowCandidate,
  Workflow,
  WorkflowRun,
} from "@/features/workflows/types";
import {
  buildBuilderGraphFromForm,
  hydrateBuilderGraphFromConfig,
  parseHandlesText,
} from "../core/registry";
import type {
  BuilderGraph,
  SaveState,
  WorkflowBuilderForm,
} from "../core/types";

type BuilderMode = "draft" | "existing";
type BuilderTab = "editor" | "runs";

type PolicySnapshot = {
  execution_mode: WorkflowBuilderForm["execution_mode"];
  global_daily_cap: number;
  workflow_daily_cap: number;
  confidence_threshold: number;
  auto_reply_enabled: boolean;
};

type SafeSnapshot = {
  name: string;
  audience_source_kind: WorkflowBuilderForm["audience_source_kind"];
  audience_id: string;
  manual_handles_text: string;
  message_template: string;
  telegram_alerts_enabled: boolean;
};

function normalizeWorkflowName(value: string) {
  return value.trim().slice(0, 255);
}

function formFromTemplate(template?: WorkflowTemplate): WorkflowBuilderForm {
  if (!template) {
    return {
      name: "",
      workflow_type: "mass_dm",
      audience_source_kind: "saved_list",
      audience_id: "",
      manual_handles_text: "",
      message_template: "",
      execution_mode: "semi_auto",
      global_daily_cap: 50,
      workflow_daily_cap: 30,
      confidence_threshold: 0.78,
      auto_reply_enabled: false,
      telegram_alerts_enabled: false,
    };
  }
  return {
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
}

function formFromWorkflow(workflow: Workflow): WorkflowBuilderForm {
  const config = (workflow.config || {}) as Record<string, unknown>;
  const audienceSourceKind =
    config.audience_source_kind === "manual_handles" || config.audience_source_kind === "saved_list"
      ? config.audience_source_kind
      : workflow.audience_id
        ? "saved_list"
        : "manual_handles";

  const manualHandles = Array.isArray(config.manual_handles)
    ? config.manual_handles.map((value) => String(value))
    : [];

  const telegramEnabled =
    typeof config.telegram_alerts_enabled === "boolean"
      ? config.telegram_alerts_enabled
      : workflow.workflow_type === "reply_guy";

  return {
    name: workflow.name || "",
    workflow_type: workflow.workflow_type,
    audience_source_kind: audienceSourceKind,
    audience_id: workflow.audience_id || "",
    manual_handles_text: manualHandles.join("\n"),
    message_template:
      typeof config.message_template === "string" ? config.message_template : "",
    execution_mode: workflow.execution_mode,
    global_daily_cap: workflow.global_daily_cap,
    workflow_daily_cap: workflow.workflow_daily_cap,
    confidence_threshold: workflow.confidence_threshold,
    auto_reply_enabled: workflow.auto_reply_enabled,
    telegram_alerts_enabled: telegramEnabled,
  };
}

function policyFromForm(form: WorkflowBuilderForm): PolicySnapshot {
  return {
    execution_mode: form.execution_mode,
    global_daily_cap: form.global_daily_cap,
    workflow_daily_cap: form.workflow_daily_cap,
    confidence_threshold: form.confidence_threshold,
    auto_reply_enabled: form.auto_reply_enabled,
  };
}

function safeFromForm(form: WorkflowBuilderForm): SafeSnapshot {
  return {
    name: normalizeWorkflowName(form.name),
    audience_source_kind: form.audience_source_kind,
    audience_id: form.audience_id,
    manual_handles_text: form.manual_handles_text,
    message_template: form.message_template,
    telegram_alerts_enabled: form.telegram_alerts_enabled,
  };
}

function serialize(value: unknown) {
  return JSON.stringify(value);
}

type UseWorkflowBuilderStateInput = {
  mode: BuilderMode;
  workflow?: Workflow;
  template?: WorkflowTemplate;
  runs: WorkflowRun[];
  candidates: ReplyWorkflowCandidate[];
  patchWorkflowMeta?: (payload: { name: string }) => Promise<unknown>;
  patchWorkflowConfig?: (payload: Record<string, unknown>) => Promise<unknown>;
};

export function useWorkflowBuilderState({
  mode,
  workflow,
  template,
  runs,
  candidates,
  patchWorkflowMeta,
  patchWorkflowConfig,
}: UseWorkflowBuilderStateInput) {
  const [activeTab, setActiveTab] = useState<BuilderTab>("editor");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [inspectorNodeId, setInspectorNodeId] = useState<string | null>(null);
  const [runsTrayOpen, setRunsTrayOpen] = useState(false);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [policySaving, setPolicySaving] = useState(false);
  const [seedGraph, setSeedGraph] = useState<BuilderGraph | null>(null);

  const [form, setForm] = useState<WorkflowBuilderForm>(() => formFromTemplate(template));
  const [policyBaseline, setPolicyBaseline] = useState<PolicySnapshot>(() =>
    policyFromForm(formFromTemplate(template)),
  );
  const [safeBaselineSerialized, setSafeBaselineSerialized] = useState(() =>
    serialize(safeFromForm(formFromTemplate(template))),
  );

  const [runPayloadHandles, setRunPayloadHandles] = useState("");
  const [runCandidatesJson, setRunCandidatesJson] = useState(
    template?.run_candidates_example || "[]",
  );

  useEffect(() => {
    if (mode !== "existing" || !workflow) return;
    const nextForm = formFromWorkflow(workflow);
    const nextPolicy = policyFromForm(nextForm);
    const nextSafeSerialized = serialize(safeFromForm(nextForm));
    const hydratedGraph = hydrateBuilderGraphFromConfig(
      (workflow.config || {}) as Record<string, unknown>,
      nextForm,
      0,
      { sent: 0, alerted: 0, suggested: 0 },
    );

    setForm(nextForm);
    setPolicyBaseline(nextPolicy);
    setSafeBaselineSerialized(nextSafeSerialized);
    setSeedGraph(hydratedGraph);
    setSaveState("saved");
  }, [mode, workflow]);

  useEffect(() => {
    if (mode !== "draft") return;
    const nextForm = formFromTemplate(template);
    setForm(nextForm);
    setPolicyBaseline(policyFromForm(nextForm));
    setSafeBaselineSerialized(serialize(safeFromForm(nextForm)));
    setSaveState("idle");
  }, [mode, template]);

  const candidateCounts = useMemo(
    () => ({
      sent: candidates.filter((candidate) => candidate.status === "sent").length,
      alerted: candidates.filter((candidate) => candidate.status === "alerted").length,
      suggested: candidates.filter((candidate) => candidate.status === "suggested").length,
    }),
    [candidates],
  );

  const graph = useMemo(
    () =>
      buildBuilderGraphFromForm(form, runs.length, candidateCounts, seedGraph),
    [form, runs.length, candidateCounts, seedGraph],
  );

  const selectedNode = useMemo(
    () => graph.nodes.find((node) => node.id === selectedNodeId) || null,
    [graph.nodes, selectedNodeId],
  );
  const inspectorNode = useMemo(
    () => graph.nodes.find((node) => node.id === inspectorNodeId) || null,
    [graph.nodes, inspectorNodeId],
  );

  const selectedRun = useMemo(
    () => runs.find((run) => run.id === selectedRunId) || runs[0] || null,
    [runs, selectedRunId],
  );

  useEffect(() => {
    if (!selectedRunId && runs.length > 0) {
      setSelectedRunId(runs[0].id);
    }
  }, [runs, selectedRunId]);

  const policyDirty = useMemo(
    () => serialize(policyFromForm(form)) !== serialize(policyBaseline),
    [form, policyBaseline],
  );

  const safeSnapshotSerialized = useMemo(() => serialize(safeFromForm(form)), [form]);

  useEffect(() => {
    if (mode !== "existing" || saveState === "saving") return;
    if (safeSnapshotSerialized !== safeBaselineSerialized) {
      setSaveState("unsaved");
      return;
    }
    if (policyDirty) {
      setSaveState("unsaved");
      return;
    }
    if (saveState !== "saved" && saveState !== "idle") {
      setSaveState("saved");
    }
  }, [
    mode,
    safeSnapshotSerialized,
    safeBaselineSerialized,
    saveState,
    policyDirty,
  ]);

  useEffect(() => {
    if (activeTab === "runs") {
      setInspectorNodeId(null);
      setRunsTrayOpen(false);
    }
  }, [activeTab]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (inspectorNodeId) {
        setInspectorNodeId(null);
        return;
      }
      if (runsTrayOpen) {
        setRunsTrayOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [inspectorNodeId, runsTrayOpen]);

  const patchForm = (patch: Partial<WorkflowBuilderForm>) => {
    setForm((previous) => ({ ...previous, ...patch }));
  };

  const handleNodeSelect = (nodeId: string | null) => {
    setSelectedNodeId(nodeId);
  };

  const handleNodeEdit = (nodeId: string) => {
    setSelectedNodeId(nodeId);
    setInspectorNodeId(nodeId);
    setRunsTrayOpen(false);
  };

  const handleNodePositionsChange = (
    updates: Array<{ nodeId: string; position: { x: number; y: number } }>,
  ) => {
    if (updates.length === 0) return;
    setSeedGraph((prev) => {
      const base = prev ?? graph;
      return {
        ...base,
        nodes: base.nodes.map((n) => {
          const u = updates.find((x) => x.nodeId === n.id);
          if (u) return { ...n, position: u.position };
          return n;
        }),
      };
    });
  };

  const toggleRunsTray = () => {
    setActiveTab("editor");
    setRunsTrayOpen((previous) => !previous);
    setInspectorNodeId(null);
  };

  const closeInspector = () => setInspectorNodeId(null);
  const closeRunsTray = () => setRunsTrayOpen(false);

  const saveAll = async () => {
    if (
      mode !== "existing" ||
      !workflow ||
      !patchWorkflowConfig ||
      !patchWorkflowMeta ||
      policySaving
    )
      return;
    setPolicySaving(true);
    setSaveState("saving");
    try {
      const safeSnapshot = safeFromForm(form);
      const currentBaseline = JSON.parse(safeBaselineSerialized) as SafeSnapshot;
      if (safeSnapshot.name !== currentBaseline.name) {
        if (safeSnapshot.name) {
          await patchWorkflowMeta({ name: safeSnapshot.name });
        } else {
          setSaveState("unsaved");
          setPolicySaving(false);
          return;
        }
      }
      const builderGraph = buildBuilderGraphFromForm(
        form,
        runs.length,
        candidateCounts,
        seedGraph,
      );
      await patchWorkflowConfig({
        audience_id:
          form.audience_source_kind === "saved_list" ? form.audience_id || null : null,
        execution_mode: form.execution_mode,
        global_daily_cap: Math.max(1, Number(form.global_daily_cap || 1)),
        workflow_daily_cap: Math.max(1, Number(form.workflow_daily_cap || 1)),
        confidence_threshold: Math.max(0, Math.min(1, Number(form.confidence_threshold || 0))),
        auto_reply_enabled: Boolean(form.auto_reply_enabled),
        config: {
          ...((workflow.config || {}) as Record<string, unknown>),
          audience_source_kind: form.audience_source_kind,
          manual_handles: parseHandlesText(form.manual_handles_text),
          message_template: form.message_template,
          telegram_alerts_enabled: form.telegram_alerts_enabled,
          builder: builderGraph,
        },
      });
      setPolicyBaseline(policyFromForm(form));
      setSafeBaselineSerialized(serialize(safeFromForm(form)));
      setSaveState("saved");
    } catch {
      setSaveState("error");
    } finally {
      setPolicySaving(false);
    }
  };

  const savePolicy = saveAll;

  const retrySaves = () => {
    if (mode !== "existing") return;
    if (safeSnapshotSerialized !== safeBaselineSerialized || policyDirty) {
      void saveAll();
    }
  };

  return {
    activeTab,
    setActiveTab,
    form,
    setForm: patchForm,
    graph,
    selectedNode,
    selectedNodeId,
    handleNodeSelect,
    handleNodeEdit,
    handleNodePositionsChange,
    inspectorNode,
    inspectorOpen: !!inspectorNodeId,
    closeInspector,
    runsTrayOpen,
    toggleRunsTray,
    closeRunsTray,
    runs,
    selectedRun,
    selectedRunId,
    setSelectedRunId,
    runPayloadHandles,
    setRunPayloadHandles,
    runCandidatesJson,
    setRunCandidatesJson,
    saveState,
    policyDirty,
    policySaving,
    savePolicy,
    saveAll,
    retrySaves,
    parsedManualHandles: parseHandlesText(form.manual_handles_text),
  };
}
