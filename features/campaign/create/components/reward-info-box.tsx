import {
  ERROR_BRIEF_MIN_REWARD_PER_WINNER,
  ERROR_BRIEF_MIN_REWARD_PER_DAY_RAFFLE,
  MIN_REWARD_PER_DAY,
  validateMinPerDayRewardRaffle,
  validateMinRewardPerWinner,
  validateMinPer4HhourRewardRaffle,
  ERROR_BRIEF_MIN_REWARD_PER_4HOURS_RAFFLE,
} from "@/features/campaign/domain";
import {
  calculateTotalWithFee,
  getDynamicMinRewardPerUser,
  getRewardPerDay,
  getRewardPerHours,
  getServiceFeeLabel,
} from "@/features/campaign/helpers";
import { useIsMobile } from "@/hooks/use-mobile";
import { daysDiff, hoursDiff } from "@/lib/date.utils";
import { cn } from "@/lib/utils";
import { InfoIcon } from "@/components/icons";
import { TCampaign } from "../../schema";

function RewardInfoBox({ formValues }: { formValues: TCampaign }) {
  const isMobile = useIsMobile();

  const {
    tasks = [],
    reward_pool,
    total_users_to_reward,
    start_date,
    end_date,
  } = formValues;

  const rewardPerWinner = reward_pool / total_users_to_reward;
  const rewardPer4Hours = getRewardPerHours(formValues) * 4;
  const rewardPerDay = getRewardPerDay(formValues);

  const campaignDurationHours = hoursDiff(start_date, end_date);
  const campaignDurationDays = daysDiff(start_date, end_date);

  const hasMinRewardPer4Hours = validateMinPer4HhourRewardRaffle(formValues);
  const hasMinRewardPerDay = validateMinPerDayRewardRaffle(formValues);
  const hasMinRewardPerWinner = validateMinRewardPerWinner(formValues);

  const hasError =
    !hasMinRewardPerWinner || !hasMinRewardPer4Hours || !hasMinRewardPerDay;

  return (
    <div
      className={cn(
        `rounded-lg border p-3 bg-surface-secondary-bg border-card-border`,
        hasError && "border-red"
      )}
    >
      <div
        className={cn(
          "flex",
          isMobile ? "flex-col gap-2" : "items-center justify-between gap-4"
        )}
      >
        {/* Reward per Winner */}
        <div className="flex items-center gap-2">
          {!hasMinRewardPer4Hours ? (
            <>
              <span
                className={cn(
                  `text-sm text-secondary-text`,
                  hasError && "text-red"
                )}
              >
                Reward per 4 Hour:
              </span>
              <span
                className={cn(
                  `text-sm text-primary-text`,
                  hasError && "text-red"
                )}
              >
                $ {rewardPer4Hours.toFixed(2)}
              </span>
            </>
          ) : !hasMinRewardPerDay && hasMinRewardPerWinner ? (
            <>
              <span
                className={cn(
                  `text-sm text-secondary-text`,
                  hasError && "text-red"
                )}
              >
                Reward per Day:
              </span>
              <span
                className={cn(
                  `text-sm text-primary-text`,
                  hasError && "text-red"
                )}
              >
                $ {rewardPerDay.toFixed(2)}
              </span>
            </>
          ) : (
            <>
              <span
                className={cn(
                  "text-sm text-secondary-text",
                  hasError && "text-red"
                )}
              >
                Reward per Winner:
              </span>
              <span
                className={cn(
                  "font-bold text-base text-primary-text",
                  hasError && "text-red"
                )}
              >
                $ {rewardPerWinner.toFixed(2)}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <InfoIcon className="w-3.5 h-3.5 text-tertiary-text flex-shrink-0 stroke-current" />

          <span className="text-sm text-secondary-text">
            Total Payable:{" "}
            <span className="text-primary-text font-bold">
              ${calculateTotalWithFee(reward_pool).toFixed(2)} USDC
            </span>
            <span className="text-xs text-tertiary-text ml-1">
              (incl. {getServiceFeeLabel()} fee)
            </span>
          </span>
        </div>
      </div>

      {!hasMinRewardPerWinner ? (
        <p className="text-xs text-red mt-2">
          {ERROR_BRIEF_MIN_REWARD_PER_WINNER(tasks)}
        </p>
      ) : !hasMinRewardPer4Hours ? (
        <p className="text-xs text-red mt-2">
          {ERROR_BRIEF_MIN_REWARD_PER_4HOURS_RAFFLE(campaignDurationHours)}
        </p>
      ) : !hasMinRewardPerDay ? (
        <p className="text-xs text-red mt-2">
          {ERROR_BRIEF_MIN_REWARD_PER_DAY_RAFFLE(campaignDurationDays)}
        </p>
      ) : null}
    </div>
  );
}

export { RewardInfoBox };
