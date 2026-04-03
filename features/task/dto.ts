import { TTask } from "./domain";

export function requestDto(task: TTask) {
  const {
    user_status,
    user_tx_hash,
    user_tokens_earned,
    verification_result,
    profile_image_url,
    target_author_handle,
    ...taskData
  } = task;

  // Remove empty/null/undefined values
  const cleanedTask: any = {};
  Object.keys(taskData).forEach((key) => {
    const value = taskData[key as keyof typeof taskData];
    // Keep the value if it's not empty (not null, undefined, empty string, or empty array)
    if (
      value !== null &&
      value !== undefined &&
      value !== "" &&
      !(Array.isArray(value) && value.length === 0)
    ) {
      cleanedTask[key] = value;
    }
  });

  if (cleanedTask.task_type === "custom") {
    const customConfig =
      cleanedTask.task_custom_config &&
      typeof cleanedTask.task_custom_config === "object"
        ? { ...cleanedTask.task_custom_config }
        : {};

    const requiredFields = Array.isArray(cleanedTask.required_fields)
      ? cleanedTask.required_fields
      : Array.isArray(customConfig.required_fields)
        ? customConfig.required_fields
        : [];

    cleanedTask.task_custom_config = {
      ...customConfig,
      required_fields: requiredFields,
    };
    delete cleanedTask.required_fields;
  }

  return cleanedTask;
}
