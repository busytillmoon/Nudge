export const CUSTOM_TASK_EXPECTED_TYPE_VALUES = [
  "text",
  "numeric",
  "file_upload",
] as const;

export type CustomTaskExpectedType =
  (typeof CUSTOM_TASK_EXPECTED_TYPE_VALUES)[number];

export type CustomTaskExpectedTypeOption = {
  value: CustomTaskExpectedType;
  label: string;
};

export const CUSTOM_TASK_EXPECTED_TYPE_OPTIONS: ReadonlyArray<CustomTaskExpectedTypeOption> =
  [
    { value: "text", label: "Short Answer" },
    { value: "numeric", label: "Numeric" },
    { value: "file_upload", label: "File Upload" },
  ];

const EXPECTED_TYPE_ALIASES: Record<string, CustomTaskExpectedType> = {
  text: "text",
  short_answer: "text",
  shortanswer: "text",
  string: "text",
  url: "text",
  numeric: "numeric",
  number: "numeric",
  integer: "numeric",
  float: "numeric",
  decimal: "numeric",
  file_upload: "file_upload",
  upload_file: "file_upload",
  upload_image: "file_upload",
  image: "file_upload",
  file: "file_upload",
};

export function isCustomTaskExpectedType(
  value: unknown
): value is CustomTaskExpectedType {
  return (
    typeof value === "string" &&
    CUSTOM_TASK_EXPECTED_TYPE_VALUES.includes(value as CustomTaskExpectedType)
  );
}

export function normalizeCustomTaskExpectedType(
  value: unknown
): CustomTaskExpectedType {
  if (typeof value !== "string") return "text";

  const normalized = value.trim().toLowerCase();
  if (normalized.length === 0) return "text";

  return EXPECTED_TYPE_ALIASES[normalized] ?? "text";
}

export type LegacyCustomTaskInputType = "text" | "numeric" | "upload_file";

const LEGACY_INPUT_TYPE_MAP: Record<
  CustomTaskExpectedType,
  LegacyCustomTaskInputType
> = {
  text: "text",
  numeric: "numeric",
  file_upload: "upload_file",
};

export function toLegacyCustomTaskInputType(
  expectedType: CustomTaskExpectedType
): LegacyCustomTaskInputType {
  return LEGACY_INPUT_TYPE_MAP[expectedType];
}
