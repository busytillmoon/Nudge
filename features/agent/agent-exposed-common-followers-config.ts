import {
  COMMON_FOLLOWERS_BOOLEAN_FIELDS,
  COMMON_FOLLOWERS_CATEGORICAL_FIELDS,
  COMMON_FOLLOWERS_NUMERIC_FIELDS,
  COMMON_FOLLOWERS_TEXT_FIELDS,
  type CommonFollowersBooleanFilterKey,
  type CommonFollowersCategoricalFieldId,
  type CommonFollowersQueryFieldId,
  type CommonFollowersTextField,
} from "@/features/competitors/common-followers-filters";

type CommonFollowersNumericFieldId =
  (typeof COMMON_FOLLOWERS_NUMERIC_FIELDS)[number]["id"];

type AgentExposedCommonFollowersFieldConfig =
  | {
      id: CommonFollowersCategoricalFieldId;
      kind: "categorical";
    }
  | {
      id: CommonFollowersNumericFieldId;
      kind: "numeric";
    }
  | {
      id: CommonFollowersTextField["id"];
      kind: "text";
    }
  | {
      id: CommonFollowersBooleanFilterKey;
      kind: "boolean";
    };

type CommonFollowersFilterKey =
  | (typeof COMMON_FOLLOWERS_CATEGORICAL_FIELDS)[number]["includeKey"]
  | NonNullable<(typeof COMMON_FOLLOWERS_CATEGORICAL_FIELDS)[number]["allKey"]>
  | NonNullable<(typeof COMMON_FOLLOWERS_CATEGORICAL_FIELDS)[number]["excludeKey"]>
  | (typeof COMMON_FOLLOWERS_NUMERIC_FIELDS)[number]["minKey"]
  | (typeof COMMON_FOLLOWERS_NUMERIC_FIELDS)[number]["maxKey"]
  | (typeof COMMON_FOLLOWERS_TEXT_FIELDS)[number]["key"]
  | (typeof COMMON_FOLLOWERS_BOOLEAN_FIELDS)[number]["key"];

function isCategoricalFieldConfig(
  field: AgentExposedCommonFollowersFieldConfig
): field is Extract<AgentExposedCommonFollowersFieldConfig, { kind: "categorical" }> {
  return field.kind === "categorical";
}

function isNumericFieldConfig(
  field: AgentExposedCommonFollowersFieldConfig
): field is Extract<AgentExposedCommonFollowersFieldConfig, { kind: "numeric" }> {
  return field.kind === "numeric";
}

function isTextFieldConfig(
  field: AgentExposedCommonFollowersFieldConfig
): field is Extract<AgentExposedCommonFollowersFieldConfig, { kind: "text" }> {
  return field.kind === "text";
}

function isBooleanFieldConfig(
  field: AgentExposedCommonFollowersFieldConfig
): field is Extract<AgentExposedCommonFollowersFieldConfig, { kind: "boolean" }> {
  return field.kind === "boolean";
}

// Comment out a field here to hide it from the agent prompt/tooling surface.
export const AGENT_EXPOSED_COMMON_FOLLOWERS_FIELDS: AgentExposedCommonFollowersFieldConfig[] = [
  { id: "tags", kind: "categorical" },
  { id: "followed_author", kind: "categorical" },
  { id: "follows", kind: "categorical" },
  { id: "profession", kind: "categorical" },
  { id: "role", kind: "categorical" },
  { id: "company", kind: "categorical" },
  { id: "location", kind: "categorical" },
  { id: "entity_type", kind: "categorical" },
  { id: "project", kind: "categorical" },
  { id: "narrative", kind: "categorical" },
  { id: "authors_followed", kind: "numeric" },
  // { id: "quality_score", kind: "numeric" },
  // { id: "score", kind: "numeric" },
  { id: "followers", kind: "numeric" },
  { id: "smart_followers", kind: "numeric" },
  { id: "followings_count", kind: "numeric" },
  { id: "handle", kind: "text" },
  { id: "is_verified", kind: "boolean" },
  { id: "is_smart_follower", kind: "boolean" },
];

const AGENT_EXPOSED_COMMON_FOLLOWERS_FIELD_ID_SET = new Set<CommonFollowersQueryFieldId>(
  AGENT_EXPOSED_COMMON_FOLLOWERS_FIELDS.map((field) => field.id)
);

const AGENT_EXPOSED_COMMON_FOLLOWERS_CATEGORICAL_FIELD_ID_SET = new Set<CommonFollowersCategoricalFieldId>(
  AGENT_EXPOSED_COMMON_FOLLOWERS_FIELDS
    .filter(isCategoricalFieldConfig)
    .map((field) => field.id)
);

const AGENT_EXPOSED_COMMON_FOLLOWERS_NUMERIC_FIELD_ID_SET = new Set<CommonFollowersNumericFieldId>(
  AGENT_EXPOSED_COMMON_FOLLOWERS_FIELDS
    .filter(isNumericFieldConfig)
    .map((field) => field.id)
);

const AGENT_EXPOSED_COMMON_FOLLOWERS_TEXT_FIELD_ID_SET = new Set<CommonFollowersTextField["id"]>(
  AGENT_EXPOSED_COMMON_FOLLOWERS_FIELDS
    .filter(isTextFieldConfig)
    .map((field) => field.id)
);

const AGENT_EXPOSED_COMMON_FOLLOWERS_BOOLEAN_FIELD_ID_SET = new Set<CommonFollowersBooleanFilterKey>(
  AGENT_EXPOSED_COMMON_FOLLOWERS_FIELDS
    .filter(isBooleanFieldConfig)
    .map((field) => field.id)
);

const AGENT_EXPOSED_COMMON_FOLLOWERS_FILTER_KEY_SET = new Set<CommonFollowersFilterKey>([
  ...COMMON_FOLLOWERS_CATEGORICAL_FIELDS.filter((field) =>
    AGENT_EXPOSED_COMMON_FOLLOWERS_CATEGORICAL_FIELD_ID_SET.has(field.id)
  ).flatMap((field) =>
    [field.includeKey, field.allKey, field.excludeKey].filter(
      (key): key is CommonFollowersFilterKey => Boolean(key)
    )
  ),
  ...COMMON_FOLLOWERS_NUMERIC_FIELDS.filter((field) =>
    AGENT_EXPOSED_COMMON_FOLLOWERS_NUMERIC_FIELD_ID_SET.has(field.id)
  ).flatMap((field) => [field.minKey, field.maxKey]),
  ...COMMON_FOLLOWERS_TEXT_FIELDS.filter((field) =>
    AGENT_EXPOSED_COMMON_FOLLOWERS_TEXT_FIELD_ID_SET.has(field.id)
  ).map((field) => field.key),
  ...COMMON_FOLLOWERS_BOOLEAN_FIELDS.filter((field) =>
    AGENT_EXPOSED_COMMON_FOLLOWERS_BOOLEAN_FIELD_ID_SET.has(field.id)
  ).map((field) => field.key),
]);

export const AGENT_EXPOSED_COMMON_FOLLOWERS_FIELD_IDS: CommonFollowersQueryFieldId[] =
  AGENT_EXPOSED_COMMON_FOLLOWERS_FIELDS.map((field) => field.id);

export const AGENT_EXPOSED_COMMON_FOLLOWERS_FILTER_KEYS: CommonFollowersFilterKey[] = [
  ...AGENT_EXPOSED_COMMON_FOLLOWERS_FILTER_KEY_SET,
];

export function isAgentExposedCommonFollowersField(
  fieldId: string
): fieldId is CommonFollowersQueryFieldId {
  return AGENT_EXPOSED_COMMON_FOLLOWERS_FIELD_ID_SET.has(fieldId);
}

export function isAgentExposedCommonFollowersCategoricalField(
  fieldId: string
): fieldId is CommonFollowersCategoricalFieldId {
  return AGENT_EXPOSED_COMMON_FOLLOWERS_CATEGORICAL_FIELD_ID_SET.has(fieldId);
}

export function isAgentExposedCommonFollowersNumericField(
  fieldId: string
): fieldId is CommonFollowersNumericFieldId {
  return AGENT_EXPOSED_COMMON_FOLLOWERS_NUMERIC_FIELD_ID_SET.has(fieldId);
}

export function isAgentExposedCommonFollowersTextField(
  fieldId: string
): fieldId is CommonFollowersTextField["id"] {
  return AGENT_EXPOSED_COMMON_FOLLOWERS_TEXT_FIELD_ID_SET.has(fieldId);
}

export function isAgentExposedCommonFollowersBooleanField(
  fieldId: string
): fieldId is CommonFollowersBooleanFilterKey {
  return AGENT_EXPOSED_COMMON_FOLLOWERS_BOOLEAN_FIELD_ID_SET.has(fieldId);
}

export function isAgentExposedCommonFollowersFilterKey(
  key: string
): key is CommonFollowersFilterKey {
  return AGENT_EXPOSED_COMMON_FOLLOWERS_FILTER_KEY_SET.has(key);
}
