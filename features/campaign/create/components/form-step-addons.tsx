import KolListBuilder from "@/components/KolListBuilder";
import { AccountAgeSelector } from "@/components/account-age-selector";
import { KolTableContent, KolTableFooter } from "@/components/KolTable";
import LocationSelector from "@/components/LocationSelector";
import {
  BotIcon,
  CheckCircle2Icon,
  InfoIcon,
  PencilIcon,
  UsersIcon,
} from "@/components/icons";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { CampaignAddonCard } from "@/features/campaign/components/campaign-addon-card";
import { FormCard } from "@/features/campaign/components/form-card";
import {
  DEFAULT_CAMPAIGN_ADDONS,
  DEFAULT_DM_SERVICE_CAMPAIGN_CONFIG,
  getDmServiceAddonAmount,
  getDmUnitPrice,
  normalizeCampaignAddonsConfig,
} from "@/features/campaign/create/addons-rules";
import { toast } from "@/hooks/use-toast";
import { MIN_DM_REWARD_DISPLAY } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { ReactNode, useState } from "react";
import { useCampaignForm } from "./form";

function DmAudienceTabButton({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative h-8 px-4 text-sm font-medium transition-all cursor-pointer whitespace-nowrap -mb-[2px]",
        selected
          ? "text-primary-text border-b-2 border-red"
          : "text-tertiary-text hover:text-primary-text"
      )}
    >
      {children}
    </button>
  );
}

function StepAddons() {
  const { form, isTempDisabled } = useCampaignForm();
  const [isDmEligibilityKolDialogOpen, setIsDmEligibilityKolDialogOpen] =
    useState(false);

  const currentAddons = normalizeCampaignAddonsConfig(form.watch("addons"));
  const dmCampaignConfig =
    currentAddons.dm_service_campaign || DEFAULT_DM_SERVICE_CAMPAIGN_CONFIG;
  const eligibleKolListData = form.watch("eligibleKolListData") || [];
  const eligibleKolCount = eligibleKolListData.length;
  const dmReachCount = currentAddons.dm_reach_count ?? null;
  const dmUnitPrice = getDmUnitPrice(currentAddons.dm_reward_per_action);
  const dmTotalPrice = getDmServiceAddonAmount(
    eligibleKolListData,
    currentAddons.dm_reward_per_action,
    dmReachCount
  );
  const effectiveReachCount =
    dmReachCount != null
      ? Math.min(dmReachCount, eligibleKolCount)
      : eligibleKolCount;
  const isDmSelected = currentAddons.dm_service;
  const dmEligibilityType = dmCampaignConfig.eligibility_type || "filters";
  const dmEligibleKolList = dmCampaignConfig.eligibleKolListData || [];
  const isDmUnitPriceInvalid =
    (currentAddons.dm_reward_per_action ?? MIN_DM_REWARD_DISPLAY) <
    MIN_DM_REWARD_DISPLAY;

  return (
    <>
      <div className="grid grid-cols-1 gap-6 animate-in fade-in-0 duration-500">
        <FormCard className="p-6 border-neutral-border">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h3 className="text-xl font-semibold text-primary-text">Add-ons</h3>
              <p className="mt-1 text-sm text-tertiary-text">
                Optional services to improve campaign outcomes. You can publish
                without this.
              </p>
            </div>
            <span className="inline-flex items-center rounded-full border border-subtle-border bg-secondary-bg px-3 py-1 text-xs font-medium text-secondary-text">
              Optional
            </span>
          </div>

          <CampaignAddonCard
            addonKey="dm_service"
            eligibleKolCount={eligibleKolCount}
            reachCount={effectiveReachCount}
            totalPrice={dmTotalPrice}
            dmUnitPrice={dmUnitPrice}
            isSelected={isDmSelected}
            helperText="Optional add-on. Turn on to include DM outreach in this campaign."
            action={
              <Switch
                id="dmServiceAddon"
                checked={isDmSelected}
                disabled={isTempDisabled}
                onCheckedChange={(checked) => {
                  form.setValue(
                    "addons",
                    {
                      ...DEFAULT_CAMPAIGN_ADDONS,
                      ...form.getValues("addons"),
                      dm_service: !!checked,
                      dm_service_campaign:
                        form.getValues("addons.dm_service_campaign") || {
                          ...DEFAULT_DM_SERVICE_CAMPAIGN_CONFIG,
                        },
                    },
                    { shouldDirty: true }
                  );
                }}
              />
            }
            detailsContent={
              isDmSelected ? (
                <div className="space-y-5">
                  <div className="space-y-3">
                    <div>
                      <h4 className="text-sm font-semibold text-primary-text">
                        DM Campaign Rewards
                      </h4>
                      <p className="text-xs text-tertiary-text">
                        Set the per-DM reward and optional Dope points before
                        configuring DM campaign eligibility.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <label
                          htmlFor="dmUnitPrice"
                          className="text-sm font-medium text-secondary-text"
                        >
                          Unit Price per DM (USDC)
                        </label>
                        <input
                          id="dmUnitPrice"
                          type="number"
                          min="0"
                          step="0.01"
                          disabled={isTempDisabled}
                          value={
                            currentAddons.dm_reward_per_action ??
                            MIN_DM_REWARD_DISPLAY
                          }
                          onChange={(e) => {
                            const value = e.target.value.trim();
                            form.setValue(
                              "addons.dm_reward_per_action",
                              value === "" ? null : Number(value),
                              { shouldDirty: true }
                            );
                          }}
                          placeholder={MIN_DM_REWARD_DISPLAY.toFixed(2)}
                          className={cn(
                            "h-10 w-full rounded-lg border bg-surface-secondary-bg px-3 text-sm text-primary-text focus:border-red focus:outline-none transition-all",
                            isDmUnitPriceInvalid
                              ? "border-red text-red"
                              : "border-subtle-border",
                            "disabled:cursor-not-allowed"
                          )}
                        />
                        {isDmUnitPriceInvalid ? (
                          <p className="text-xs text-red">
                            Minimum should be $
                            {MIN_DM_REWARD_DISPLAY.toFixed(2)}.
                          </p>
                        ) : (
                          <p className="text-xs text-tertiary-text">
                            Minimum reward is $
                            {MIN_DM_REWARD_DISPLAY.toFixed(2)} per DM.
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <label
                          htmlFor="dmDopePoints"
                          className="text-sm font-medium text-secondary-text"
                        >
                          Dope Points per DM
                        </label>
                        <input
                          id="dmDopePoints"
                          type="number"
                          min="0"
                          step="1"
                          disabled={isTempDisabled}
                          value={currentAddons.dm_dope_points_per_action ?? ""}
                          onChange={(e) => {
                            const value = e.target.value.trim();
                            form.setValue(
                              "addons.dm_dope_points_per_action",
                              value === "" ? null : parseInt(value, 10) || 0,
                              { shouldDirty: true }
                            );
                          }}
                          placeholder="Optional"
                          className={cn(
                            "h-10 w-full rounded-lg border border-subtle-border bg-surface-secondary-bg px-3 text-sm text-primary-text focus:border-red focus:outline-none transition-all",
                            "disabled:cursor-not-allowed"
                          )}
                        />
                        <p className="text-xs text-tertiary-text">
                          Optional bonus Dope points awarded for each completed
                          DM action.
                        </p>
                      </div>
                    </div>

                    {eligibleKolCount > 0 && (
                      <div className="space-y-2">
                        <label
                          htmlFor="dmReachCount"
                          className="text-sm font-medium text-secondary-text"
                        >
                          KOLs to Reach (out of {eligibleKolCount})
                        </label>
                        <input
                          id="dmReachCount"
                          type="number"
                          min="1"
                          max={eligibleKolCount}
                          step="1"
                          disabled={isTempDisabled}
                          value={dmReachCount ?? ""}
                          onChange={(e) => {
                            const value = e.target.value.trim();
                            form.setValue(
                              "addons.dm_reach_count",
                              value === "" ? null : Math.min(parseInt(value, 10) || 1, eligibleKolCount),
                              { shouldDirty: true }
                            );
                          }}
                          placeholder={`All ${eligibleKolCount}`}
                          className={cn(
                            "h-10 w-full rounded-lg border border-subtle-border bg-surface-secondary-bg px-3 text-sm text-primary-text focus:border-red focus:outline-none transition-all",
                            "disabled:cursor-not-allowed"
                          )}
                        />
                        <p className="text-xs text-tertiary-text">
                          Leave empty to reach all {eligibleKolCount} eligible KOLs. Setting a lower number reduces the budget.
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="border-t border-subtle-border pt-5">
                    <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h4 className="text-sm font-semibold text-primary-text">
                          DM Service Campaign Eligibility
                        </h4>
                        <p className="text-xs text-tertiary-text">
                          Configure who can participate in the DM add-on
                          campaign separately from the main campaign.
                        </p>
                      </div>

                      <div className="inline-flex min-w-fit self-start border-b border-subtle-border sm:self-auto">
                        <DmAudienceTabButton
                          selected={dmEligibilityType === "filters"}
                          onClick={() =>
                            form.setValue(
                              "addons.dm_service_campaign.eligibility_type",
                              "filters",
                              { shouldDirty: true }
                            )
                          }
                        >
                          Everyone
                        </DmAudienceTabButton>

                        <DmAudienceTabButton
                          selected={dmEligibilityType === "kol_list"}
                          onClick={() =>
                            form.setValue(
                              "addons.dm_service_campaign.eligibility_type",
                              "kol_list",
                              { shouldDirty: true }
                            )
                          }
                        >
                          Specific KOLs
                        </DmAudienceTabButton>
                      </div>
                    </div>

                    {dmEligibilityType === "filters" && (
                      <div className="space-y-4 animate-in fade-in-0 slide-in-from-top-2 duration-200">
                        <Alert className="flex items-center gap-2 border-subtle-border bg-surface-secondary-bg px-3 py-2 [&>svg+div]:translate-y-0 [&>svg]:left-auto [&>svg]:top-auto [&>svg]:static [&>svg~*]:pl-0">
                          <InfoIcon className="h-4 w-4 text-tertiary-text" />
                          <AlertDescription className="text-xs text-tertiary-text">
                            These filters apply only to the DM add-on campaign
                            audience and do not change the main campaign
                            eligibility.
                          </AlertDescription>
                        </Alert>

                        <div className="flex items-center gap-4">
                          <label
                            htmlFor="dmMinFollowers"
                            className="flex-grow text-sm font-medium text-secondary-text"
                          >
                            Minimum X Account Followers
                          </label>
                          <input
                            disabled={isTempDisabled}
                            type="number"
                            id="dmMinFollowers"
                            placeholder="e.g. 100"
                            min="0"
                            value={dmCampaignConfig.min_followers || ""}
                            onChange={(e) =>
                              form.setValue(
                                "addons.dm_service_campaign.min_followers",
                                parseInt(e.target.value, 10) || 0,
                                { shouldDirty: true }
                              )
                            }
                            className={cn(
                              "h-9 w-32 rounded-lg border border-subtle-border bg-surface-secondary-bg px-3 text-sm focus:border-red focus:outline-none transition-all",
                              "disabled:cursor-not-allowed"
                            )}
                          />
                        </div>

                        <div className="flex items-center gap-4">
                          <label
                            htmlFor="dmMinSmartFollowers"
                            className="flex-grow text-sm font-medium text-secondary-text"
                          >
                            Minimum Smart Followers
                          </label>
                          <input
                            disabled={isTempDisabled}
                            type="number"
                            id="dmMinSmartFollowers"
                            placeholder="e.g. 50"
                            min="0"
                            value={dmCampaignConfig.min_smart_followers || ""}
                            onChange={(e) =>
                              form.setValue(
                                "addons.dm_service_campaign.min_smart_followers",
                                parseInt(e.target.value, 10) || 0,
                                { shouldDirty: true }
                              )
                            }
                            className={cn(
                              "h-9 w-32 rounded-lg border border-subtle-border bg-surface-secondary-bg px-3 text-sm focus:border-red focus:outline-none transition-all",
                              "disabled:cursor-not-allowed"
                            )}
                          />
                        </div>

                        <div className="space-y-2">
                          <label
                            htmlFor="dmTargetLocations"
                            className="text-sm font-medium text-secondary-text"
                          >
                            Target Locations (Optional)
                          </label>
                          <LocationSelector
                            locations={dmCampaignConfig.target_locations || []}
                            onChange={(locations) =>
                              form.setValue(
                                "addons.dm_service_campaign.target_locations",
                                locations,
                                { shouldDirty: true }
                              )
                            }
                            placeholder="Search and select locations"
                            maxLocations={10}
                          />
                          <p className="text-xs text-tertiary-text">
                            DM add-on campaign will only be available to users
                            from selected locations.
                          </p>
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <label
                              htmlFor="dmAccountAge"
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
                                    <InfoIcon className="h-4 w-4" />
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="max-w-xs">
                                    Only accounts older than the specified age
                                    will be eligible for the DM add-on
                                    campaign.
                                  </p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </div>
                          <AccountAgeSelector
                            ageInMonths={dmCampaignConfig.account_age}
                            onChange={(age) =>
                              form.setValue(
                                "addons.dm_service_campaign.account_age",
                                age,
                                { shouldDirty: true }
                              )
                            }
                            placeholder="e.g. 6"
                          />
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div className="flex items-center gap-3 rounded-lg border border-subtle-border bg-secondary-bg p-3">
                            <BotIcon className="h-5 w-5 text-tertiary-text" />
                            <label
                              htmlFor="dmIsSmartAccount"
                              className="flex-grow text-sm font-medium text-secondary-text"
                            >
                              Smart Account Only
                            </label>
                            <Switch
                              disabled={isTempDisabled}
                              id="dmIsSmartAccount"
                              checked={dmCampaignConfig.is_smart_account || false}
                              onCheckedChange={(checked) =>
                                form.setValue(
                                  "addons.dm_service_campaign.is_smart_account",
                                  !!checked,
                                  { shouldDirty: true }
                                )
                              }
                            />
                          </div>
                          <div className="flex items-center gap-3 rounded-lg border border-subtle-border bg-secondary-bg p-3">
                            <CheckCircle2Icon className="h-5 w-5 text-tertiary-text" />
                            <label
                              htmlFor="dmIsVerifiedAccount"
                              className="flex-grow text-sm font-medium text-secondary-text"
                            >
                              Verified Account Only
                            </label>
                            <Switch
                              disabled={isTempDisabled}
                              id="dmIsVerifiedAccount"
                              checked={
                                dmCampaignConfig.is_verified_account || false
                              }
                              onCheckedChange={(checked) =>
                                form.setValue(
                                  "addons.dm_service_campaign.is_verified_account",
                                  !!checked,
                                  { shouldDirty: true }
                                )
                              }
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {dmEligibilityType === "kol_list" && (
                      <div className="space-y-4 animate-in fade-in-0 slide-in-from-top-2 duration-200">
                        {dmEligibleKolList.length > 0 ? (
                          <>
                            <div className="mb-4 flex items-center justify-between">
                              <div>
                                <h4 className="mb-1 text-sm font-medium text-secondary-text">
                                  Eligible KOLs
                                </h4>
                                <p className="text-xs text-tertiary-text">
                                  Manage your DM add-on campaign audience list
                                </p>
                              </div>
                              <Button
                                type="button"
                                onClick={() =>
                                  setIsDmEligibilityKolDialogOpen(true)
                                }
                                variant="outline"
                                className="flex items-center gap-2 border-neutral-border text-primary-text hover:bg-primary-bg"
                                disabled={isTempDisabled}
                              >
                                <PencilIcon className="h-4 w-4" />
                                Edit List
                              </Button>
                            </div>

                            <KolTableContent>
                              <table className="w-full">
                                <thead className="sticky top-0 bg-surface-secondary-bg">
                                  <tr>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-tertiary-text">
                                      Handle
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-dark-secondary">
                                  {dmEligibleKolList.map((item, index: number) => {
                                    const rawHandle =
                                      typeof item === "string"
                                        ? item
                                        : item.handle;
                                    const displayHandle = (rawHandle || "")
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
                                                className="h-6 w-6 rounded-full object-cover"
                                                onError={(e) => {
                                                  e.currentTarget.src =
                                                    "/placeholder.svg?height=24&width=24";
                                                }}
                                              />
                                            ) : (
                                              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-tertiary-bg text-xs text-tertiary-text">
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
                              <div className="flex items-center justify-between">
                                <span className="text-sm text-tertiary-text">
                                  {dmEligibleKolList.length} Eligible KOLs
                                </span>
                              </div>
                            </KolTableFooter>
                          </>
                        ) : (
                          <div className="rounded-lg border border-neutral-border bg-surface-secondary-bg p-8 text-center">
                            <UsersIcon className="mx-auto mb-3 h-12 w-12 opacity-30 text-tertiary-text" />
                            <p className="mb-4 text-sm text-tertiary-text">
                              No eligible KOLs added yet
                            </p>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() =>
                                setIsDmEligibilityKolDialogOpen(true)
                              }
                            >
                              <UsersIcon className="mr-2 h-4 w-4" />
                              Add KOLs
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : null
            }
          />
        </FormCard>
      </div>

      <Dialog
        open={isDmEligibilityKolDialogOpen}
        onOpenChange={setIsDmEligibilityKolDialogOpen}
      >
        <DialogContent
          className="w-[95vw] max-h-[85vh] max-w-6xl overflow-y-auto rounded-2xl border border-subtle-border bg-primary-bg p-6 shadow-2xl backdrop-blur-sm"
          onEscapeKeyDown={(e) => e.preventDefault()}
          onPointerDownOutside={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>Manage DM Campaign Eligible KOL List</DialogTitle>
          </DialogHeader>

          <KolListBuilder
            mode="eligibility"
            existingList={dmEligibleKolList}
            onApply={(kols) => {
              form.setValue(
                "addons.dm_service_campaign.eligibleKolListData",
                kols,
                { shouldDirty: true }
              );

              toast({
                title: "DM campaign KOL list updated",
                description: `Successfully updated DM add-on audience with ${kols.length} KOLs`,
              });

              setIsDmEligibilityKolDialogOpen(false);
            }}
            onClose={() => setIsDmEligibilityKolDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

export { StepAddons };
