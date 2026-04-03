type AgentExposedDirectoryFieldConfig = {
  id: string;
  requiresCatalog: boolean;
};

// Comment out a field here to hide it from the agent prompt/tooling surface.
// `requiresCatalog` means the field stays blocked until its option catalog loads.
export const AGENT_EXPOSED_DIRECTORY_FIELDS: AgentExposedDirectoryFieldConfig[] = [
  { id: "entity_type", requiresCatalog: true },
  { id: "tags", requiresCatalog: true },
  { id: "profession", requiresCatalog: true },
  { id: "location", requiresCatalog: true },
  { id: "project", requiresCatalog: true },
  { id: "narrative", requiresCatalog: true },
  { id: "event", requiresCatalog: true },
  { id: "mega_event", requiresCatalog: true },
  { id: "asset_class", requiresCatalog: true },
  { id: "followers", requiresCatalog: false },
  { id: "smart_followers", requiresCatalog: false },
  // { id: "quality_score", requiresCatalog: false },
  // { id: "score", requiresCatalog: false },
  { id: "handle", requiresCatalog: false },
];

export const AGENT_EXPOSED_DIRECTORY_FIELD_IDS =
  AGENT_EXPOSED_DIRECTORY_FIELDS.map((field) => field.id);

const AGENT_EXPOSED_DIRECTORY_FIELD_ID_SET = new Set<string>(
  AGENT_EXPOSED_DIRECTORY_FIELD_IDS
);
const AGENT_EXPOSED_DIRECTORY_FIELDS_REQUIRING_CATALOG = new Set<string>(
  AGENT_EXPOSED_DIRECTORY_FIELDS
    .filter((field) => field.requiresCatalog)
    .map((field) => field.id)
);

export function isAgentExposedDirectoryField(fieldId: string) {
  return AGENT_EXPOSED_DIRECTORY_FIELD_ID_SET.has(fieldId);
}

export function requiresAgentExposedDirectoryCatalog(fieldId: string) {
  return AGENT_EXPOSED_DIRECTORY_FIELDS_REQUIRING_CATALOG.has(fieldId);
}
