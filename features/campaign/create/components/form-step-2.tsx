"use client";
import { ChainSelector } from "@/features/campaign/create/components/chain-selector";
import KolListBuilder from "@/components/KolListBuilder";
import { KolTableContent, KolTableFooter } from "@/components/KolTable";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toast } from "@/hooks/use-toast";
import { FormCard } from "@/features/campaign/components/form-card";
import {
  ERROR_MIN_REWARD_POOL,
  ERROR_MIN_REWARD_RAFFLE,
  validateMinRewardRaffle,
} from "@/features/campaign/domain";
import { getDynamicMinRewardPerUser } from "@/features/campaign/helpers";
import { type TCampaign } from "@/features/campaign/schema";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  calculateTotalWithFee,
  getServiceFeeLabel,
  MIN_REWARD_POOL,
} from "@/lib/constants";
import { isDateLessThan } from "@/lib/date.utils";
import { cn } from "@/lib/utils";
import {
  BotIcon,
  CheckCircle2Icon,
  InfoIcon,
  PencilIcon,
  UsersIcon,
} from "@/components/icons";
import Image from "next/image";
import { useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { RewardInfoBox } from "./reward-info-box";
import { useCampaignForm } from "./form";
import LocationSelector from "@/components/LocationSelector";
import { AccountAgeSelector } from "@/components/account-age-selector";
import { isCampaignAddonAvailable } from "@/features/campaign/create/addons-rules";

interface SelectedKOL {
  handle: string;
  amount: number;
}

type Props = {
  selectedChainId: string;
  setSelectedChainId: (value: string) => void;
};

function Step2({ selectedChainId, setSelectedChainId }: Props) {
  const { isUpdateAction, isTempDisabled, form } = useCampaignForm();

  const [reward_system, start_date] = useWatch({
    name: ["reward_system", "start_date"],
    control: form.control,
  });

  const [isEligibilityKolDialogOpen, setIsEligibilityKolDialogOpen] =
    useState(false);
  const [isKolDialogOpen, setIsKolDialogOpen] = useState(false);

  const hasSelectedRewardSystem = reward_system;
  const hasCampaignStarted = isDateLessThan(start_date, new Date());
  const eligibilityType = form.watch("eligibility_type") || "filters";
  const canUseDmServiceAddon = isCampaignAddonAvailable("dm_service", {
    reward_system,
    eligibility_type: eligibilityType,
    eligibleKolListData: form.watch("eligibleKolListData"),
    is_smart_account: form.watch("is_smart_account"),
    is_verified_account: form.watch("is_verified_account"),
  });

  const isMobile = useIsMobile();

  return (
    <>
      <div className="animate-in fade-in-0 duration-500">
        <style jsx>{`
          @keyframes slideInScale {
            0% {
              opacity: 0;
              transform: translateY(20px) scale(0.95);
            }
            100% {
              opacity: 1;
              transform: translateY(0) scale(1);
            }
          }

          @keyframes slideFromRight {
            0% {
              opacity: 0;
              transform: translateX(100px);
            }
            100% {
              opacity: 1;
              transform: translateX(0);
            }
          }

          @keyframes slideFromLeft {
            0% {
              opacity: 0;
              transform: translateX(-50px);
            }
            100% {
              opacity: 1;
              transform: translateX(0);
            }
          }

          @keyframes pulseGlow {
            0%,
            100% {
              box-shadow: 0 0 20px rgba(255, 128, 128, 0.2);
            }
            50% {
              box-shadow: 0 0 30px rgba(255, 128, 128, 0.4);
            }
          }

          .animate-slide-in-scale {
            animation: slideInScale 0.5s ease-out forwards;
          }

          .animate-slide-from-right {
            animation: slideFromRight 0.6s cubic-bezier(0.16, 1, 0.3, 1)
              forwards;
          }

          .animate-slide-from-left {
            animation: slideFromLeft 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          }

          .animate-pulse-glow {
            animation: pulseGlow 2s ease-in-out infinite;
          }
        `}</style>

        {/* Initial State: 3 Column Layout (Before Selection) */}
        {!hasSelectedRewardSystem && (
          <div className="space-y-8">
            <div className="text-center max-w-2xl mx-auto animate-slide-in-scale">
              <h2 className="text-2xl font-semibold text-primary-text mb-3">
                How do you want to distribute rewards?
              </h2>
              <p className="text-sm text-tertiary-text">
                Choose a distribution method that best fits your campaign goals.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto">
              {/* First Come First Serve Option */}
              <div
                onClick={() => {
                  form.setValue("reward_system", "first_come");
                }}
                className="animate-slide-in-scale"
                style={{
                  animationDelay: "0.1s",
                  opacity: 0,
                  animationFillMode: "forwards",
                }}
              >
                <FormCard className="cursor-pointer p-6 bg-secondary-bg border-neutral-border hover:border-neutral-border hover:bg-secondary-bg transition-all duration-300 hover:scale-105 hover:shadow-[0_0_20px_rgba(255,128,128,0.2)] h-full">
                  <div className="text-center space-y-4">
                    <div className="w-16 h-16 mx-auto rounded-full bg-primary-bg flex items-center justify-center">
                      <svg
                        className="w-8 h-8 text-primary-text"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M13 10V3L4 14h7v7l9-11h-7z"
                        />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-primary-text mb-2">
                        First Come First Serve
                      </h3>
                      <p className="text-sm text-tertiary-text">
                        Rewards are given to the first eligible participants who
                        complete the campaign.
                      </p>
                    </div>
                  </div>
                </FormCard>
              </div>

              {/* Raffle Option */}
              <div
                onClick={() => {
                  form.setValue("reward_system", "raffle");
                }}
                className="animate-slide-in-scale"
                style={{
                  animationDelay: "0.2s",
                  opacity: 0,
                  animationFillMode: "forwards",
                }}
              >
                <FormCard className="cursor-pointer p-6 bg-secondary-bg border-neutral-border hover:border-neutral-border hover:bg-secondary-bg transition-all duration-300 hover:scale-105 hover:shadow-[0_0_20px_rgba(255,128,128,0.2)] h-full">
                  <div className="text-center space-y-4">
                    <div className="w-16 h-16 mx-auto rounded-full bg-primary-bg flex items-center justify-center">
                      <svg
                        className="w-8 h-8 text-primary-text"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"
                        />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-primary-text mb-2">
                        Raffle
                      </h3>
                      <p className="text-sm text-tertiary-text">
                        Winners are randomly selected from all eligible
                        participants after the campaign ends.
                      </p>
                    </div>
                  </div>
                </FormCard>
              </div>

              {/* Custom/Targeted Option */}
              <div
                onClick={() => {
                  form.setValue("reward_system", "custom");
                  form.setValue("reward_pool", 0);
                  form.setValue("total_users_to_reward", 0);
                }}
                className="animate-slide-in-scale"
                style={{
                  animationDelay: "0.3s",
                  opacity: 0,
                  animationFillMode: "forwards",
                }}
              >
                <FormCard className="cursor-pointer p-6 bg-secondary-bg border-neutral-border hover:border-neutral-border hover:bg-secondary-bg transition-all duration-300 hover:scale-105 hover:shadow-[0_0_20px_rgba(255,128,128,0.2)] h-full">
                  <div className="text-center space-y-4">
                    <div className="w-16 h-16 mx-auto rounded-full bg-primary-bg flex items-center justify-center">
                      <svg
                        className="w-8 h-8 text-primary-text"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                        />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-primary-text mb-2">
                        Customized Rewards
                      </h3>
                      <p className="text-sm text-tertiary-text">
                        Manually select specific creators and assign them custom
                        reward amounts.
                      </p>
                    </div>
                  </div>
                </FormCard>
              </div>
            </div>
          </div>
        )}

        {/* After Selection: Sidebar Layout */}
        {hasSelectedRewardSystem && (
          <div
            className={cn(
              "grid grid-cols-12 gap-8",
              isMobile ? "grid-cols-1" : "grid-cols-12"
            )}
          >
            {/* Left Sidebar: Compact Selection */}
            {!isUpdateAction && (
              <div
                style={{
                  gridColumn: isMobile ? "span 1 / span 1" : "span 4 /span 4",
                }}
                className="space-y-6 animate-slide-from-left"
              >
                <div>
                  <h2 className="text-xl font-semibold text-primary-text mb-2">
                    Distribution Method
                  </h2>
                  <p className="text-sm text-tertiary-text">
                    You can switch methods anytime.
                  </p>
                </div>

                <div className="space-y-3">
                  {/* First Come First Serve - Compact */}
                  <div
                    onClick={() => {
                      form.setValue("reward_system", "first_come");
                    }}
                    className={`cursor-pointer p-4 rounded-xl border transition-all duration-200 ${
                      form.watch("reward_system") === "first_come"
                        ? "bg-secondary-bg border-red shadow-[0_0_15px_rgba(255,128,128,0.15)]"
                        : "bg-primary-bg border-neutral-border hover:border-neutral-border hover:bg-secondary-bg"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`mt-1 w-5 h-5 rounded-full border flex items-center justify-center flex-shrink-0 ${
                          form.watch("reward_system") === "first_come"
                            ? "border-neutral-border"
                            : "border-neutral-border"
                        }`}
                      >
                        {form.watch("reward_system") === "first_come" && (
                          <div className="w-2.5 h-2.5 rounded-full bg-red" />
                        )}
                      </div>
                      <div>
                        <h3 className="font-medium text-primary-text">
                          First Come First Serve
                        </h3>
                        <p
                          className={`text-tertiary-text mt-1 text-xs md:text-sm`}
                        >
                          Rewards are given to the first eligible participants
                          who complete the campaign.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Raffle - Compact */}
                  <div
                    onClick={() => {
                      form.setValue("reward_system", "raffle");
                    }}
                    className={`cursor-pointer p-4 rounded-xl border transition-all duration-200 ${
                      form.watch("reward_system") === "raffle"
                        ? "bg-secondary-bg border-red shadow-[0_0_15px_rgba(255,128,128,0.15)]"
                        : "bg-primary-bg border-neutral-border hover:border-neutral-border hover:bg-secondary-bg"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`mt-1 w-5 h-5 rounded-full border flex items-center justify-center flex-shrink-0 ${
                          form.watch("reward_system") === "raffle"
                            ? "border-neutral-border"
                            : "border-neutral-border"
                        }`}
                      >
                        {form.watch("reward_system") === "raffle" && (
                          <div className="w-2.5 h-2.5 rounded-full bg-red" />
                        )}
                      </div>
                      <div>
                        <h3 className="font-medium text-primary-text">
                          Raffle
                        </h3>
                        <p
                          className={`text-tertiary-text mt-1 text-xs md:text-sm`}
                        >
                          Winners are randomly selected from all eligible
                          participants after the campaign ends.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Custom/Targeted - Compact */}
                  <div
                    onClick={() => {
                      form.setValue("reward_system", "custom");
                      form.setValue("reward_pool", 0);
                      form.setValue("total_users_to_reward", 0);
                    }}
                    className={`cursor-pointer p-4 rounded-xl border transition-all duration-200 ${
                      form.watch("reward_system") === "custom"
                        ? "bg-secondary-bg border-red shadow-[0_0_15px_rgba(255,128,128,0.15)]"
                        : "bg-primary-bg border-neutral-border hover:border-neutral-border hover:bg-secondary-bg"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`mt-1 w-5 h-5 rounded-full border flex items-center justify-center flex-shrink-0 ${
                          form.watch("reward_system") === "custom"
                            ? "border-neutral-border"
                            : "border-neutral-border"
                        }`}
                      >
                        {form.watch("reward_system") === "custom" && (
                          <div className="w-2.5 h-2.5 rounded-full bg-red" />
                        )}
                      </div>
                      <div>
                        <h3 className="font-medium text-primary-text">
                          Customized Rewards
                        </h3>
                        <p
                          className={`text-tertiary-text mt-1 text-xs md:text-sm`}
                        >
                          Manually select specific creators and assign them
                          custom reward amounts.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Right Column: Configuration Panel */}
            <div
              style={{
                gridColumn: isMobile
                  ? "span 1 / span 1"
                  : isUpdateAction
                  ? "2 / span 10"
                  : "span 8 / span 8",
              }}
              className={cn("animate-slide-from-right")}
            >
              <FormCard className="p-6 bg-gradient-to-br from-primary-bg via-primary-bg to-secondary-bg h-full border-neutral-border animate-pulse-glow">
                <h3 className="text-lg font-semibold mb-6 text-primary-text flex items-center gap-2">
                  {form.watch("reward_system") === "first_come" &&
                    "Configure First Come First Serve"}
                  {form.watch("reward_system") === "raffle" &&
                    "Configure Raffle"}
                  {form.watch("reward_system") === "custom" &&
                    "Configure Custom Distribution"}
                </h3>

                {(form.watch("reward_system") === "first_come" ||
                  form.watch("reward_system") === "raffle") && (
                  <div className="space-y-6">
                    {/* Blockchain and Token Selection Row */}
                    <div
                      className={`grid gap-4 mb-6 grid-cols-1 md:grid-cols-2`}
                    >
                      {/* Blockchain Selection */}
                      <ChainSelector
                        disabled={isUpdateAction}
                        selectedChainId={selectedChainId}
                        onChainChange={(chainId) => {
                          console.log('onChainChange',chainId)
                          setSelectedChainId(chainId);
                          // Update form blockchain value based on selected chain
                          if (chainId.includes("base")) {
                            form.setValue("blockchain", "base");
                          } else if (chainId.includes("solana")) {
                            form.setValue("blockchain", "solana");
                          } else { form.setValue("blockchain",  chainId )}
                        }}
                      />

                      {/* Token Selection (Read-only for now) */}
                      <div>
                        <FormLabel className="text-tertiary-text mb-1 block text-sm">
                          Token
                        </FormLabel>
                        <div className="px-3 py-2 rounded-lg border border-neutral-border bg-surface-secondary-bg text-sm h-9 flex items-center mt-1">
                          <div className="flex items-center gap-2">
                            <Image
                              src="/usdc.svg"
                              alt="USDC"
                              width={16}
                              height={16}
                              className="flex-shrink-0"
                            />
                            <span className="text-primary-text font-medium text-sm">
                              USDC
                            </span>
                            <span className="text-tertiary-text text-xs ml-auto">
                              Default
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Reward Pool and Winners Row */}
                    <div className={`grid gap-4 grid-cols-1 md:grid-cols-2`}>
                      <FormField
                        control={form.control}
                        name="reward_pool"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-secondary-text text-sm font-medium">
                              Reward Pool Size (USDC)
                            </FormLabel>
                            <FormControl>
                              <div className="relative">
                                <Input
                                  type="number"
                                  placeholder="e.g. 10000"
                                  disabled={isUpdateAction}
                                  value={field.value === 0 ? "" : field.value}
                                  onChange={(e) => {
                                    const value = e.target.value;
                                    const numValue =
                                      value === "" ? 0 : parseFloat(value) || 0;
                                    field.onChange(numValue);
                                  }}
                                  min={1}
                                  step={1}
                                  className={`h-10 bg-surface-secondary-bg border-subtle-border focus:border-red transition-all placeholder:text-secondary-text ${
                                    field.value < MIN_REWARD_POOL
                                      ? "border-red-text focus:border-red-text focus:ring-red-text"
                                      : ""
                                  }`}
                                />
                                {field.value > 0 &&
                                field.value < MIN_REWARD_POOL ? (
                                  <div className="absolute -bottom-5 left-0 text-xs text-red-text">
                                    {ERROR_MIN_REWARD_POOL()}
                                  </div>
                                ) : field.value <= 0 ? (
                                  <div className="absolute -bottom-5 left-0 text-xs text-red-text">
                                    Amount required
                                  </div>
                                ) : validateMinRewardRaffle(
                                    form.getValues()
                                  ) === false ? (
                                  <div className="absolute -bottom-5 left-0 text-xs text-red-text">
                                    {ERROR_MIN_REWARD_RAFFLE}
                                  </div>
                                ) : null}
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <NumWinnerField />
                    </div>

                    {form.watch("reward_pool") > 0 &&
                      form.watch("total_users_to_reward") > 0 && (
                        <RewardInfoBox formValues={form.getValues()} />
                      )}

                    {/* Filters / Eligibility Section (Only for FCFS/Raffle) */}
                    <div className="pt-4 border-t border-subtle-border">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                        <h4 className="text-sm font-semibold text-primary-text">
                          Eligibility
                        </h4>

                        {/* Main Toggle for Eligibility Type */}
                        <div className="inline-flex min-w-fit bg-transparent border-b border-subtle-border self-start sm:self-auto">
                          <FiltersTabButton eligibility="filters">
                            Everyone (Filters)
                          </FiltersTabButton>

                          <FiltersTabButton eligibility="kol_list">
                            Specific KOLs
                          </FiltersTabButton>
                        </div>
                      </div>

                      <div className="space-y-4">
                        {/* Option A: Filters (Only show if eligibility_type is filters) */}
                        {form.watch("eligibility_type") === "filters" && (
                          <div className="space-y-4 animate-in fade-in-0 slide-in-from-top-2 duration-200">
                            {!canUseDmServiceAddon && (
                              <Alert className="border-subtle-border bg-surface-secondary-bg p-3">
                                <InfoIcon className="h-4 w-4 text-tertiary-text" />
                                <AlertDescription className="text-xs text-tertiary-text">
                                  Add-ons (DM service) are currently available
                                  only for campaigns with an Eligible KOL list.
                                </AlertDescription>
                              </Alert>
                            )}
                            <div className="flex items-center gap-4">
                              <label
                                htmlFor="minFollowers"
                                className="flex-grow text-sm font-medium text-secondary-text"
                              >
                                Minimum 𝕏 Account Followers
                              </label>
                              <input
                                disabled={isTempDisabled}
                                type="number"
                                id="minFollowers"
                                placeholder="e.g. 100"
                                min="0"
                                value={form.watch("min_followers") || ""}
                                onChange={(e) =>
                                  form.setValue(
                                    "min_followers",
                                    parseInt(e.target.value) || 0
                                  )
                                }
                                className={cn(
                                  "w-32 h-9 px-3 text-sm bg-surface-secondary-bg border-subtle-border rounded-lg focus:border-red focus:outline-none transition-all",
                                  "disabled:cursor-not-allowed"
                                )}
                              />
                            </div>
                            <div className="flex items-center gap-4">
                              <label
                                htmlFor="minSmartFollowers"
                                className="flex-grow text-sm font-medium text-secondary-text"
                              >
                                Minimum Smart Followers
                              </label>
                              <input
                                disabled={isTempDisabled}
                                type="number"
                                id="minSmartFollowers"
                                placeholder="e.g. 50"
                                min="0"
                                value={form.watch("min_smart_followers") || ""}
                                onChange={(e) =>
                                  form.setValue(
                                    "min_smart_followers",
                                    parseInt(e.target.value) || 0
                                  )
                                }
                                className={cn(
                                  "w-32 h-9 px-3 text-sm bg-surface-secondary-bg border-subtle-border rounded-lg focus:border-red focus:outline-none transition-all ",
                                  "disabled:cursor-not-allowed"
                                )}
                              />
                            </div>

                            {/* Location Targeting */}
                            <div className="space-y-2">
                              <label
                                htmlFor="targetLocations"
                                className="text-sm font-medium text-secondary-text"
                              >
                                Target Locations (Optional)
                              </label>
                              <LocationSelector
                                locations={form.watch("target_locations") || []}
                                onChange={(locations) =>
                                  form.setValue("target_locations", locations)
                                }
                                placeholder="Search and select locations"
                                maxLocations={10}
                              />
                              <p className="text-xs text-tertiary-text">
                                Campaign will only be available to users from
                                selected locations
                              </p>
                            </div>

                            {/* Account Age Targeting */}
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <label
                                  htmlFor="accountAge"
                                  className="text-sm font-medium text-secondary-text"
                                >
                                  Minimum Account Age (in months)
                                </label>
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <button
                                        type="button"
                                        className="text-tertiary-text hover:text-secondary-text transition-colors"
                                      >
                                        <InfoIcon className="w-4 h-4" />
                                      </button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      <p className="max-w-xs">
                                        Only accounts older than the specified
                                        age will be eligible
                                      </p>
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              </div>
                              <AccountAgeSelector
                                ageInMonths={form.watch("account_age")}
                                onChange={(age) =>
                                  form.setValue("account_age", age)
                                }
                                placeholder="e.g. 6"
                              />
                            </div>
                            {/* Location Targeting */}
                            {/* {(() => {
                              const targetLocations =
                                form.watch("target_locations");
                              return (
                                targetLocations &&
                                Array.isArray(targetLocations) &&
                                targetLocations.length > 0 && (
                                  <div className="flex flex-wrap gap-2 w-full mt-2">
                                    <span className="text-xs text-tertiary-text w-full">
                                      Locations:
                                    </span>
                                    {targetLocations
                                      .slice(0, 5)
                                      .map((location, index) => (
                                        <span
                                          key={index}
                                          className="inline-flex items-center px-2 py-1 rounded text-xs bg-[#FF8C69]/20 text-[#FF8C69] border border-[#FF8C69]/40"
                                        >
                                          {location}
                                        </span>
                                      ))}
                                    {targetLocations.length > 5 && (
                                      <span className="inline-flex items-center px-2 py-1 rounded text-xs bg-[#FF8C69]/20 text-[#FF8C69] border border-[#FF8C69]/40">
                                        +{targetLocations.length - 5} more
                                      </span>
                                    )}
                                  </div>
                                )
                              );
                            })()} */}
                            {/* Other Filters */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div className="flex items-center gap-3 p-3 rounded-lg border border-subtle-border bg-secondary-bg">
                                <BotIcon className="w-5 h-5 text-tertiary-text" />
                                <label
                                  htmlFor="isSmartAccount"
                                  className="flex-grow text-sm font-medium text-secondary-text"
                                >
                                  Smart Account Only
                                </label>
                                <Switch
                                  disabled={isTempDisabled}
                                  id="isSmartAccount"
                                  checked={
                                    form.watch("is_smart_account") || false
                                  }
                                  onCheckedChange={(checked) =>
                                    form.setValue("is_smart_account", !!checked)
                                  }
                                  // className="data-[state=checked]:bg-red data-[state=unchecked]:bg-tertiary-bg data-[state=unchecked]:border-neutral-border border-2 hover:data-[state=unchecked]:bg-surface-secondary-bg transition-all duration-200"
                                />
                              </div>
                              <div className="flex items-center gap-3 p-3 rounded-lg border border-subtle-border bg-secondary-bg">
                                <CheckCircle2Icon className="w-5 h-5 text-tertiary-text" />
                                <label
                                  htmlFor="isVerifiedAccount"
                                  className="flex-grow text-sm font-medium text-secondary-text"
                                >
                                  Verified Account Only
                                </label>
                                <Switch
                                  disabled={isTempDisabled}
                                  id="isVerifiedAccount"
                                  checked={
                                    form.watch("is_verified_account") || false
                                  }
                                  onCheckedChange={(checked) =>
                                    form.setValue(
                                      "is_verified_account",
                                      !!checked
                                    )
                                  }
                                  // className="data-[state=checked]:bg-red data-[state=unchecked]:bg-tertiary-bg data-[state=unchecked]:border-neutral-border border-2 hover:data-[state=unchecked]:bg-surface-secondary-bg transition-all duration-200"
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Option B: KOL List (Only show if eligibility_type is kol_list) */}
                        {form.watch("eligibility_type") === "kol_list" && (
                          <div className="space-y-4 animate-in fade-in-0 slide-in-from-top-2 duration-200">
                            {/* KOL List Table */}
                            {form.watch("eligibleKolListData") &&
                            (form.watch("eligibleKolListData")?.length || 0) >
                              0 ? (
                              <>
                                <div className="mb-4 flex items-center justify-between">
                                  <div>
                                    <h4 className="text-sm font-medium text-secondary-text mb-1">
                                      Eligible KOLs
                                    </h4>
                                    <p className="text-xs text-tertiary-text">
                                      Manage your eligible KOL list
                                    </p>
                                  </div>
                                  <Button
                                    type="button"
                                    onClick={() =>
                                      setIsEligibilityKolDialogOpen(true)
                                    }
                                    variant="outline"
                                    
                                    className="border-neutral-border text-primary-text hover:bg-primary-bg flex items-center gap-2"
                                    disabled={isTempDisabled}
                                  >
                                    <PencilIcon className="w-4 h-4" />
                                    Edit List
                                  </Button>
                                </div>
                                <KolTableContent>
                                  <table className="w-full">
                                    <thead className="bg-surface-secondary-bg sticky top-0">
                                      <tr>
                                        <th className="px-4 py-2 text-left text-xs font-medium text-tertiary-text">
                                          Handle
                                        </th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-dark-secondary">
                                      {form
                                        .watch("eligibleKolListData")
                                        ?.map((item: any, index: number) => {
                                          const rawHandle =
                                            typeof item === "string"
                                              ? item
                                              : item.handle;
                                          const displayHandle = (
                                            rawHandle || ""
                                          )
                                            .replace(/^@+/, "")
                                            .trim();
                                          const profileImageUrl =
                                            typeof item === "string"
                                              ? null
                                              : item.profile_image_url;
                                          return (
                                            <tr
                                              key={index}
                                              className="hover:bg-tertiary-bg"
                                            >
                                              <td className="px-4 py-2 text-sm font-medium text-secondary-text">
                                                <div className="flex items-center gap-2">
                                                  {profileImageUrl &&
                                                  profileImageUrl.trim() ? (
                                                    <img
                                                      src={profileImageUrl}
                                                      alt={displayHandle}
                                                      className="w-6 h-6 rounded-full object-cover"
                                                      onError={(e) => {
                                                        e.currentTarget.src =
                                                          "/placeholder.svg?height=24&width=24";
                                                      }}
                                                    />
                                                  ) : (
                                                    <div className="w-6 h-6 rounded-full bg-tertiary-bg flex items-center justify-center text-xs text-tertiary-text">
                                                      {displayHandle
                                                        ? displayHandle
                                                            .charAt(0)
                                                            .toUpperCase()
                                                        : "@"}
                                                    </div>
                                                  )}
                                                  <span>
                                                    {displayHandle
                                                      ? `@${displayHandle}`
                                                      : rawHandle || ""}
                                                  </span>
                                                </div>
                                              </td>
                                            </tr>
                                          );
                                        })}
                                    </tbody>
                                  </table>
                                </KolTableContent>
                                <KolTableFooter>
                                  <div className="flex justify-between items-center">
                                    <span className="text-sm text-tertiary-text">
                                      {form.watch("eligibleKolListData")
                                        ?.length || 0}{" "}
                                      Eligible KOLs
                                    </span>
                                  </div>
                                </KolTableFooter>
                              </>
                            ) : (
                              <div className="p-8 text-center bg-surface-secondary-bg rounded-lg border border-neutral-border">
                                <UsersIcon className="w-12 h-12 mx-auto mb-3 opacity-30 text-tertiary-text" />
                                <p className="text-sm text-tertiary-text mb-4">
                                  No eligible KOLs added yet
                                </p>
                                <Button
                                  type="button"
                                  size={"sm"}
                                  onClick={() =>
                                    setIsEligibilityKolDialogOpen(true)
                                  }
                                >
                                  <UsersIcon className="w-4 h-4 mr-2" />
                                  Add KOLs
                                </Button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {form.watch("reward_system") === "custom" && (
                  <div className="space-y-6">
                    {/* Blockchain and Token Selection Row */}
                    <div
                      className={`grid gap-4 mb-6 grid-cols-1 md:grid-cols-2`}
                    >
                      <ChainSelector
                        selectedChainId={selectedChainId}
                        onChainChange={(chainId) => {
                          console.log('onchainchange',chainId)
                          setSelectedChainId(chainId);
                          if (chainId.includes("base")) {
                            form.setValue("blockchain", "base");
                          } else if (chainId.includes("solana")) {
                            form.setValue("blockchain", "solana");
                          }
                        }}
                      />
                      <div>
                        <FormLabel className="text-tertiary-text mb-1 block text-sm">
                          Token
                        </FormLabel>
                        <div className="px-3 py-2 rounded-lg border border-neutral-border bg-surface-secondary-bg text-sm h-9 flex items-center">
                          <div className="flex items-center gap-2">
                            <Image
                              src="/usdc.svg"
                              alt="USDC"
                              width={16}
                              height={16}
                              className="flex-shrink-0"
                            />
                            <span className="text-primary-text font-medium text-sm">
                              USDC
                            </span>
                            <span className="text-tertiary-text text-xs ml-auto">
                              Default
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* KOL List Management */}
                    <div>
                      <div className="mb-4 flex items-center justify-between">
                        <div>
                          <h4 className="text-sm font-medium text-secondary-text mb-1">
                            KOL List Details
                          </h4>
                          <p className="text-xs text-tertiary-text">
                            Manage your selected KOLs and their reward amounts
                          </p>
                        </div>
                        {form.watch("kolListData") &&
                          (form.watch("kolListData")?.length || 0) > 0 && (
                            <Button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                setIsKolDialogOpen(true);
                              }}
                              variant="outline"
                              
                              className="border-neutral-border text-primary-text hover:bg-primary-bg flex items-center gap-2"
                            >
                              <PencilIcon className="w-4 h-4" />
                              Edit List
                            </Button>
                          )}
                      </div>

                      {/* Read-Only KOL Preview Table */}
                      {form.watch("kolListData") &&
                      (form.watch("kolListData")?.length || 0) > 0 ? (
                        <KolTableContent>
                          <table className="w-full">
                            <thead className="bg-surface-secondary-bg sticky top-0">
                              <tr>
                                <th className="px-4 py-2 text-left text-xs font-medium text-tertiary-text">
                                  Handle
                                </th>
                                <th className="px-4 py-2 text-right text-xs font-medium text-tertiary-text">
                                  Amount (USDC)
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-dark-secondary">
                              {form
                                .watch("kolListData")
                                ?.map((kol: any, index: number) => (
                                  <tr
                                    key={index}
                                    className="hover:bg-tertiary-bg"
                                  >
                                    <td className="px-4 py-2 text-sm font-medium text-secondary-text">
                                      <div className="flex items-center gap-2">
                                        {kol.profile_image_url ? (
                                          <img
                                            src={kol.profile_image_url}
                                            alt={kol.handle}
                                            className="w-6 h-6 rounded-full"
                                            onError={(e) => {
                                              e.currentTarget.src =
                                                "/placeholder.svg?height=24&width=24";
                                            }}
                                          />
                                        ) : (
                                          <div className="w-6 h-6 rounded-full bg-tertiary-bg flex items-center justify-center text-xs text-tertiary-text">
                                            {kol.handle.charAt(0).toUpperCase()}
                                          </div>
                                        )}
                                        <span>@{kol.handle}</span>
                                      </div>
                                    </td>
                                    <td className="px-4 py-2 text-sm text-primary-text text-right font-semibold">
                                      ${kol.amount.toFixed(2)}
                                    </td>
                                  </tr>
                                ))}
                            </tbody>
                          </table>
                        </KolTableContent>
                      ) : (
                        <div className="p-8 text-center bg-surface-secondary-bg rounded-lg border border-neutral-border">
                          <UsersIcon className="w-12 h-12 mx-auto mb-3 opacity-30 text-tertiary-text" />
                          <p className="text-sm text-tertiary-text mb-4">
                            No KOLs added yet
                          </p>
                          <Button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              setIsKolDialogOpen(true);
                            }}
                            className="bg-primary-bg hover:bg-primary-bg text-dark-primary"
                          >
                            <UsersIcon className="w-4 h-4 mr-2" />
                            Add KOLs
                          </Button>
                        </div>
                      )}
                      {form.watch("kolListData") &&
                        (form.watch("kolListData")?.length || 0) > 0 && (
                          <KolTableFooter>
                            <div
                              className={`flex flex-col gap-3 md:justify-between md:items-center`}
                            >
                              <div className="flex items-center gap-4 flex-wrap">
                                <span className="text-sm text-tertiary-text">
                                  Total Pool:{" "}
                                  <span className="text-primary-text font-bold">
                                    $
                                    {(() => {
                                      const kolListData =
                                        form.watch("kolListData") || [];
                                      const total = kolListData.reduce(
                                        (sum: number, kol: any) =>
                                          sum + (kol.amount || 0),
                                        0
                                      );
                                      return total.toFixed(2);
                                    })()}
                                  </span>
                                </span>
                                <span className="text-sm text-tertiary-text">
                                  {form.watch("kolListData")?.length || 0} KOLs
                                </span>
                                {/* Service Fee Info for Custom Distribution */}
                                {(() => {
                                  const kolListData =
                                    form.watch("kolListData") || [];
                                  const totalPool = kolListData.reduce(
                                    (sum: number, kol: any) =>
                                      sum + (kol.amount || 0),
                                    0
                                  );
                                  if (totalPool > 0) {
                                    return (
                                      <div className="flex items-center gap-2">
                                        <svg
                                          className="w-4 h-4 text-tertiary-text flex-shrink-0"
                                          fill="none"
                                          stroke="currentColor"
                                          viewBox="0 0 24 24"
                                        >
                                          <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                          />
                                        </svg>
                                        <span className="text-sm text-secondary-text">
                                          Total Payable:{" "}
                                          <span className="text-primary-text font-bold">
                                            $
                                            {calculateTotalWithFee(
                                              totalPool
                                            ).toFixed(2)}{" "}
                                            USDC
                                          </span>
                                          <span className="text-xs text-tertiary-text ml-1">
                                            (incl. {getServiceFeeLabel()} fee)
                                          </span>
                                        </span>
                                      </div>
                                    );
                                  }
                                  return null;
                                })()}
                              </div>
                            </div>
                          </KolTableFooter>
                        )}

                      {(() => {
                        const kolListData = form.watch("kolListData") || [];
                        const tasks = form.watch("tasks") || [];
                        const minPerUser = getDynamicMinRewardPerUser(
                          tasks.length
                        );
                        const invalidKols = kolListData.filter(
                          (kol: any) =>
                            kol.amount > 0 && kol.amount < minPerUser
                        );
                        if (invalidKols.length > 0) {
                          return (
                            <Alert className="border-red-text bg-red-text">
                              <AlertDescription className="text-red-text text-sm">
                                ⚠️ {invalidKols.length} user(s) have rewards
                                below ${minPerUser.toFixed(2)} per user based on{" "}
                                {tasks.length} task
                                {tasks.length === 1 ? "" : "s"} (min $0.2 per
                                user and $0.1 per task).
                              </AlertDescription>
                            </Alert>
                          );
                        }
                        return null;
                      })()}
                    </div>
                  </div>
                )}
              </FormCard>
            </div>
          </div>
        )}
      </div>

      {/* Create Eligibility KOL List Dialog */}
      <Dialog
        open={isEligibilityKolDialogOpen}
        onOpenChange={setIsEligibilityKolDialogOpen}
      >
        <DialogContent
          className="w-[95vw] p-6 max-w-6xl max-h-[85vh] bg-primary-bg border border-subtle-border rounded-2xl shadow-2xl backdrop-blur-sm overflow-y-auto"
          onEscapeKeyDown={(e) => e.preventDefault()}
          onPointerDownOutside={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>Manage Eligible KOL List</DialogTitle>
          </DialogHeader>

          <KolListBuilder
            isUpdateAction={isUpdateAction}
            hasCampaignStarted={hasCampaignStarted}
            mode="eligibility"
            existingList={form.watch("eligibleKolListData") || []}
            onApply={(kols) => {
              // Update form with selected KOLs for eligibility
              // kols can be objects (with profile_image_url) or strings (legacy)
              form.setValue("eligibleKolListData", kols);

              toast({
                title: "Eligibility KOL List Updated",
                description: `Successfully updated eligible KOL list with ${kols.length} KOLs`,
              });

              // Close dialog and reset state
              setIsEligibilityKolDialogOpen(false);
            }}
            onClose={() => setIsEligibilityKolDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Create KOL List Dialog - Only for Custom Distribution Rewards */}
      <Dialog open={isKolDialogOpen} onOpenChange={setIsKolDialogOpen}>
        <DialogContent
          className="w-[95vw] bg-primary-bg border border-subtle-border rounded-2xl shadow-2xl backdrop-blur-sm max-w-6xl max-h-[85vh] overflow-y-auto"
          onEscapeKeyDown={(e) => e.preventDefault()}
          onPointerDownOutside={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>Create Your KOL List</DialogTitle>
          </DialogHeader>

          <KolListBuilder
            mode="rewards"
            existingList={form.watch("kolListData") || []}
            onApply={(kols) => {
              // Update form with selected KOLs for rewards
              const selectedKols = kols as SelectedKOL[];
              // Sum up the amounts (amounts are in USDC units)
              const totalAmount = selectedKols.reduce(
                (sum, kol) => sum + kol.amount, // Keep in USDC units
                0
              );
              form.setValue("kolListData", selectedKols);
              form.setValue("total_users_to_reward", selectedKols.length);
              form.setValue("reward_pool", totalAmount);

              toast({
                title: "KOL List Updated",
                description: `Successfully updated KOL list with ${
                  selectedKols.length
                } KOLs and total reward pool of $${totalAmount.toFixed(2)}`,
              });

              // Close dialog and reset state
              setIsKolDialogOpen(false);
            }}
            onClose={() => setIsKolDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

function NumWinnerField({ isUpdateAction }: { isUpdateAction?: boolean }) {
  const form = useFormContext<TCampaign>();

  const [reward_system, start_date] = useWatch({
    name: ["reward_system", "start_date"],
    control: form.control,
  });

  const hasCampaignStarted = isDateLessThan(start_date, new Date());

  const canEdit = (() => {
    if (isUpdateAction && hasCampaignStarted && reward_system === "first_come")
      return false;

    return true;
  })();

  return (
    <FormField
      control={form.control}
      name="total_users_to_reward"
      render={({ field }) => (
        <FormItem>
          <FormLabel className="text-secondary-text text-sm font-medium">
            Total Number of Winners
          </FormLabel>
          <FormControl>
            <Input
              className="h-10 bg-surface-secondary-bg border-subtle-border focus:border-[#FF8080] transition-all placeholder:text-secondary-text"
              type="number"
              placeholder="e.g. 500"
              value={field.value === 0 ? "" : field.value}
              onChange={(e) => {
                const value = e.target.value;
                const numValue = value === "" ? 0 : parseInt(value) || 0;
                field.onChange(numValue);
              }}
              min={1}
              disabled={!canEdit}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

type FiltersTabButtonProps = {
  eligibility: "filters" | "kol_list";
  children: React.ReactNode;
};

// Button to switch to "filters" eligibility type
function FiltersTabButton({ eligibility, children }: FiltersTabButtonProps) {
  const { isUpdateAction, isTempDisabled, form } = useCampaignForm();

  const [eligibility_type, start_date] = useWatch({
    name: ["eligibility_type", "start_date"],
    control: form.control,
  });

  const hasCampaignStarted = isDateLessThan(start_date, new Date());

  const disabled = (() => {
    if (
      isUpdateAction &&
      hasCampaignStarted &&
      eligibility_type === "filters" &&
      eligibility_type !== eligibility
    )
      return true;
    if (eligibility_type !== eligibility && isTempDisabled) return true;

    return false;
  })();

  return (
    <button
      type="button"
      onClick={() => {
        form.setValue("eligibility_type", eligibility);
      }}
      className={cn(
        "relative h-8 px-4 text-sm font-medium transition-all cursor-pointer whitespace-nowrap -mb-[2px]",
        eligibility_type === eligibility
          ? "text-primary-text border-b-2 border-red"
          : "text-tertiary-text hover:text-primary-text",

        "disabled:cursor-not-allowed disabled:text-tertiary-text"
      )}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

export { Step2 };
