import { buildDmServiceAddonCreatePayload } from "@/features/campaign/addons/dm-service";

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
});
