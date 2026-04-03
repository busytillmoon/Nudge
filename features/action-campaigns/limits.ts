type ActionProgressLike = {
  remaining_actions?: number | null;
  max_actions_per_user?: number | null;
};

function normalizeActionCount(value: number | null | undefined) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function hasActionLimit(progress: ActionProgressLike) {
  const maxActions = normalizeActionCount(progress.max_actions_per_user);
  return maxActions != null && maxActions > 0;
}

export function hasReachedActionLimit(progress: ActionProgressLike) {
  if (!hasActionLimit(progress)) return false;
  const remainingActions = normalizeActionCount(progress.remaining_actions) ?? 0;
  return remainingActions <= 0;
}

export function formatActionLimitSummary(progress: ActionProgressLike) {
  const maxActions = normalizeActionCount(progress.max_actions_per_user);
  if (maxActions == null || maxActions <= 0) {
    return null;
  }

  const remainingActions = Math.max(
    normalizeActionCount(progress.remaining_actions) ?? 0,
    0
  );
  return `${remainingActions}/${maxActions} left`;
}

export function getRemainingActionsAfterExecute(
  progress: ActionProgressLike,
  nextCompletedActions: number
) {
  const maxActions = normalizeActionCount(progress.max_actions_per_user);
  if (maxActions == null || maxActions <= 0) {
    return null;
  }

  return Math.max(maxActions - nextCompletedActions, 0);
}
