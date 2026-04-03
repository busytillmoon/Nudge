import type { ReactNode } from "react";
import type {
  WorkflowAudienceSourceKind,
  WorkflowMode,
  WorkflowType,
} from "@/features/workflows/types";

export type NodeKind =
  | "audience.source"
  | "strategy.message"
  | "delivery.telegram"
  | "policy.execution"
  | "outcomes.summary";

export type NodeTone = "default" | "good" | "warning";

export type AudienceSourceNodeConfig = {
  audience_source_kind: WorkflowAudienceSourceKind;
  audience_id: string;
  manual_handles: string[];
};

export type StrategyMessageNodeConfig = {
  workflow_type: WorkflowType;
  message_template: string;
};

export type DeliveryTelegramNodeConfig = {
  enabled: boolean;
};

export type PolicyExecutionNodeConfig = {
  execution_mode: WorkflowMode;
  global_daily_cap: number;
  workflow_daily_cap: number;
  confidence_threshold: number;
  auto_reply_enabled: boolean;
};

export type OutcomesSummaryNodeConfig = {
  runs_count: number;
  sent_count: number;
  alerted_count: number;
  suggested_count: number;
};

export type NodeConfigByKind = {
  "audience.source": AudienceSourceNodeConfig;
  "strategy.message": StrategyMessageNodeConfig;
  "delivery.telegram": DeliveryTelegramNodeConfig;
  "policy.execution": PolicyExecutionNodeConfig;
  "outcomes.summary": OutcomesSummaryNodeConfig;
};

export type BuilderNode<K extends NodeKind = NodeKind> = {
  id: string;
  kind: K;
  position: { x: number; y: number };
  data: NodeConfigByKind[K];
};

export type BuilderEdge = {
  id: string;
  source: string;
  target: string;
  label?: string;
};

export type BuilderGraph = {
  version: 2;
  layout: { direction: "vertical" };
  nodes: BuilderNode[];
  edges: BuilderEdge[];
};

export type WorkflowBuilderForm = {
  name: string;
  workflow_type: WorkflowType;
  audience_source_kind: WorkflowAudienceSourceKind;
  audience_id: string;
  manual_handles_text: string;
  message_template: string;
  execution_mode: WorkflowMode;
  global_daily_cap: number;
  workflow_daily_cap: number;
  confidence_threshold: number;
  auto_reply_enabled: boolean;
  /** When true, Reply Guy workflows send approval alerts to Telegram */
  telegram_alerts_enabled: boolean;
};

export type BuilderAudienceOption = {
  short_id: string;
  audience_name: string;
  type: "static" | "dynamic";
  items_count: number;
};

export type NodeCardViewModel = {
  title: string;
  value: string;
  subtitle: string;
  tone: NodeTone;
  badge?: string;
};

export type NodeInspectorViewModel = {
  title: string;
  description: string;
  section: "audience" | "strategy" | "delivery" | "policy" | "outcomes";
};

export type RenderNodeCardInput = {
  node: BuilderNode;
  form: WorkflowBuilderForm;
  audiences: BuilderAudienceOption[];
};

export type RenderInspectorInput = {
  node: BuilderNode;
  form: WorkflowBuilderForm;
  audiences: BuilderAudienceOption[];
};

export type ValidateNodeResult = {
  valid: boolean;
  errors: string[];
};

export type NodeRegistryEntry = {
  kind: NodeKind;
  renderNodeCard: (input: RenderNodeCardInput) => NodeCardViewModel;
  renderInspector: (input: RenderInspectorInput) => NodeInspectorViewModel;
  serialize: (node: BuilderNode) => BuilderNode;
  deserialize: (raw: unknown) => BuilderNode | null;
  validate: (node: BuilderNode) => ValidateNodeResult;
};

export type NodeRegistry = {
  [K in NodeKind]: NodeRegistryEntry;
};

export type SaveState = "idle" | "saving" | "saved" | "unsaved" | "error";

export type WorkflowNodeShellProps = {
  selected: boolean;
  view: NodeCardViewModel;
};

export type WorkflowCanvasNodeData = {
  view: NodeCardViewModel;
  onEdit: () => void;
};

export type InspectorContentProps = {
  node: BuilderNode;
  view: NodeInspectorViewModel;
  form: WorkflowBuilderForm;
  audiences: BuilderAudienceOption[];
  onFormPatch: (patch: Partial<WorkflowBuilderForm>) => void;
  onClose: () => void;
  onRunWorkflow: () => void;
  runPayloadHandles: string;
  setRunPayloadHandles: (value: string) => void;
  runCandidatesJson: string;
  setRunCandidatesJson: (value: string) => void;
  runPending: boolean;
  onSavePolicy: () => void;
  policyDirty: boolean;
  policySaving: boolean;
};

export type RunsTrayProps = {
  open: boolean;
  onClose: () => void;
  runs: Array<{
    id: string;
    status: string;
    triggered_by: string;
    started_at?: string | null;
    error_message?: string | null;
  }>;
  selectedRunId: string | null;
  onSelectRun: (runId: string) => void;
  onOpenRunsTab: () => void;
};

export type PanelContainerProps = {
  open: boolean;
  children: ReactNode;
};
