import type {
  BuilderAudienceOption,
  BuilderGraph,
  BuilderNode,
  NodeConfigByKind,
  NodeKind,
  NodeRegistry,
  NodeRegistryEntry,
  WorkflowBuilderForm,
} from "./types";

const CORE_NODE_POSITIONS: Record<NodeKind, { x: number; y: number }> = {
  "audience.source": { x: 130, y: 40 },
  "strategy.message": { x: 130, y: 190 },
  "delivery.telegram": { x: 130, y: 265 },
  "policy.execution": { x: 130, y: 340 },
  "outcomes.summary": { x: 130, y: 490 },
};

function normalizeHandles(raw: string[]): string[] {
  const seen = new Set<string>();
  const handles: string[] = [];
  for (const value of raw) {
    const normalized = value.trim().replace(/^@+/, "").toLowerCase();
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    handles.push(normalized);
  }
  return handles;
}

export function parseHandlesText(value: string): string[] {
  return normalizeHandles(value.split(/[\n,]/));
}

function safeNumber(value: unknown, fallback: number): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function buildNode<K extends NodeKind>(
  kind: K,
  data: NodeConfigByKind[K],
  position?: { x: number; y: number },
): BuilderNode<K> {
  return {
    id: kind,
    kind,
    position: position || CORE_NODE_POSITIONS[kind],
    data,
  };
}

function getSelectedAudience(audiences: BuilderAudienceOption[], shortId?: string) {
  if (!shortId) return null;
  return audiences.find((audience) => audience.short_id === shortId) || null;
}

function extractNodeConfig<K extends NodeKind>(
  graph: BuilderGraph | null | undefined,
  kind: K,
): NodeConfigByKind[K] | null {
  if (!graph) return null;
  const node = graph.nodes.find((item) => item.kind === kind);
  if (!node) return null;
  return node.data as NodeConfigByKind[K];
}

function createRegistryEntry(entry: NodeRegistryEntry): NodeRegistryEntry {
  return entry;
}

export const workflowNodeRegistry: NodeRegistry = {
  "audience.source": createRegistryEntry({
    kind: "audience.source",
    renderNodeCard: ({ node, audiences }) => {
      const config = node.data as NodeConfigByKind["audience.source"];
      const selectedAudience = getSelectedAudience(audiences, config.audience_id);
      if (config.audience_source_kind === "saved_list") {
        return {
          title: "Audience",
          value: selectedAudience?.audience_name || "Select Saved-by-You list",
          subtitle: selectedAudience
            ? `${selectedAudience.items_count} members • ${selectedAudience.type}`
            : "Choose list from Saved by You",
          tone: selectedAudience ? "good" : "warning",
          badge: selectedAudience ? "ready" : "needs input",
        };
      }

      const count = normalizeHandles(config.manual_handles).length;
      return {
        title: "Audience",
        value: count > 0 ? `${count} manual handles` : "Add manual handles",
        subtitle: "Paste @handles separated by newline/comma",
        tone: count > 0 ? "good" : "warning",
        badge: count > 0 ? "ready" : "needs input",
      };
    },
    renderInspector: () => ({
      title: "Audience Source",
      description: "Choose Saved-by-You list or manual 𝕏 handles.",
      section: "audience",
    }),
    serialize: (node) => node,
    deserialize: (raw) => {
      if (!raw || typeof raw !== "object") return null;
      const candidate = raw as Record<string, unknown>;
      if (candidate.kind !== "audience.source") return null;
      const data = (candidate.data || {}) as Record<string, unknown>;
      const sourceKind =
        data.audience_source_kind === "manual_handles" ? "manual_handles" : "saved_list";
      return buildNode(
        "audience.source",
        {
          audience_source_kind: sourceKind,
          audience_id: String(data.audience_id || ""),
          manual_handles: Array.isArray(data.manual_handles)
            ? normalizeHandles(data.manual_handles.map((v) => String(v)))
            : [],
        },
        candidate.position as { x: number; y: number } | undefined,
      );
    },
    validate: (node) => {
      const errors: string[] = [];
      const data = node.data as NodeConfigByKind["audience.source"];
      if (data.audience_source_kind === "saved_list" && !data.audience_id) {
        errors.push("Audience list not selected");
      }
      if (data.audience_source_kind === "manual_handles" && data.manual_handles.length === 0) {
        errors.push("Manual handles not provided");
      }
      return { valid: errors.length === 0, errors };
    },
  }),
  "strategy.message": createRegistryEntry({
    kind: "strategy.message",
    renderNodeCard: ({ node }) => {
      const data = node.data as NodeConfigByKind["strategy.message"];
      return {
        title: "Strategy",
        value: data.workflow_type === "mass_dm" ? "Mass DM Prospecting" : "Reply Guy",
        subtitle: data.message_template.trim()
          ? "Template configured"
          : "Add strategy prompt/template",
        tone: data.message_template.trim() ? "good" : "warning",
        badge: data.message_template.trim() ? "ready" : "needs input",
      };
    },
    renderInspector: ({ node }) => ({
      title: "Strategy Prompt",
      description:
        (node.data as NodeConfigByKind["strategy.message"]).workflow_type === "mass_dm"
          ? "Configure default DM template."
          : "Configure default reply guidance.",
      section: "strategy",
    }),
    serialize: (node) => node,
    deserialize: (raw) => {
      if (!raw || typeof raw !== "object") return null;
      const candidate = raw as Record<string, unknown>;
      if (candidate.kind !== "strategy.message") return null;
      const data = (candidate.data || {}) as Record<string, unknown>;
      const type = data.workflow_type === "reply_guy" ? "reply_guy" : "mass_dm";
      return buildNode(
        "strategy.message",
        {
          workflow_type: type,
          message_template: String(data.message_template || ""),
        },
        candidate.position as { x: number; y: number } | undefined,
      );
    },
    validate: (node) => {
      const data = node.data as NodeConfigByKind["strategy.message"];
      const errors = data.message_template.trim() ? [] : ["Message template not configured"];
      return { valid: errors.length === 0, errors };
    },
  }),
  "delivery.telegram": createRegistryEntry({
    kind: "delivery.telegram",
    renderNodeCard: ({ node }) => {
      const data = node.data as NodeConfigByKind["delivery.telegram"];
      return {
        title: "Telegram",
        value: data.enabled ? "Alerts enabled" : "Disabled",
        subtitle: "One-tap approve/reply via Telegram bot",
        tone: data.enabled ? "good" : "default",
        badge: data.enabled ? "on" : "off",
      };
    },
    renderInspector: () => ({
      title: "Telegram Alerts",
      description:
        "Send suggested replies to your Telegram for one-tap approve, skip, or regenerate.",
      section: "delivery",
    }),
    serialize: (node) => node,
    deserialize: (raw) => {
      if (!raw || typeof raw !== "object") return null;
      const candidate = raw as Record<string, unknown>;
      if (candidate.kind !== "delivery.telegram") return null;
      const data = (candidate.data || {}) as Record<string, unknown>;
      return buildNode(
        "delivery.telegram",
        { enabled: Boolean(data.enabled) },
        candidate.position as { x: number; y: number } | undefined,
      );
    },
    validate: () => ({ valid: true, errors: [] }),
  }),
  "policy.execution": createRegistryEntry({
    kind: "policy.execution",
    renderNodeCard: ({ node }) => {
      const data = node.data as NodeConfigByKind["policy.execution"];
      const mode =
        data.execution_mode === "semi_auto"
          ? "Semi Auto"
          : data.execution_mode === "full_auto"
            ? "Full Auto"
            : "Manual";
      return {
        title: "Policy",
        value: `${mode} • ${(data.confidence_threshold * 100).toFixed(0)}%`,
        subtitle: `Global cap ${data.global_daily_cap} • Workflow cap ${data.workflow_daily_cap}`,
        tone: "default",
        badge: "configured",
      };
    },
    renderInspector: () => ({
      title: "Execution Policy",
      description: "Policy fields require explicit save.",
      section: "policy",
    }),
    serialize: (node) => node,
    deserialize: (raw) => {
      if (!raw || typeof raw !== "object") return null;
      const candidate = raw as Record<string, unknown>;
      if (candidate.kind !== "policy.execution") return null;
      const data = (candidate.data || {}) as Record<string, unknown>;
      const executionMode =
        data.execution_mode === "manual" ||
        data.execution_mode === "semi_auto" ||
        data.execution_mode === "full_auto"
          ? data.execution_mode
          : "semi_auto";
      return buildNode(
        "policy.execution",
        {
          execution_mode: executionMode,
          global_daily_cap: Math.max(1, safeNumber(data.global_daily_cap, 50)),
          workflow_daily_cap: Math.max(1, safeNumber(data.workflow_daily_cap, 30)),
          confidence_threshold: Math.max(0, Math.min(1, safeNumber(data.confidence_threshold, 0.78))),
          auto_reply_enabled: Boolean(data.auto_reply_enabled),
        },
        candidate.position as { x: number; y: number } | undefined,
      );
    },
    validate: () => ({ valid: true, errors: [] }),
  }),
  "outcomes.summary": createRegistryEntry({
    kind: "outcomes.summary",
    renderNodeCard: ({ node }) => {
      const data = node.data as NodeConfigByKind["outcomes.summary"];
      return {
        title: "Outcomes",
        value: data.runs_count ? `${data.runs_count} runs` : "No runs yet",
        subtitle: `${data.sent_count} sent • ${data.alerted_count} alerted • ${data.suggested_count} suggested`,
        tone: data.runs_count > 0 ? "good" : "default",
        badge: data.runs_count > 0 ? "active" : "empty",
      };
    },
    renderInspector: () => ({
      title: "Run Payload",
      description: "Provide one-off run inputs for manual trigger.",
      section: "outcomes",
    }),
    serialize: (node) => node,
    deserialize: (raw) => {
      if (!raw || typeof raw !== "object") return null;
      const candidate = raw as Record<string, unknown>;
      if (candidate.kind !== "outcomes.summary") return null;
      const data = (candidate.data || {}) as Record<string, unknown>;
      return buildNode(
        "outcomes.summary",
        {
          runs_count: Math.max(0, safeNumber(data.runs_count, 0)),
          sent_count: Math.max(0, safeNumber(data.sent_count, 0)),
          alerted_count: Math.max(0, safeNumber(data.alerted_count, 0)),
          suggested_count: Math.max(0, safeNumber(data.suggested_count, 0)),
        },
        candidate.position as { x: number; y: number } | undefined,
      );
    },
    validate: () => ({ valid: true, errors: [] }),
  }),
};

export function buildBuilderGraphFromForm(
  form: WorkflowBuilderForm,
  runsCount: number,
  candidateCounts: { sent: number; alerted: number; suggested: number },
  existingGraph?: BuilderGraph | null,
): BuilderGraph {
  const audienceNode = buildNode(
    "audience.source",
    {
      audience_source_kind: form.audience_source_kind,
      audience_id: form.audience_id,
      manual_handles: parseHandlesText(form.manual_handles_text),
    },
    extractNodePosition(existingGraph, "audience.source"),
  );
  const strategyNode = buildNode(
    "strategy.message",
    {
      workflow_type: form.workflow_type,
      message_template: form.message_template,
    },
    extractNodePosition(existingGraph, "strategy.message"),
  );

  const isReplyGuy = form.workflow_type === "reply_guy";
  const telegramNode = buildNode(
    "delivery.telegram",
    { enabled: form.telegram_alerts_enabled },
    extractNodePosition(existingGraph, "delivery.telegram"),
  );

  const policyNode = buildNode(
    "policy.execution",
    {
      execution_mode: form.execution_mode,
      global_daily_cap: form.global_daily_cap,
      workflow_daily_cap: form.workflow_daily_cap,
      confidence_threshold: form.confidence_threshold,
      auto_reply_enabled: form.auto_reply_enabled,
    },
    extractNodePosition(existingGraph, "policy.execution"),
  );
  const outcomesNode = buildNode(
    "outcomes.summary",
    {
      runs_count: Math.max(0, runsCount),
      sent_count: Math.max(0, candidateCounts.sent),
      alerted_count: Math.max(0, candidateCounts.alerted),
      suggested_count: Math.max(0, candidateCounts.suggested),
    },
    extractNodePosition(existingGraph, "outcomes.summary"),
  );

  const nodes = isReplyGuy
    ? [audienceNode, strategyNode, telegramNode, policyNode, outcomesNode]
    : [audienceNode, strategyNode, policyNode, outcomesNode];

  const edges = isReplyGuy
    ? [
        { id: "audience->strategy", source: "audience.source", target: "strategy.message" },
        { id: "strategy->telegram", source: "strategy.message", target: "delivery.telegram" },
        { id: "telegram->policy", source: "delivery.telegram", target: "policy.execution" },
        { id: "policy->outcomes", source: "policy.execution", target: "outcomes.summary" },
      ]
    : [
        { id: "audience->strategy", source: "audience.source", target: "strategy.message" },
        { id: "strategy->policy", source: "strategy.message", target: "policy.execution" },
        { id: "policy->outcomes", source: "policy.execution", target: "outcomes.summary" },
      ];

  return {
    version: 2,
    layout: { direction: "vertical" },
    nodes,
    edges,
  };
}

function extractNodePosition(
  graph: BuilderGraph | null | undefined,
  kind: NodeKind,
): { x: number; y: number } {
  const node = graph?.nodes.find((item) => item.kind === kind);
  if (node && typeof node.position?.x === "number" && typeof node.position?.y === "number") {
    return node.position;
  }
  return CORE_NODE_POSITIONS[kind];
}

export function hydrateBuilderGraphFromConfig(
  config: Record<string, unknown> | undefined,
  fallbackForm: WorkflowBuilderForm,
  runsCount: number,
  candidateCounts: { sent: number; alerted: number; suggested: number },
): BuilderGraph {
  const rawBuilder = config?.builder;
  if (!rawBuilder || typeof rawBuilder !== "object") {
    return buildBuilderGraphFromForm(fallbackForm, runsCount, candidateCounts);
  }

  const builder = rawBuilder as Record<string, unknown>;
  if (safeNumber(builder.version, 0) !== 2 || !Array.isArray(builder.nodes)) {
    return buildBuilderGraphFromForm(fallbackForm, runsCount, candidateCounts);
  }

  const deserializedNodes: BuilderNode[] = [];
  for (const rawNode of builder.nodes) {
    const kind = typeof (rawNode as any)?.kind === "string" ? ((rawNode as any).kind as NodeKind) : null;
    if (!kind || !(kind in workflowNodeRegistry)) continue;
    const parsed = workflowNodeRegistry[kind].deserialize(rawNode);
    if (parsed) deserializedNodes.push(parsed);
  }

  const baseGraph = buildBuilderGraphFromForm(fallbackForm, runsCount, candidateCounts);
  if (deserializedNodes.length === 0) return baseGraph;

  const graphFromConfig = {
    ...baseGraph,
    nodes: baseGraph.nodes.map((baseNode) => {
      const hydrated = deserializedNodes.find((node) => node.kind === baseNode.kind);
      if (!hydrated) return baseNode;
      return {
        ...baseNode,
        position: hydrated.position || baseNode.position,
        data: {
          ...baseNode.data,
          ...hydrated.data,
        },
      } as BuilderNode;
    }),
  };

  const audienceConfig = extractNodeConfig(graphFromConfig, "audience.source");
  const strategyConfig = extractNodeConfig(graphFromConfig, "strategy.message");
  const deliveryConfig = extractNodeConfig(graphFromConfig, "delivery.telegram");
  const policyConfig = extractNodeConfig(graphFromConfig, "policy.execution");

  return buildBuilderGraphFromForm(
    {
      ...fallbackForm,
      audience_source_kind: (audienceConfig?.audience_source_kind ??
        fallbackForm.audience_source_kind) as WorkflowBuilderForm["audience_source_kind"],
      audience_id: audienceConfig?.audience_id ?? fallbackForm.audience_id,
      manual_handles_text: (audienceConfig?.manual_handles ?? []).join("\n"),
      message_template: strategyConfig?.message_template ?? fallbackForm.message_template,
      telegram_alerts_enabled:
        deliveryConfig?.enabled ?? fallbackForm.telegram_alerts_enabled ?? true,
      execution_mode: policyConfig?.execution_mode ?? fallbackForm.execution_mode,
      global_daily_cap: policyConfig?.global_daily_cap ?? fallbackForm.global_daily_cap,
      workflow_daily_cap:
        policyConfig?.workflow_daily_cap ?? fallbackForm.workflow_daily_cap,
      confidence_threshold:
        policyConfig?.confidence_threshold ?? fallbackForm.confidence_threshold,
      auto_reply_enabled:
        policyConfig?.auto_reply_enabled ?? fallbackForm.auto_reply_enabled,
    },
    runsCount,
    candidateCounts,
    graphFromConfig,
  );
}
