import { describe, expect, it } from "vitest";
import { matchesCampaignActionFilter } from "@/features/campaign/action-filter";
import { Quest } from "@/lib/types";

function makeQuest(overrides: Partial<Quest> = {}): Quest {
  return {
    sharable_id: "share-id",
    id: "quest-id",
    creator_x_handle: "creator",
    title: "Quest",
    reward_pool: 100,
    total_users_to_reward: 10,
    end_date: "2026-04-01T00:00:00",
    tasks: [],
    reward_system: "first_come",
    status: "active",
    created_at: "2026-03-01T00:00:00",
    updated_at: "2026-03-01T00:00:00",
    chain: "base",
    ...overrides,
  };
}

describe("campaign action filter", () => {
  it("[campaigns-action-filter-dm-action-match] matches DM action campaigns from dm_service addon", () => {
    const quest = makeQuest({ has_dm_service_addon: true });
    expect(matchesCampaignActionFilter(quest, "dm_action")).toBe(true);
  });

  it("[campaigns-action-filter-reply-action-match] matches reply action campaigns from reply task types", () => {
    const quest = makeQuest({
      tasks: [
        {
          task_id: "t1",
          task_type: "reply",
        },
      ],
    });
    expect(matchesCampaignActionFilter(quest, "reply_action")).toBe(true);
  });

  it("[campaigns-action-filter-default-all-actions] returns true when no action filter is set", () => {
    const quest = makeQuest();
    expect(matchesCampaignActionFilter(quest, null)).toBe(true);
  });
});
