import { Quest } from "@/lib/types";

export type CampaignActionFilter = "all" | "dm_action" | "reply_action";

const hasDmServiceAddon = (quest: Quest): boolean => {
  if (quest.has_dm_service_addon === true) return true;

  const addons = quest.addons;
  if (Array.isArray(addons)) {
    return addons.includes("dm_service");
  }

  return Boolean(addons?.dm_service);
};

const hasDmAction = (quest: Quest): boolean => {
  if (hasDmServiceAddon(quest)) return true;

  const tasks = Array.isArray(quest.tasks) ? quest.tasks : [];
  return tasks.some((task) => {
    const taskType = (task as { task_type?: string }).task_type;
    const dmTarget = (task as { task_xdm_target_handle?: unknown })
      .task_xdm_target_handle;
    return taskType === "x_dm" || Boolean(dmTarget);
  });
};

const hasReplyAction = (quest: Quest): boolean => {
  const tasks = Array.isArray(quest.tasks) ? quest.tasks : [];
  return tasks.some((task) => {
    const taskType = (task as { task_type?: string }).task_type;
    return (
      taskType === "reply" ||
      taskType === "reply_or_quote" ||
      taskType === "x_reply"
    );
  });
};

export function matchesCampaignActionFilter(
  quest: Quest,
  actionFilter: string | null | undefined,
): boolean {
  switch (actionFilter) {
    case "dm_action":
      return hasDmAction(quest);
    case "reply_action":
      return hasReplyAction(quest);
    default:
      return true;
  }
}
