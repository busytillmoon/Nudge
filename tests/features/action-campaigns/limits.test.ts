import {
  formatActionLimitSummary,
  getRemainingActionsAfterExecute,
  hasActionLimit,
  hasReachedActionLimit,
} from "@/features/action-campaigns/limits";

describe("action campaign limits", () => {
  it("[action-campaigns-unlimited-limit-does-not-block] treats missing or zero max_actions_per_user as unlimited", () => {
    expect(
      hasReachedActionLimit({
        remaining_actions: 0,
        max_actions_per_user: 0,
      })
    ).toBe(false);
    expect(
      hasReachedActionLimit({
        remaining_actions: 0,
        max_actions_per_user: null,
      })
    ).toBe(false);
    expect(
      formatActionLimitSummary({
        remaining_actions: 0,
        max_actions_per_user: 0,
      })
    ).toBeNull();
    expect(
      hasActionLimit({
        remaining_actions: 0,
        max_actions_per_user: 0,
      })
    ).toBe(false);
  });

  it("[action-campaigns-unlimited-limit-keeps-remaining-open-after-execute] preserves unlimited campaigns during optimistic updates", () => {
    expect(
      getRemainingActionsAfterExecute(
        {
          remaining_actions: 0,
          max_actions_per_user: 0,
        },
        1
      )
    ).toBeNull();
  });
});
