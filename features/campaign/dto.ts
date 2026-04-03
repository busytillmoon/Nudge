import { QuestDetails } from "@/lib/types";
import { TCampaign } from "./schema";

function getTaskCustomConfig(task: any) {
  if (task?.task_custom_config && typeof task.task_custom_config === "object") {
    return task.task_custom_config as Record<string, unknown>;
  }
  return {};
}

function getCustomTaskTitle(task: any) {
  const customConfig = getTaskCustomConfig(task);
  if (
    typeof customConfig.task_title === "string" &&
    customConfig.task_title.trim().length > 0
  ) {
    return customConfig.task_title;
  }
  if (typeof task?.task_title === "string" && task.task_title.trim().length > 0) {
    return task.task_title;
  }
  return undefined;
}

function getCustomTaskQuestionnaireDescription(task: any) {
  const customConfig = getTaskCustomConfig(task);
  if (
    typeof customConfig.description === "string" &&
    customConfig.description.trim().length > 0
  ) {
    return customConfig.description;
  }
  if (
    typeof task?.task_subtitle === "string" &&
    task.task_subtitle.trim().length > 0
  ) {
    return task.task_subtitle;
  }
  return undefined;
}

function getCustomRequiredFields(task: any) {
  const customConfig = getTaskCustomConfig(task);
  if (Array.isArray(customConfig.required_fields)) {
    return customConfig.required_fields;
  }
  if (Array.isArray(task?.required_fields)) {
    return task.required_fields;
  }
  return undefined;
}

function hasDmServiceAddon(addons: QuestDetails["addons"] | undefined) {
  if (!addons) return false;

  if (Array.isArray(addons)) {
    return addons.some(
      (addon) =>
        typeof addon === "string" &&
        addon.trim().toLowerCase().replace(/-/g, "_") === "dm_service"
    );
  }

  return !!addons.dm_service;
}

function toCampaignDto(quest: QuestDetails) {
  // @ts-ignore - Type mismatch: QuestDetails uses null, TCampaign schema uses undefined
  const tasks = quest.tasks.map((t) => {
    // Convert null to undefined for schema compatibility
    return {
      task_id: t.task_id,
      task_follow_handle: t.task_follow_handle,
      task_type: t.task_type,
      task_tweet_id: t.task_tweet_id,
      task_tweet_cashtag: (t.task_tweet_cashtag === null || t.task_tweet_cashtag === undefined) ? undefined : t.task_tweet_cashtag,
      task_tweet_hashtag: (t.task_tweet_hashtag === null || t.task_tweet_hashtag === undefined) ? undefined : t.task_tweet_hashtag,
      task_tweet_handle: (t.task_tweet_handle === null || t.task_tweet_handle === undefined) ? undefined : t.task_tweet_handle,
      task_tweet_website: t.task_tweet_website,
      task_join_tg: t.task_join_tg ?? undefined,
      task_join_tg_url: t.task_join_tg_url ?? undefined,
      task_count: t.task_count,
      task_description: t.task_description,
      task_image_required: t.task_image_required,
      task_title: getCustomTaskTitle(t as any),
      task_subtitle: (t as any).task_subtitle,
      required_fields: getCustomRequiredFields(t as any),
      task_custom_config: getTaskCustomConfig(t as any),
      criteria: t.criteria?.map((c) => ({
        quest_id: t.task_id,
        criteria: c.criteria,
      }))
      } as any;
    }) as any as TCampaign["tasks"];

  const kolListData: TCampaign["kolListData"] = quest.kol_data.map((handle) => ({
    name: "",
    profile_image_url: undefined,
    handle: handle,
    amount: 0
  }))

  const eligibleKolListData: TCampaign["eligibleKolListData"] = quest.eligible_kol_list?.map((handle) => ({
    name: "",
    profile_image_url: undefined,
    handle: handle,
  }))

  const min_followers = quest.criteria.find(c => c.criteria === "min_followers")?.count;
  const min_smart_followers = quest.criteria.find(c => c.criteria === "min_smart_followers")?.count;
  const is_smart_account = (quest.criteria.find(c => c.criteria === "is_smart_account")?.count ?? 0) >= 1
  const is_verified_account = (quest.criteria.find(c => c.criteria === "is_verified_account")?.count ?? 0) >= 1

  const criteria: TCampaign["criteria"] = quest.criteria
    .filter((c) => (["min_followers", "min_smart_followers"]).includes(c.criteria))
    .map(c => ({
      quest_id: c.quest_id,
      criteria: c.criteria as "min_followers" | "min_smart_followers",
    }))

  const campaign: TCampaign = {
    title: quest.title,
    blockchain: quest.chain ?? "base",
    creator_x_handle: quest.creator_x_handle,
    reward_pool: quest.reward_pool,
    total_users_to_reward: quest.total_users_to_reward,
    start_date: quest.start_date ?? new Date().toISOString(), //
    end_date: quest.end_date,
    tasks: tasks, //
    reward_system: quest.reward_system,
    kolListFile: null,
    kolListData: kolListData,
    eligibility_type: quest.kol_data.length > 0 ? "kol_list" : "filters",
    is_raffle: (quest.reward_system as string) === "raffle",

    min_followers: min_followers,
    min_smart_followers: min_smart_followers,
    is_smart_account: is_smart_account,
    is_verified_account: is_verified_account,

    eligibleKolListFile: null,
    eligibleKolListData: eligibleKolListData,
    addons: {
      dm_service: hasDmServiceAddon(quest.addons),
    },
    criteria: criteria,

  }

  return campaign;
}

function fromCampaign(campaign: TCampaign) {
  console.log("tasks", campaign.tasks)
  const payload = {
    title: campaign.title,
    reward_pool: campaign.reward_pool,
    total_users_to_reward: campaign.total_users_to_reward,
    start_date: campaign.start_date,
    end_date: campaign.end_date,
    reward_system: campaign.reward_system,
    chain: campaign.blockchain,
    eligibility_type: campaign.eligibility_type,
    eligibleKolListData: campaign.eligibleKolListData,
    tasks: campaign.tasks.map((t) => {
      const taskType = (t as { task_type?: string }).task_type;
      const questionnaireDescription = getCustomTaskQuestionnaireDescription(
        t as any,
      );

      return ({
        // task_custom_config is required by backend for custom tasks.
        id: (t as unknown as { id: string }).id,
        criteria: t.criteria,
        task_type: t.task_type,
        task_description: t.task_description ?? "",
        task_follow_handle: t.task_follow_handle ?? "",
        task_tweet_cashtag: t.task_tweet_cashtag ?? "",
        task_tweet_handle: t.task_tweet_handle ?? "",
        task_tweet_hashtag: t.task_tweet_hashtag ?? "",
        task_tweet_id: t.task_tweet_id ?? "",
        task_tweet_website: t.task_tweet_website ?? "",
        task_join_tg: t.task_join_tg ?? "",
        task_join_tg_url: t.task_join_tg_url ?? "",
        task_title: getCustomTaskTitle(t as any),
        task_subtitle: t.task_subtitle,
        task_custom_config:
          taskType === "custom"
            ? {
              ...(((t as any).task_custom_config &&
                typeof (t as any).task_custom_config === "object"
                ? (t as any).task_custom_config
                : {}) as Record<string, unknown>),
              task_title: getCustomTaskTitle(t as any) ?? "",
              description: questionnaireDescription ?? "",
              required_fields: Array.isArray(t.required_fields)
                ? t.required_fields
                : Array.isArray((t as any).task_custom_config?.required_fields)
                  ? (t as any).task_custom_config.required_fields
                  : [],
            }
            : undefined,
        required_fields:
          taskType === "custom"
            ? undefined
            : t.required_fields,
      })
    }),
    criteria: campaign.criteria,
    is_smart_account: campaign.is_smart_account,
    is_verified_account: campaign.is_verified_account,
    account_age: campaign.account_age,
    addons: campaign.addons?.dm_service ? ["dm_service"] : [],
  } as const;

  return payload;
}

export { toCampaignDto, fromCampaign }
