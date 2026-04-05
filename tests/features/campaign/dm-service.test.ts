import {
  buildDmServiceAddonCreatePayload,
  buildStandaloneDmActionCreatePayload,
} from "@/features/campaign/addons/dm-service";

describe("buildDmServiceAddonCreatePayload", () => {
  it("[campaign-dm-service-omits-max-actions-limit] does not send max_actions_per_user in action config", () => {
    const payload = buildDmServiceAddonCreatePayload({
      campaign: {
        creator_x_handle: "@dopamyn",
        title: "Alpha Campaign",
        start_date: "2026-03-24T00:00:00.000Z",
        end_date: "2026-04-01T00:00:00.000Z",
        addon_campaign: {
          eligibility_type: "kol_list",
          eligibleKolListData: ["@target_one", "@target_two"],
        },
      },
      rewardPool: 25,
      selectedChain: "base",
      tokenAddress: "0x1234",
      defaultMessage: "Hello from the community.",
      submitValues: {
        addons: {
          dm_reward_per_action: 0.5,
          dm_dope_points_per_action: 10,
          dm_reach_count: 2,
        },
      },
    });

    expect(payload.action_config.action_kind).toBe("x_dm");
    expect(payload.action_config).not.toHaveProperty("max_actions_per_user");
    expect(payload.action_config.reward_timing).toBe("pending_claim");
    expect(payload.action_config.assignment_mode).toBe("exclusive_target");
  });

  it("[campaign-dm-service-standalone-onboarding-payload] builds a standalone onboarding DM campaign payload without parent-list targeting fields", () => {
    const payload = buildStandaloneDmActionCreatePayload({
      creatorXHandle: "@dopamyn",
      title: "DM outreach for @dopamyn",
      startDate: "2026-04-05T00:00:00.000Z",
      endDate: "2026-04-08T00:00:00.000Z",
      rewardPool: 50,
      selectedChain: "hedera",
      tokenAddress: "0x1234",
      defaultMessage: "Hey {{handle}}, quick intro from onboarding.",
      totalUsersToReward: 500,
    });

    expect(payload.creator_x_handle).toBe("dopamyn");
    expect(payload.parent_id).toBeNull();
    expect(payload.total_users_to_reward).toBe(500);
    expect(payload.blockchain).toBe("hedera");
    expect(payload.action_config.action_kind).toBe("x_dm");
    expect(payload.action_config.config_json.default_message).toBe(
      "Hey {{handle}}, quick intro from onboarding."
    );
    expect(payload).not.toHaveProperty("eligibleKolListData");
    expect(payload).not.toHaveProperty("action_targets");
  });
});
