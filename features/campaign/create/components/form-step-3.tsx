import EnhancedWalletManager from "@/features/campaign/create/components/enhanced-wallet-manager";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { FormCard } from "@/features/campaign/components/form-card";
import {
  ERROR_BRIEF_MIN_REWARD_PER_DAY_RAFFLE,
  ERROR_BRIEF_MIN_REWARD_PER_4HOURS_RAFFLE,
  ERROR_BRIEF_MIN_REWARD_PER_WINNER,
  ERROR_MIN_REWARD_POOL,
  validateMinRewardPerWinner,
  validateMinRewardRaffle,
  validateMinPer4HhourRewardRaffle,
} from "@/features/campaign/domain";
import { TCampaign } from "@/features/campaign/schema";
import {
  calculateServiceFee,
  calculateTotalWithFee,
  getServiceFeeLabel,
  MIN_REWARD_POOL,
} from "@/lib/constants";
import { daysDiff, hoursDiff } from "@/lib/date.utils";
import { TASK_TYPES } from "@/lib/types";
import {
  AwardIcon,
  Eye,
  MessageSquareIcon,
  TargetIcon,
  UserCheckIcon,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useFormContext, useWatch } from "react-hook-form";
import { useState } from "react";
import { RewardSummardCard } from "./reward-summary-card";
import { TTask } from "@/features/task/domain";
import { exhaustive } from "@/lib/utils";
import {
  DEFAULT_DM_SERVICE_CAMPAIGN_CONFIG,
  getCampaignAddonsAmount,
  getDmUnitPrice,
  normalizeCampaignAddons,
  normalizeCampaignAddonsConfig,
} from "@/features/campaign/create/addons-rules";
import { CampaignUserPreviewModal } from "./campaign-user-preview-modal";

type Props = {
  isAdmin: boolean;
  setWalletBalances: (
    value: {
      usdc_balance: number;
      native_balance: number;
      chain: string;
      native_token: string;
    } | null
  ) => void;
};

type RewardKolEntry = NonNullable<TCampaign["kolListData"]>[number];
type CampaignTaskEntry = NonNullable<TCampaign["tasks"]>[number];

function Step3({ isAdmin, setWalletBalances }: Props) {
  const [userPreviewOpen, setUserPreviewOpen] = useState(false);
  const form = useFormContext<TCampaign>();
  const {
    title,
    end_date,
    reward_pool,
    reward_system,
    total_users_to_reward,
    kolListData,
    eligibility_type,
    min_followers,
    min_smart_followers,
    is_smart_account,
    is_verified_account,
    eligibleKolListData,
    tasks,
    blockchain,
    account_age,
    target_locations,
    addons,
  } = useWatch({
    control: form.control,
  });
  const selectedAddons = normalizeCampaignAddons(addons);
  const normalizedAddons = normalizeCampaignAddonsConfig(addons);
  const dmServiceCampaignConfig = {
    ...DEFAULT_DM_SERVICE_CAMPAIGN_CONFIG,
    ...(normalizedAddons.dm_service_campaign || {}),
  };
  const eligibleKolCount = eligibleKolListData?.length || 0;
  const dmAudienceKolCount =
    dmServiceCampaignConfig.eligibleKolListData?.length || 0;
  const actualRewardPool =
    reward_system === "custom"
      ? (kolListData || []).reduce(
          (sum: number, kol: RewardKolEntry) => sum + (kol.amount || 0),
          0
        )
      : (reward_pool ?? 0);
  const addonsAmount = getCampaignAddonsAmount(selectedAddons, {
    reward_system,
    eligibility_type,
    eligibleKolListData,
    is_smart_account,
    is_verified_account,
    dm_reward_per_action: selectedAddons.dm_reward_per_action,
  });
  const mainServiceFeeAmount = calculateServiceFee(actualRewardPool);
  const mainTotalPayableAmount = calculateTotalWithFee(actualRewardPool);
  const addonServiceFeeAmount = selectedAddons.dm_service
    ? calculateServiceFee(addonsAmount)
    : 0;
  const addonTotalPayableAmount = selectedAddons.dm_service
    ? calculateTotalWithFee(addonsAmount)
    : 0;
  const serviceFeeAmount = mainServiceFeeAmount + addonServiceFeeAmount;
  const totalPayableAmount = mainTotalPayableAmount + addonTotalPayableAmount;

  return (
    <>
      <CampaignUserPreviewModal
        open={userPreviewOpen}
        onOpenChange={setUserPreviewOpen}
        campaignTitle={title || "Untitled Campaign"}
        tasks={Array.isArray(tasks) ? tasks : []}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-in fade-in-0 duration-500">
        {/* Left Column: Campaign Summary */}
        <div className="lg:col-span-7 space-y-6">
          <FormCard className="p-6">
            {/* Campaign Header */}
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="text-xl font-bold text-primary-text mb-2">
                  {title}
                </h3>
                <div className="flex items-center gap-2 text-sm text-tertiary-text">
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                  <span>
                    Ends {end_date && new Date(end_date).toLocaleDateString()} at{" "}
                    {end_date &&
                      new Date(end_date).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                  </span>
                </div>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setUserPreviewOpen(true)}
                className="w-full sm:w-auto"
              >
                <Eye className="w-4 h-4 mr-1.5" />
                Preview As User
              </Button>
            </div>

          {/* Accordion for Rewards, Eligibility, and Tasks */}
          <Accordion
            type="multiple"
            defaultValue={["rewards"]}
            className="w-full"
          >
            {/* Rewards Summary Accordion */}
            <AccordionItem value="rewards" className="border-secondary-bg">
              <AccordionTrigger className="hover:no-underline py-3">
                <div className="flex items-center gap-2 text-secondary-text">
                  <AwardIcon className="w-4 h-4" />
                  <span className="font-medium">Rewards Summary</span>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-3 pb-2">
                  {/* 1x4 Grid on web (4 columns), 2x2 on mobile */}
                  <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
                    <RewardSummardCard
                      title="Distribution"
                      body={reward_system?.replace("_", " ")}
                    />

                    <RewardSummardCard
                      error={
                        reward_pool == null
                          ? "Reward Pool Amount is required"
                          : reward_pool < MIN_REWARD_POOL && !isAdmin
                          ? ERROR_MIN_REWARD_POOL()
                          : (() => {
                              const formValues = form.getValues();
                              // Check per-4-hours validation first (for raffle campaigns)
                              if (
                                reward_system === "raffle" &&
                                !validateMinPer4HhourRewardRaffle(formValues)
                              ) {
                                const { start_date, end_date } = formValues;
                                return ERROR_BRIEF_MIN_REWARD_PER_4HOURS_RAFFLE(
                                  hoursDiff(start_date, end_date)
                                );
                              }
                              // Then check per-day validation (for raffle campaigns)
                              if (
                                reward_system === "raffle" &&
                                !validateMinRewardRaffle(formValues)
                              ) {
                                const { start_date, end_date } = formValues;
                                return ERROR_BRIEF_MIN_REWARD_PER_DAY_RAFFLE(
                                  daysDiff(start_date, end_date)
                                );
                              }
                              return null;
                            })()
                      }
                      title="Reward Pool"
                      body={
                        <>
                          $
                          {(() => {
                            // For custom campaigns, calculate from KOL list
                            if (reward_system === "custom") {
                              const total = (kolListData || []).reduce(
                                (sum: number, kol: RewardKolEntry) =>
                                  sum + (kol.amount || 0),
                                0
                              );

                              return total.toFixed(2);
                            }
                            // For other campaigns, use reward_pool
                            return form.watch("reward_pool").toFixed(2);
                          })()}{" "}
                          USDC
                        </>
                      }
                    />

                    {reward_system === "first_come" ||
                    reward_system === "raffle" ? (
                      <>
                        <RewardSummardCard
                          title="Winners"
                          body={total_users_to_reward}
                        />

                        <RewardSummardCard
                          error={
                            !validateMinRewardPerWinner(form.getValues())
                              ? ERROR_BRIEF_MIN_REWARD_PER_WINNER(
                                  form.getValues("tasks")
                                )
                              : undefined
                          }
                          title="Per Winner"
                          body={
                            <>
                              $
                              {!reward_pool || !total_users_to_reward
                                ? "--"
                                : (reward_pool / total_users_to_reward).toFixed(
                                    2
                                  )}
                            </>
                          }
                        />
                      </>
                    ) : reward_system === "custom" ? (
                      <RewardSummardCard
                        title="Total Winners"
                        body={<>{kolListData?.length || 0} KOLs</>}
                      />
                    ) : null}
                  </div>

                  {/* Service Fee Display */}
                  <div className="mt-3 p-3 bg-tertiary-bg rounded-lg border border-secondary-bg">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-tertiary-text">
                        Main Campaign Service Fee ({getServiceFeeLabel()})
                      </span>
                      <span className="font-semibold text-primary-text">
                        ${mainServiceFeeAmount.toFixed(2)} USDC
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-tertiary-text">
                        Main Campaign Total
                      </span>
                      <span className="font-semibold text-primary-text">
                        ${mainTotalPayableAmount.toFixed(2)} USDC
                      </span>
                    </div>
                    {selectedAddons.dm_service && (
                      <>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-tertiary-text">
                            DM Add-on Amount
                          </span>
                          <span className="font-semibold text-primary-text">
                            ${addonsAmount.toFixed(2)} USDC
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-tertiary-text">
                            DM Add-on Service Fee ({getServiceFeeLabel()})
                          </span>
                          <span className="font-semibold text-primary-text">
                            ${addonServiceFeeAmount.toFixed(2)} USDC
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-tertiary-text">
                            DM Add-on Total
                          </span>
                          <span className="font-semibold text-primary-text">
                            ${addonTotalPayableAmount.toFixed(2)} USDC
                          </span>
                        </div>
                      </>
                    )}
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-tertiary-text">Total Service Fee</span>
                      <span className="font-semibold text-primary-text">
                        ${serviceFeeAmount.toFixed(2)} USDC
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-secondary-bg">
                      <span className="text-sm font-medium text-secondary-text">
                        Total Payable
                      </span>
                      <span className="text-base font-bold text-primary-text">
                        ${totalPayableAmount.toFixed(2)} USDC
                      </span>
                    </div>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Eligibility Accordion - For all reward systems */}
            <AccordionItem value="eligibility" className="border-secondary-bg">
              <AccordionTrigger className="hover:no-underline py-3">
                <div className="flex items-center gap-2 text-secondary-text">
                  <UserCheckIcon className="w-4 h-4" />
                  <span className="font-medium">Eligibility</span>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-2 pb-2">
                  {/* Custom campaigns - show KOL list */}
                  {reward_system === "custom" && (
                    <>
                      <p className="text-xs text-tertiary-text mb-2">
                        Specific KOLs Only (Custom Distribution)
                      </p>
                      <span className="inline-flex items-center px-2 py-1 rounded text-xs bg-primary-bg text-primary-text border border-subtle-border">
                        {kolListData?.length || 0} KOLs
                      </span>
                    </>
                  )}

                  {/* FCFS/Raffle campaigns */}
                  {(reward_system === "first_come" ||
                    reward_system === "raffle") && (
                    <>
                      <p className="text-xs text-tertiary-text mb-2">
                        {eligibility_type === "filters"
                          ? "Everyone (with filters)"
                          : "Specific KOLs Only"}
                      </p>
                      {eligibility_type === "filters" && (
                        <div className="flex flex-wrap gap-2">
                          {typeof min_followers === "number" &&
                            min_followers > 0 && (
                              <span className="inline-flex items-center px-2 py-1 rounded text-xs bg-primary-bg text-primary-text border border-subtle-border">
                                Min Followers: {min_followers}
                              </span>
                            )}
                          {typeof min_smart_followers === "number" &&
                            min_smart_followers > 0 && (
                              <span className="inline-flex items-center px-2 py-1 rounded text-xs bg-primary-bg text-primary-text border border-subtle-border">
                                Min Smart: {min_smart_followers}
                              </span>
                            )}
                          {is_smart_account && (
                            <span className="inline-flex items-center px-2 py-1 rounded text-xs bg-primary-bg text-primary-text border border-subtle-border">
                              Smart Account
                            </span>
                          )}
                          {is_verified_account && (
                            <span className="inline-flex items-center px-2 py-1 rounded text-xs bg-primary-bg text-primary-text border border-subtle-border">
                              Verified
                            </span>
                          )}
                          {account_age && account_age > 0 && (
                            <span className="inline-flex items-center px-2 py-1 rounded text-xs bg-primary-bg text-primary-text border border-subtle-border">
                              Min Account Age: {account_age} month
                              {account_age > 1 ? "s" : ""}
                            </span>
                          )}
                          {target_locations && target_locations.length > 0 && (
                            <span className="inline-flex items-center px-2 py-1 rounded text-xs bg-primary-bg text-primary-text border border-subtle-border">
                              Locations: {target_locations.join(", ")}
                            </span>
                          )}
                        </div>
                      )}

                      {eligibility_type === "kol_list" && (
                        <span className="inline-flex items-center px-2 py-1 rounded text-xs bg-primary-bg text-primary-text border border-subtle-border">
                          {eligibleKolListData?.length || 0} Eligible KOLs
                        </span>
                      )}
                    </>
                  )}
                </div>
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="addons" className="border-secondary-bg">
              <AccordionTrigger className="hover:no-underline py-3">
                <div className="flex items-center gap-2 text-secondary-text">
                  <MessageSquareIcon className="w-4 h-4" />
                  <span className="font-medium">Add-ons</span>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-2 pb-2">
                  {selectedAddons.dm_service ? (
                    <div className="rounded-md border border-subtle-border bg-primary-bg p-3">
                      <p className="text-xs font-medium text-primary-text">
                        DM Service enabled
                      </p>
                      <div className="mt-1 flex items-center justify-between text-xs text-secondary-text">
                        <span>
                          ${getDmUnitPrice(selectedAddons.dm_reward_per_action).toFixed(2)} ×{" "}
                          {selectedAddons.dm_reach_count != null
                            ? `${Math.min(selectedAddons.dm_reach_count, eligibleKolCount)} of ${eligibleKolCount} KOLs`
                            : `${eligibleKolCount} eligible KOLs`}
                        </span>
                        <span className="font-semibold text-primary-text">
                          ${addonsAmount.toFixed(2)}
                        </span>
                      </div>
                      <div className="mt-2 text-xs text-tertiary-text">
                        Audience:{" "}
                        {dmServiceCampaignConfig.eligibility_type === "kol_list"
                          ? `${dmAudienceKolCount} specific KOL${dmAudienceKolCount === 1 ? "" : "s"}`
                          : "Everyone (filters)"}
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-tertiary-text">
                      No add-ons selected.
                    </p>
                  )}
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Tasks Accordion */}
            <AccordionItem
              value="tasks"
              className="border-secondary-bg border-b-0"
            >
              <AccordionTrigger className="hover:no-underline py-3">
                <div className="flex items-center gap-2 text-secondary-text">
                  <TargetIcon className="w-4 h-4" />
                  <span className="font-medium">
                    Required Tasks ({tasks?.length || 0})
                  </span>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-2">
                  {/* <div className="flex justify-end">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setUserPreviewOpen(true)}
                      className="bg-red hover:bg-red text-white"
                    >
                      <Eye className="w-4 h-4 mr-1.5" />
                      Preview As User
                    </Button>
                  </div> */}

                  {form.watch("tasks")?.map((task: CampaignTaskEntry, index: number) => {
                    const tweetType =
                      task.task_type === "tweet" && task.task_tweet_hashtag
                        ? "hashtag"
                        : task.task_type === "tweet" && task.task_tweet_cashtag
                        ? "cashtag"
                        : task.task_type === "tweet" && task.task_tweet_handle
                        ? "handle"
                        : task.task_type === "tweet" && task.task_tweet_website
                        ? "website"
                        : task.task_type === "tweet" && task.task_image_required
                        ? "image"
                        : undefined;

                    // Build the correct task type key
                    const taskTypeKey = tweetType
                      ? `${task.task_type}_${tweetType}`
                      : task.task_type;

                    const taskInfo =
                      TASK_TYPES[taskTypeKey as keyof typeof TASK_TYPES];
                    const Icon = taskInfo?.icon || TargetIcon; // Fallback icon
                    return (
                      <div
                        key={index}
                        className="flex items-start gap-3 p-3 bg-surface-secondary-bg rounded-lg border border-secondary-bg hover:border-secondary-bg transition-colors"
                      >
                        <div className="flex-shrink-0 w-7 h-7 bg-primary-text rounded-lg flex items-center justify-center mt-0.5">
                          {Icon && (
                            <Icon className="w-3.5 h-3.5 text-primary-text" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-primary-text">
                            {taskInfo?.label || task.task_type}
                          </p>
                          <p className="text-xs text-tertiary-text mt-0.5 break-words">
                            {(() => {
                              const task_type = task.task_type as TTask["task_type"]
                              switch (task_type) {
                                case "follow":
                                  return task.task_follow_handle;

                                case "tweet": {
                                  if (task.task_image_required) {
                                    return (
                                      task.task_description || "Image Post"
                                    );
                                  }

                                  const parts = [];
                                  if (task.task_tweet_hashtag)
                                    parts.push(task.task_tweet_hashtag);
                                  if (task.task_tweet_cashtag)
                                    parts.push(task.task_tweet_cashtag);
                                  if (task.task_tweet_handle)
                                    parts.push(`@${task.task_tweet_handle}`);
                                  if (task.task_tweet_website)
                                    parts.push(task.task_tweet_website);
                                  if (task.task_count && task.task_count > 1)
                                    parts.push(`(${task.task_count}x)`);
                                  return parts.join(" ") || "Tweet";
                                }

                                case "retweet":
                                case "reply":
                                case "quote_tweet":
                                case "reply_or_quote":
                                  return task.task_tweet_id
                                    ? `Tweet ID: ${task.task_tweet_id}`
                                    : "Tweet interaction";

                                case "join_telegram_group": {
                                  const parts = [];
                                  if (task.task_join_tg_url) {
                                    parts.push(task.task_join_tg_url);
                                  }
                                  if (task.task_join_tg) {
                                    parts.push(`(ID: ${task.task_join_tg})`);
                                  }
                                  return (
                                    parts.join(" ") || "Telegram Group/Channel"
                                  );
                                }
                                case "x_dm":
                                  if (Array.isArray(task.task_xdm_target_handle)) {
                                    if (task.task_xdm_target_handle.length === 0) {
                                      return "?? DM";
                                    }
                                    const firstHandle = String(
                                      task.task_xdm_target_handle[0] || ""
                                    ).replace(/^@+/, "");
                                    const remaining =
                                      task.task_xdm_target_handle.length - 1;
                                    return remaining > 0
                                      ? `@${firstHandle} +${remaining} more`
                                      : `@${firstHandle}`;
                                  }
                                  return task.task_xdm_target_handle
                                    ? `@${String(task.task_xdm_target_handle).replace(/^@+/, "")}`
                                    : "?? DM";

                                case "custom": {
                                  const title =
                                    typeof task.task_title === "string" &&
                                    task.task_title.trim().length > 0
                                      ? task.task_title.trim()
                                      : "Custom task";
                                  const description =
                                    typeof task.task_custom_config?.description ===
                                      "string" &&
                                      task.task_custom_config.description.trim()
                                        .length > 0
                                      ? task.task_custom_config.description.trim()
                                      : typeof task.task_subtitle === "string" &&
                                          task.task_subtitle.trim().length > 0
                                        ? task.task_subtitle.trim()
                                        : "";
                                  const fieldCount = Array.isArray(
                                    task.task_custom_config?.required_fields
                                  )
                                    ? task.task_custom_config.required_fields
                                      .length
                                    : Array.isArray(task.required_fields)
                                      ? task.required_fields.length
                                      : 0;

                                  if (description) return `${title} - ${description}`;
                                  if (fieldCount > 0)
                                    return `${title} (${fieldCount} field${
                                      fieldCount > 1 ? "s" : ""
                                    })`;
                                  return title;
                                }

                                default:
                                  exhaustive(task_type)
                              }
                            })()}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
          </FormCard>
        </div>

        {/* Right Column: Wallet & Payment */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-6 space-y-6">
            <FormCard className="p-6">
              {/* Enhanced Wallet Management Section */}
              <EnhancedWalletManager
                // todo
                selectedBlockchain={blockchain!}
                rewardPool={totalPayableAmount}
                onBalancesChange={(balances) => {
                  console.log(
                    "💰 Balances received from EnhancedWalletManager:",
                    balances
                  );
                  setWalletBalances(balances);
                }}
              />
            </FormCard>
          </div>
        </div>
      </div>
    </>
  );
}

export { Step3 };
