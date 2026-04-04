"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  User,
  Monitor,
  Sparkles,
  Loader2,
  LogOut,
  Globe,
  Check,
  X,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useUser } from "@/lib/auth/context/user-context";
import { useUser as useClerkUser, useSession } from "@clerk/nextjs";
import { isAuthenticationErrorMessage } from "@/lib/auth-error";
import { getBestProfileImageUrl } from "@/lib/profile-image";
import { SocialAccountsCard } from "@/components/social-accounts-card";
import { MyEarningsClient } from "@/app/my-earnings/MyEarningsClient";
import { getStepById } from "@/features/onboarding/config";
import { getUserInfo, upsertUserInfo } from "@/features/onboarding/api";
import type { OnboardingState } from "@/features/onboarding/types";
import { Input } from "@/components/ui/input";
import {
  getSubscriptionPlans,
  createSubscriptionPayment,
  type SubscriptionPlan,
} from "@/features/subscriptions/api";
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectChevronDown,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTwitterDatabaseSync } from "@/hooks/useTwitterDatabaseSync";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type DopamynSettingsTabId = "profile" | "sessions" | "subscriptions";

export type DopamynSettingsPageTabId =
  | "general"
  | "transactions"
  | "subscription"
  | "capabilities"
  | "connectors"
  | "privacy";

export const DOPAMYN_SETTINGS_TABS: {
  id: DopamynSettingsTabId;
  label: string;
  icon: React.ReactNode;
}[] = [
  { id: "profile", label: "Account", icon: <User className="w-4 h-4" /> },
  { id: "sessions", label: "Sessions", icon: <Monitor className="w-4 h-4" /> },
  {
    id: "subscriptions",
    label: "Subscriptions",
    icon: <Sparkles className="w-4 h-4" />,
  },
];

const DOPAMYN_SETTINGS_PAGE_TABS: {
  id: DopamynSettingsPageTabId;
  label: string;
}[] = [
  { id: "general", label: "General" },
  { id: "transactions", label: "Transactions" },
  { id: "subscription", label: "Subscription" },
  { id: "capabilities", label: "Capabilities" },
  { id: "connectors", label: "Connectors" },
  { id: "privacy", label: "Privacy" },
];

interface DopamynSettingsProps {
  mode: "inline" | "overlay";
  defaultTab?: DopamynSettingsTabId;
  onClose?: () => void;
  loadingState?: {
    title: string;
    description: string;
  };
  overlayBackdropClassName?: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatDuration(duration: string): string {
  if (duration === "1month") return "1 Month";
  if (duration === "3months") return "3 Months";
  return duration;
}

function formatPrice(price: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(price);
}

function SettingsSectionHeader({
  title,
  description,
  className,
}: {
  title: string;
  description: string;
  className?: string;
}) {
  return (
    <div className={cn("mb-6", className)}>
      <h2 className="mb-1 text-lg font-heading font-semibold text-primary-text">
        {title}
      </h2>
      <p className="text-sm text-secondary-text">{description}</p>
    </div>
  );
}

const SETTINGS_EMPTY_VALUE = "Not provided";
const GENERAL_INPUT_CLASSNAME =
  "h-10 rounded-full border-subtle-border bg-secondary-bg px-4 text-[13px]";
const GENERAL_SELECT_TRIGGER_CLASS =
  "h-9 w-full rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] px-3.5 text-[13px] font-body font-medium leading-4 text-primary-text shadow-[var(--table-chip-shadow)] hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_86%,var(--tertiary-bg)_14%)]";
const GENERAL_SELECT_MENU_CLASS =
  "dropdown-surface w-[220px] max-w-[calc(100vw-4rem)] rounded-[22px] border border-[var(--table-chip-border)] p-1.5 text-primary-text shadow-[var(--shadow-md)]";
const GENERAL_SELECT_ITEM_CLASS =
  "cursor-pointer rounded-[12px] px-3 py-2 text-[13px] font-body font-medium leading-4 text-primary-text data-[state=checked]:bg-[color-mix(in_srgb,var(--table-chip-bg)_78%,white_22%)] focus:bg-[color-mix(in_srgb,var(--table-chip-bg)_80%,white_20%)]";
const GENERAL_DIVIDER_CLASS = "border-subtle-border";

const READABLE_VALUE_MAP: Record<string, string> = {
  brand: "Brand",
  individual: "Individual",
  "brand-project": "Brand / Project",
  community: "Community",
  dao: "DAO",
  asset: "Asset",
  "marketing-agency": "Marketing agency",
  "recently-launched": "Early (recently launched)",
  growing: "Growth",
  established: "Mature",
  "pre-launch": "Pre-launch",
  "founder-core": "Founder / Core team",
  contributor: "Member / Contributor",
  "investor-advisor": "Investor / Advisor",
  "no-affiliation": "No affiliation",
  "team-member": "Team member",
  yes: "Yes",
  no: "No",
  "user-growth": "User growth",
  awareness: "Awareness",
  "investor-attention": "Investor attention",
  "community-building": "Community building",
  partnerships: "Partnerships",
  "token-launch": "Launch token (for pre-TGE)",
  growth: "Growth",
  influence: "Influence",
  conversion: "Conversion",
  fundraising: "Fundraising",
  hiring: "Hiring",
  "pre-tge": "Pre-TGE",
  "post-tge": "Post-TGE",
  launched: "Launched",
  not_launched: "Not launched",
};

type InlineOption = {
  id: string;
  label: string;
};

function cleanString(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function readableValue(value: string | null | undefined): string {
  const cleaned = cleanString(value);
  if (!cleaned) return SETTINGS_EMPTY_VALUE;
  return (
    READABLE_VALUE_MAP[cleaned] ??
    cleaned.replace(/[_-]+/g, " ").replace(/\b\w/g, (match) => match.toUpperCase())
  );
}

function getStepOptions(stepId: string): InlineOption[] {
  return (
    getStepById(stepId)?.options?.map((option) => ({
      id: option.id,
      label: option.label,
    })) ?? []
  );
}

function cloneState<T>(value: T): T {
  return JSON.parse(JSON.stringify(value ?? {}));
}

function getOptionLabel(options: InlineOption[], value: string | undefined): string {
  if (!value) return SETTINGS_EMPTY_VALUE;
  return options.find((option) => option.id === value)?.label ?? readableValue(value);
}

const FLOW_TYPE_OPTIONS: InlineOption[] = [
  { id: "individual", label: "Individual" },
  { id: "brand", label: "Brand" },
];

const INDIVIDUAL_ROLE_OPTIONS = getStepOptions("individual-role");
const INDIVIDUAL_AFFILIATION_OPTIONS = getStepOptions("individual-affiliation");
const INDIVIDUAL_TRADING_OPTIONS = getStepOptions("individual-trading");
const INDIVIDUAL_GOAL_OPTIONS = getStepOptions("individual-goals");

const BRAND_TYPE_OPTIONS = getStepOptions("brand-type");
const BRAND_STAGE_OPTIONS = getStepOptions("brand-stage");
const BRAND_GOAL_OPTIONS = getStepOptions("brand-goals");
const BRAND_LAUNCH_STATUS_OPTIONS: InlineOption[] = [
  { id: "pre-tge", label: "Pre-TGE" },
  { id: "launched", label: "Launched" },
  { id: "post-tge", label: "Post-TGE" },
  { id: "not_launched", label: "Not launched" },
  { id: "no-token", label: "No token" },
];

function getGeneralSnapshot(state: Partial<OnboardingState> | null | undefined) {
  if (!state?.flowType) {
    return { flowType: null };
  }

  if (state.flowType === "brand") {
    return {
      flowType: state.flowType,
      brandType: state.brandType ?? null,
      brandStage: state.brandStage ?? null,
      fundingStage: cleanString(state.brandStageDetails?.fundingStage) ?? "",
      websiteOrAppLink:
        cleanString(state.brandStageDetails?.websiteOrAppLink) ?? "",
      cashtag:
        cleanString(state.token?.cashtag) ??
        cleanString(state.token?.ticker) ??
        cleanString(state.brandStageDetails?.cashtag) ??
        "",
      chain:
        cleanString(state.token?.blockchain) ??
        cleanString(state.brandStageDetails?.chain) ??
        "",
      marketCapBand:
        cleanString(state.token?.marketCapBand) ??
        cleanString(state.brandStageDetails?.marketCapBand) ??
        "",
      launchStatus:
        cleanString(state.token?.tokenStatus) ??
        cleanString(state.brandStageDetails?.launchStatus) ??
        "",
      contractAddress: cleanString(state.token?.contractAddress) ?? "",
      goals: [...(state.goals ?? [])].sort(),
    };
  }

  return {
    flowType: state.flowType,
    individualRole: state.individualRole ?? null,
    affiliation: state.affiliation ?? null,
    affiliationProject: cleanString(state.affiliationProject) ?? "",
    tradingStatus: state.tradingStatus ?? null,
    walletAddress: cleanString(state.walletAddress) ?? "",
    goals: [...(state.goals ?? [])].sort(),
  };
}

function GeneralFieldLabel({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "text-[13px] font-medium leading-5 text-secondary-text",
        className
      )}
    >
      {children}
    </p>
  );
}

function GeneralSettingRow({
  title,
  description,
  children,
  isLast = false,
  hideMeta = false,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  isLast?: boolean;
  hideMeta?: boolean;
}) {
  return (
    <div
      className={cn(
        "px-5 sm:px-5",
        !isLast && "border-b",
        !isLast && GENERAL_DIVIDER_CLASS
      )}
    >
      {hideMeta ? (
        <div className="min-w-0">{children}</div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_420px]">
          <div className="min-w-0">
            <h3 className="text-[15px] font-semibold leading-6 text-primary-text">
              {title}
            </h3>
            {description ? (
              <p className="mt-1 max-w-[560px] text-[13px] leading-5 text-secondary-text">
                {description}
              </p>
            ) : null}
          </div>

          <div className="min-w-0 lg:justify-self-end lg:w-[420px]">{children}</div>
        </div>
      )}
    </div>
  );
}

function GeneralControlRow({
  label,
  children,
  isLast = false,
  alignTop = false,
}: {
  label: string;
  children: React.ReactNode;
  isLast?: boolean;
  alignTop?: boolean;
}) {
  return (
    <div
      className={cn(
        "grid gap-3 py-2 sm:grid-cols-[124px_minmax(0,1fr)]",
        alignTop ? "items-start" : "items-center",
        !isLast && "border-b",
        !isLast && GENERAL_DIVIDER_CLASS
      )}
    >
      <GeneralFieldLabel className={cn("pt-0.5", !alignTop && "sm:pt-0")}>
        {label}
      </GeneralFieldLabel>
      <div className="min-w-0 sm:ml-auto sm:w-full sm:max-w-[300px]">{children}</div>
    </div>
  );
}

function GeneralSectionCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-visible rounded-[24px] border border-floating-surface-border bg-floating-surface-bg shadow-[0_12px_30px_rgba(15,23,42,0.06),0_2px_8px_rgba(15,23,42,0.04)] backdrop-blur-[14px]">
      {children}
    </div>
  );
}

function InlineSelectField({
  value,
  onChange,
  options,
  placeholder,
}: {
  value?: string;
  onChange: (next: string) => void;
  options: InlineOption[];
  placeholder: string;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={GENERAL_SELECT_TRIGGER_CLASS}>
        <SelectValue placeholder={placeholder} />
        <SelectChevronDown />
      </SelectTrigger>
      <SelectContent className={GENERAL_SELECT_MENU_CLASS}>
        {options.map((option) => (
          <SelectItem
            key={option.id}
            value={option.id}
            showCheckIcon={false}
            className={GENERAL_SELECT_ITEM_CLASS}
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function toggleGoalValue(
  previousGoals: string[] | undefined,
  goalId: string
): string[] {
  const existing = previousGoals ?? [];

  if (existing.includes(goalId)) {
    return existing.filter((value) => value !== goalId);
  }

  if (existing.length >= 3) {
    return existing;
  }

  return [...existing, goalId];
}

function GeneralPanel() {
  const { toast } = useToast();
  const [onboardingState, setOnboardingState] =
    useState<Partial<OnboardingState> | null>(null);
  const [draftState, setDraftState] =
    useState<Partial<OnboardingState> | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const result = await getUserInfo();

      if (cancelled) return;

      const nextState = cloneState(result.data ?? {});
      setOnboardingState(nextState);
      setDraftState(nextState);
      setLoading(false);
    }

    load();

    return () => {
      cancelled = true;
    };
  }, []);

  const isDirty =
    JSON.stringify(getGeneralSnapshot(onboardingState)) !==
    JSON.stringify(getGeneralSnapshot(draftState));

  const updateDraftState = (
    updater: (previous: Partial<OnboardingState>) => Partial<OnboardingState>
  ) => {
    setDraftState((previous) => updater(cloneState(previous ?? {})));
  };

  const handleDiscard = () => {
    setDraftState(cloneState(onboardingState ?? {}));
  };

  const handleSave = async () => {
    if (!draftState?.flowType) return;

    setIsSaving(true);

    const nextState = cloneState(draftState);

    try {
      const result = await upsertUserInfo(nextState as OnboardingState);
      if (!result.success) {
        throw new Error("Failed to save your onboarding settings.");
      }

      const refreshed = cloneState(nextState);
      setOnboardingState(refreshed);
      setDraftState(refreshed);
      toast({
        title: "General settings saved",
        description: "Your onboarding answers have been updated.",
      });
    } catch (error: any) {
      toast({
        title: "Failed to save changes",
        description: error?.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleFlowTypeChange = (nextFlowType: "brand" | "individual") => {
    updateDraftState((previous) => {
      previous.flowType = nextFlowType;

      if (nextFlowType === "brand") {
        previous.brandStageDetails = previous.brandStageDetails ?? {};
        previous.token = previous.token ?? {};
      }

      previous.goals = previous.goals ?? [];
      return previous;
    });
  };

  const handleGoalsToggle = (goalId: string) => {
    const currentGoals = draftState?.goals ?? [];
    const nextGoals = toggleGoalValue(currentGoals, goalId);

    if (currentGoals.length >= 3 && nextGoals.length === currentGoals.length) {
      toast({
        title: "Up to 3 goals",
        description: "Remove one goal before selecting another.",
      });
      return;
    }

    updateDraftState((previous) => {
      previous.goals = nextGoals;
      return previous;
    });
  };

  const individualRoleStep = getStepById("individual-role");
  const individualAffiliationStep = getStepById("individual-affiliation");
  const individualTradingStep = getStepById("individual-trading");
  const individualGoalsStep = getStepById("individual-goals");
  const brandTypeStep = getStepById("brand-type");
  const brandStageStep = getStepById("brand-stage");
  const brandTokenStep = getStepById("brand-token");
  const brandGoalsStep = getStepById("brand-goals");

  if (loading) {
    return (
      <div>
        <div className="flex min-h-[240px] items-center justify-center rounded-[24px] border border-subtle-border bg-primary-card">
          <Loader2 className="h-6 w-6 animate-spin text-secondary-text" />
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-[13px] font-medium text-primary-text">Preferences</p>

        {isDirty ? (
          <div className="flex shrink-0 items-center gap-2">
            <Button
              size="sm"
              className="h-7 rounded-full border border-subtle-border bg-secondary-bg px-3 text-[12px] font-medium text-primary-text hover:bg-tertiary-bg"
              onClick={handleDiscard}
              disabled={isSaving}
            >
              Discard changes
            </Button>
            <Button
              size="sm"
              className="h-7 rounded-full bg-white px-3 text-[12px] font-medium text-black hover:bg-white/90"
              onClick={handleSave}
              disabled={isSaving}
            >
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save changes
            </Button>
          </div>
        ) : null}
      </div>

      {!draftState?.flowType ? (
        <div className="rounded-[24px] border border-subtle-border bg-primary-card p-6">
          <p className="text-[13px] text-secondary-text">
            No onboarding answers are saved yet.
          </p>
          <Button asChild variant="ghost" className="mt-4 px-3 py-2 text-[13px]">
            <Link href="/onboarding">Open onboarding</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {draftState.flowType === "individual" ? (
            <>
              <GeneralSectionCard>
                <GeneralSettingRow
                  title={individualRoleStep?.title ?? "How do you operate in Web3?"}
                  description={individualRoleStep?.description}
                  isLast
                  hideMeta
                >
                  <div>
                    <GeneralControlRow label="Account type">
                      <InlineSelectField
                        value={draftState.flowType}
                        onChange={(next) =>
                          handleFlowTypeChange(next as "brand" | "individual")
                        }
                        options={FLOW_TYPE_OPTIONS}
                        placeholder="Select account type"
                      />
                    </GeneralControlRow>

                    <GeneralControlRow label="Role" isLast>
                      <InlineSelectField
                        value={draftState.individualRole}
                        onChange={(next) =>
                          updateDraftState((previous) => {
                            previous.individualRole = next as OnboardingState["individualRole"];
                            return previous;
                          })
                        }
                        options={INDIVIDUAL_ROLE_OPTIONS}
                        placeholder={getOptionLabel(
                          INDIVIDUAL_ROLE_OPTIONS,
                          draftState.individualRole
                        )}
                      />
                    </GeneralControlRow>
                  </div>
                </GeneralSettingRow>
              </GeneralSectionCard>

              <GeneralSectionCard>
                <GeneralSettingRow
                  title={
                    individualAffiliationStep?.title ??
                    "Are you building or backing a project?"
                  }
                  description={individualAffiliationStep?.description}
                  isLast
                  hideMeta
                >
                  <div>
                    <GeneralControlRow label="Affiliation">
                      <InlineSelectField
                        value={draftState.affiliation}
                        onChange={(next) =>
                          updateDraftState((previous) => {
                            previous.affiliation = next as OnboardingState["affiliation"];
                            return previous;
                          })
                        }
                        options={INDIVIDUAL_AFFILIATION_OPTIONS}
                        placeholder="Select affiliation"
                      />
                    </GeneralControlRow>

                    <GeneralControlRow label="Project" isLast>
                      <Input
                        value={draftState.affiliationProject ?? ""}
                        onChange={(event) =>
                          updateDraftState((previous) => {
                            previous.affiliationProject = event.target.value;
                            return previous;
                          })
                        }
                        placeholder="Enter project name"
                        className={GENERAL_INPUT_CLASSNAME}
                      />
                    </GeneralControlRow>
                  </div>
                </GeneralSettingRow>
              </GeneralSectionCard>

              <GeneralSectionCard>
                <GeneralSettingRow
                  title={individualTradingStep?.title ?? "Are you an active on-chain trader?"}
                  description={individualTradingStep?.description}
                  isLast
                  hideMeta
                >
                  <div>
                    <GeneralControlRow label="Active trader">
                      <InlineSelectField
                        value={draftState.tradingStatus}
                        onChange={(next) =>
                          updateDraftState((previous) => {
                            previous.tradingStatus = next as OnboardingState["tradingStatus"];
                            return previous;
                          })
                        }
                        options={INDIVIDUAL_TRADING_OPTIONS}
                        placeholder="Select trading status"
                      />
                    </GeneralControlRow>

                    <GeneralControlRow label="Wallet address" isLast>
                      <Input
                        value={draftState.walletAddress ?? ""}
                        onChange={(event) =>
                          updateDraftState((previous) => {
                            previous.walletAddress = event.target.value;
                            return previous;
                          })
                        }
                        placeholder={SETTINGS_EMPTY_VALUE}
                        className={GENERAL_INPUT_CLASSNAME}
                      />
                    </GeneralControlRow>
                  </div>
                </GeneralSettingRow>
              </GeneralSectionCard>

              <GeneralSectionCard>
                <GeneralSettingRow
                  title={
                    individualGoalsStep?.title ??
                    "What outcome matters most to you right now?"
                  }
                  isLast
                  description={individualGoalsStep?.description}
                  hideMeta
                >
                  <GeneralControlRow label="Goals" isLast alignTop>
                    <div>
                      <div className="flex flex-wrap gap-2">
                        {INDIVIDUAL_GOAL_OPTIONS.map((option) => {
                          const isSelected = draftState.goals?.includes(option.id);

                          return (
                            <button
                              key={option.id}
                              type="button"
                              onClick={() => handleGoalsToggle(option.id)}
                              className={cn(
                                "rounded-full border px-3 py-2 text-[13px] transition-colors",
                                isSelected
                                  ? "border-primary-text bg-primary-text text-inverse-text"
                                  : "border-subtle-border bg-secondary-bg text-secondary-text hover:border-primary-border hover:text-primary-text"
                              )}
                            >
                              {option.label}
                            </button>
                          );
                        })}
                      </div>
                      <p className="mt-3 text-[12px] text-tertiary-text">
                        Choose up to 3 priorities.
                      </p>
                    </div>
                  </GeneralControlRow>
                </GeneralSettingRow>
              </GeneralSectionCard>
            </>
          ) : (
            <>
              <GeneralSectionCard>
                <GeneralSettingRow
                  title={brandTypeStep?.title ?? "What kind of entity are you building?"}
                  description={brandTypeStep?.description}
                  isLast
                  hideMeta
                >
                  <div>
                    <GeneralControlRow label="Account type">
                      <InlineSelectField
                        value={draftState.flowType}
                        onChange={(next) =>
                          handleFlowTypeChange(next as "brand" | "individual")
                        }
                        options={FLOW_TYPE_OPTIONS}
                        placeholder="Select account type"
                      />
                    </GeneralControlRow>

                    <GeneralControlRow label="Entity" isLast>
                      <InlineSelectField
                        value={draftState.brandType}
                        onChange={(next) =>
                          updateDraftState((previous) => {
                            previous.brandType = next as OnboardingState["brandType"];
                            return previous;
                          })
                        }
                        options={BRAND_TYPE_OPTIONS}
                        placeholder="Select entity type"
                      />
                    </GeneralControlRow>
                  </div>
                </GeneralSettingRow>
              </GeneralSectionCard>

              <GeneralSectionCard>
                <GeneralSettingRow
                  title={brandStageStep?.title ?? "Where are you in your journey?"}
                  description={brandStageStep?.description}
                  isLast
                  hideMeta
                >
                  <div>
                    <GeneralControlRow label="Stage">
                      <InlineSelectField
                        value={draftState.brandStage}
                        onChange={(next) =>
                          updateDraftState((previous) => {
                            previous.brandStage = next as OnboardingState["brandStage"];
                            return previous;
                          })
                        }
                        options={BRAND_STAGE_OPTIONS}
                        placeholder="Select stage"
                      />
                    </GeneralControlRow>

                    <GeneralControlRow label="Funding stage">
                      <Input
                        value={draftState.brandStageDetails?.fundingStage ?? ""}
                        onChange={(event) =>
                          updateDraftState((previous) => {
                            previous.brandStageDetails = {
                              ...(previous.brandStageDetails ?? {}),
                              fundingStage: event.target.value,
                            };
                            return previous;
                          })
                        }
                        placeholder={SETTINGS_EMPTY_VALUE}
                        className={GENERAL_INPUT_CLASSNAME}
                      />
                    </GeneralControlRow>

                    <GeneralControlRow label="Website or app" isLast>
                      <Input
                        value={draftState.brandStageDetails?.websiteOrAppLink ?? ""}
                        onChange={(event) =>
                          updateDraftState((previous) => {
                            previous.brandStageDetails = {
                              ...(previous.brandStageDetails ?? {}),
                              websiteOrAppLink: event.target.value,
                            };
                            return previous;
                          })
                        }
                        placeholder={SETTINGS_EMPTY_VALUE}
                        className={GENERAL_INPUT_CLASSNAME}
                      />
                    </GeneralControlRow>
                  </div>
                </GeneralSettingRow>
              </GeneralSectionCard>

              <GeneralSectionCard>
                <GeneralSettingRow
                  title={brandTokenStep?.title ?? "Tell us about your token"}
                  description={brandTokenStep?.description}
                  isLast
                  hideMeta
                >
                  <div>
                    <GeneralControlRow label="Cashtag">
                      <Input
                        value={
                          draftState.token?.cashtag ??
                          draftState.token?.ticker ??
                          draftState.brandStageDetails?.cashtag ??
                          ""
                        }
                        onChange={(event) =>
                          updateDraftState((previous) => {
                            previous.token = {
                              ...(previous.token ?? {}),
                              cashtag: event.target.value,
                              ticker: event.target.value,
                            };
                            previous.brandStageDetails = {
                              ...(previous.brandStageDetails ?? {}),
                              cashtag: event.target.value,
                            };
                            return previous;
                          })
                        }
                        placeholder={SETTINGS_EMPTY_VALUE}
                        className={GENERAL_INPUT_CLASSNAME}
                      />
                    </GeneralControlRow>

                    <GeneralControlRow label="Chain">
                      <Input
                        value={
                          draftState.token?.blockchain ??
                          draftState.brandStageDetails?.chain ??
                          ""
                        }
                        onChange={(event) =>
                          updateDraftState((previous) => {
                            previous.token = {
                              ...(previous.token ?? {}),
                              blockchain: event.target.value,
                            };
                            previous.brandStageDetails = {
                              ...(previous.brandStageDetails ?? {}),
                              chain: event.target.value,
                            };
                            return previous;
                          })
                        }
                        placeholder={SETTINGS_EMPTY_VALUE}
                        className={GENERAL_INPUT_CLASSNAME}
                      />
                    </GeneralControlRow>

                    <GeneralControlRow label="Market cap band">
                      <Input
                        value={
                          draftState.token?.marketCapBand ??
                          draftState.brandStageDetails?.marketCapBand ??
                          ""
                        }
                        onChange={(event) =>
                          updateDraftState((previous) => {
                            previous.token = {
                              ...(previous.token ?? {}),
                              marketCapBand: event.target.value,
                            };
                            previous.brandStageDetails = {
                              ...(previous.brandStageDetails ?? {}),
                              marketCapBand: event.target.value,
                            };
                            return previous;
                          })
                        }
                        placeholder={SETTINGS_EMPTY_VALUE}
                        className={GENERAL_INPUT_CLASSNAME}
                      />
                    </GeneralControlRow>

                    <GeneralControlRow label="Launch status">
                      <InlineSelectField
                        value={
                          draftState.token?.tokenStatus ??
                          draftState.brandStageDetails?.launchStatus
                        }
                        onChange={(next) =>
                          updateDraftState((previous) => {
                            previous.token = {
                              ...(previous.token ?? {}),
                              tokenStatus: next,
                            };
                            previous.brandStageDetails = {
                              ...(previous.brandStageDetails ?? {}),
                              launchStatus: next,
                            };
                            return previous;
                          })
                        }
                        options={BRAND_LAUNCH_STATUS_OPTIONS}
                        placeholder="Select launch status"
                      />
                    </GeneralControlRow>

                    <GeneralControlRow label="Contract address" isLast>
                      <Input
                        value={draftState.token?.contractAddress ?? ""}
                        onChange={(event) =>
                          updateDraftState((previous) => {
                            previous.token = {
                              ...(previous.token ?? {}),
                              contractAddress: event.target.value,
                            };
                            return previous;
                          })
                        }
                        placeholder={SETTINGS_EMPTY_VALUE}
                        className={GENERAL_INPUT_CLASSNAME}
                      />
                    </GeneralControlRow>
                  </div>
                </GeneralSettingRow>
              </GeneralSectionCard>

              <GeneralSectionCard>
                <GeneralSettingRow
                  title={brandGoalsStep?.title ?? "What are you trying to achieve?"}
                  description={brandGoalsStep?.description}
                  isLast
                  hideMeta
                >
                  <GeneralControlRow label="Goals" isLast alignTop>
                    <div>
                      <div className="flex flex-wrap gap-2">
                        {BRAND_GOAL_OPTIONS.map((option) => {
                          const isSelected = draftState.goals?.includes(option.id);

                          return (
                            <button
                              key={option.id}
                              type="button"
                              onClick={() => handleGoalsToggle(option.id)}
                              className={cn(
                                "rounded-full border px-3 py-2 text-[13px] transition-colors",
                                isSelected
                                  ? "border-primary-text bg-primary-text text-inverse-text"
                                  : "border-subtle-border bg-secondary-bg text-secondary-text hover:border-primary-border hover:text-primary-text"
                              )}
                            >
                              {option.label}
                            </button>
                          );
                        })}
                      </div>
                      <p className="mt-3 text-[12px] text-tertiary-text">
                        Choose up to 3 priorities.
                      </p>
                    </div>
                  </GeneralControlRow>
                </GeneralSettingRow>
              </GeneralSectionCard>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function TransactionsPanel() {
  return (
    <div>
      <SettingsSectionHeader
        title="Transactions"
        description="Track earnings, payouts, and reward activity in one place."
      />

      <MyEarningsClient embedded showHeader={false} />
    </div>
  );
}

function ConnectorsPanel() {
  return (
    <div>
      <SettingsSectionHeader
        title="Connectors"
        description="Manage linked social accounts and external identity providers."
      />

      <div className="rounded-[24px] border border-subtle-border bg-primary-card shadow-[var(--surface-shadow-xs)]">
        <SocialAccountsCard />
      </div>
    </div>
  );
}

function CapabilitiesPanel() {
  return (
    <div>
      <SettingsSectionHeader
        title="Capabilities"
        description="Capability-level preferences and product controls will live here."
      />

      <div className="rounded-[24px] border border-subtle-border bg-primary-card p-6 shadow-[var(--surface-shadow-xs)]">
        <p className="text-[13px] text-secondary-text">
          This section will hold workspace capabilities, default behaviors, and
          experience-level toggles next.
        </p>
      </div>
    </div>
  );
}

function PrivacyPanel() {
  return (
    <div>
      <SettingsSectionHeader
        title="Privacy"
        description="Review signed-in devices and the privacy surfaces tied to this account."
      />

      <div className="space-y-4">
        <section className="rounded-[24px] border border-subtle-border bg-primary-card p-5 shadow-[var(--surface-shadow-xs)]">
          <div className="mb-5">
            <h3 className="text-[15px] font-semibold text-primary-text">
              Active sessions
            </h3>
            <p className="mt-1 text-[13px] text-secondary-text">
              Sign out of other devices and review where your account is active.
            </p>
          </div>

          <SessionsPanel showHeader={false} />
        </section>

        <section className="rounded-[24px] border border-subtle-border bg-primary-card p-6 shadow-[var(--surface-shadow-xs)]">
          <p className="text-[13px] text-secondary-text">
            Additional privacy controls and permission management will be added
            here next.
          </p>
        </section>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Profile Tab
// ---------------------------------------------------------------------------

export function ProfilePanel() {
  const { user } = useUser();
  const { user: clerkUser } = useClerkUser();
  const profileImageUrl =
    getBestProfileImageUrl(user?.profile_image_url) ??
    getBestProfileImageUrl(clerkUser?.imageUrl) ??
    null;

  return (
    <div>
      <SettingsSectionHeader
        title="Account"
        description="Manage your account info and linked accounts."
      />

      {/* User info */}
      <div className="flex items-center gap-4 mb-6 p-4 rounded-xl bg-secondary-bg border border-subtle-border">
        {profileImageUrl ? (
          <img
            src={profileImageUrl}
            alt="Avatar"
            className="w-12 h-12 rounded-full object-cover border border-subtle-border"
          />
        ) : (
          <div className="w-12 h-12 rounded-full bg-subtle-border flex items-center justify-center">
            <User className="w-5 h-5 text-secondary-text" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-primary-text truncate">
            {user?.name || clerkUser?.fullName || "—"}
          </p>
          {user?.x_handle && (
            <p className="text-xs text-secondary-text">@{user.x_handle}</p>
          )}
        </div>
        <div className="text-right">
          <span
            className={cn(
              "inline-block px-2 py-0.5 rounded text-xs font-medium",
              user?.dopamyn_plan_tier
                ? "bg-green/10 text-green border border-green/30"
                : "bg-subtle-border text-secondary-text"
            )}
          >
            {user?.dopamyn_plan_tier || "Free"}
          </span>
        </div>
      </div>

      {/* Social accounts */}
      <div className="rounded-xl border border-subtle-border bg-primary-card overflow-hidden">
        <SocialAccountsCard />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sessions Tab
// ---------------------------------------------------------------------------

type SessionItem = {
  id: string;
  status: string;
  lastActiveAt: number;
  expireAt: number;
  clientId: string;
};

export function SessionsPanel({
  showHeader = true,
}: {
  showHeader?: boolean;
} = {}) {
  const { session: currentSession } = useSession();
  const { toast } = useToast();
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/user/sessions");
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!cancelled) setSessions(data.sessions || []);
      } catch (e) {
        if (!cancelled) {
          toast({
            title: "Failed to load sessions",
            description: e instanceof Error ? e.message : "Please try again.",
            variant: "destructive",
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [toast]);

  const handleRevoke = async (sessionId: string) => {
    setRevokingId(sessionId);
    try {
      const res = await fetch(`/api/user/sessions?sessionId=${sessionId}`, { method: "DELETE" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      toast({ title: "Session revoked", description: "The session has been signed out." });
    } catch (e) {
      toast({
        title: "Failed to revoke session",
        description: e instanceof Error ? e.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setRevokingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-secondary-text" />
      </div>
    );
  }

  return (
    <div>
      {showHeader ? (
        <SettingsSectionHeader
          title="Sessions"
          description="Manage your active sessions across devices."
        />
      ) : null}

      {sessions.length === 0 ? (
        <div className="p-4 rounded-lg bg-secondary-bg border border-subtle-border">
          <p className="text-sm text-secondary-text">No active sessions found.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {sessions.map((session) => {
            const isCurrent = session.id === currentSession?.id;
            const lastActive = session.lastActiveAt
              ? new Date(session.lastActiveAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })
              : "—";

            return (
              <div
                key={session.id}
                className="flex items-center justify-between p-3 rounded-xl bg-secondary-bg border border-subtle-border"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="flex-shrink-0 text-secondary-text">
                    <Globe className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-primary-text truncate">
                      Session
                      {isCurrent && (
                        <span className="ml-2 text-xs text-green font-medium">
                          (this device)
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-tertiary-text">
                      Last active: {lastActive}
                    </p>
                  </div>
                </div>

                {!isCurrent && (
                  <Button
                    size="xs"
                    variant="ghost"
                    disabled={revokingId === session.id}
                    onClick={() => handleRevoke(session.id)}
                    className="text-red hover:text-red/80 ml-2"
                  >
                    {revokingId === session.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <LogOut className="h-3.5 w-3.5" />
                    )}
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Subscriptions Tab
// ---------------------------------------------------------------------------

// Plan features shown on each card
const PLAN_FEATURES: Record<string, string[]> = {
  "1month": [
    "Common Audience analysis",
    "CRM & directory access",
    "Competitor tracking",
    "Priority support",
  ],
  "3months": [
    "Everything in Monthly",
    "Common Audience analysis",
    "CRM & directory access",
    "Competitor tracking",
    "Priority support",
    "Early access to new features",
  ],
};

function durationToMonths(duration: string): number {
  if (duration === "1month") return 1;
  if (duration === "3months") return 3;
  return 1;
}

export function SubscriptionsPanel({
  title = "Subscriptions",
  description = "Manage your plan and unlock premium features.",
}: {
  title?: string;
  description?: string;
} = {}) {
  const { user } = useUser();
  const pathname = usePathname();
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [subscribingPlanId, setSubscribingPlanId] = useState<string | null>(
    null
  );
  const { toast } = useToast();

  const hasPlan = !!user?.dopamyn_plan_tier;

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const data = await getSubscriptionPlans();
        if (!cancelled) setPlans(data);
      } catch (e) {
        if (!cancelled) {
          const message = e instanceof Error ? e.message : "Please try again.";
          if (isAuthenticationErrorMessage(message)) {
            setPlans([]);
            return;
          }
          toast({
            title: "Failed to load plans",
            description: message,
            variant: "destructive",
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [toast]);

  const handleSubscribe = async (planId: string) => {
    setSubscribingPlanId(planId);
    try {
      const { invoice_url } = await createSubscriptionPayment(planId, pathname);
      if (invoice_url) {
        window.location.href = invoice_url;
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : "Please try again.";
      if (isAuthenticationErrorMessage(message)) {
        toast({
          title: "Account connection required",
          description: "Please reconnect your 𝕏 account in Settings, then try again.",
        });
        setSubscribingPlanId(null);
        return;
      }
      toast({
        title: "Failed to create payment",
        description: message,
        variant: "destructive",
      });
      setSubscribingPlanId(null);
    }
  };

  // Find the monthly plan price to compute savings for multi-month plans
  const monthlyPlan = plans.find((p) => p.duration === "1month");
  const monthlyPrice = monthlyPlan?.price_usd ?? 0;

  return (
    <div>
      <SettingsSectionHeader
        title={title}
        description={description}
        className="mb-5"
      />

      {/* Current plan status */}
      {hasPlan && (
        <div className="mb-5 p-3 rounded-lg bg-green/10 border border-green/30 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-green">
              Active: {user?.dopamyn_plan_tier}
            </p>
            {user?.subscription_expires_at && (
              <p className="text-xs text-green/80 mt-0.5">
                Expires:{" "}
                {new Date(user.subscription_expires_at).toLocaleDateString()}
              </p>
            )}
          </div>
          <Check className="w-5 h-5 text-green" />
        </div>
      )}

      {/* Plan cards */}
      {loading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-secondary-text" />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {plans.map((plan) => {
            const months = durationToMonths(plan.duration);
            const perMonth = plan.price_usd / months;
            const fullPrice = monthlyPrice * months;
            const savings =
              months > 1 && monthlyPrice > 0
                ? Math.round(((fullPrice - plan.price_usd) / fullPrice) * 100)
                : 0;

            const features = PLAN_FEATURES[plan.duration] || PLAN_FEATURES["1month"];

            return (
              <div
                key={plan.plan_id}
                className={cn(
                  "flex flex-col p-4 rounded-xl border bg-secondary-bg transition-colors relative",
                  savings > 0
                    ? "border-red/40 hover:border-red/60"
                    : "border-subtle-border hover:border-primary-border"
                )}
              >
                {/* Savings badge */}
                {savings > 0 && (
                  <span className="absolute -top-2.5 right-3 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide bg-red text-white rounded-full">
                    Save {savings}%
                  </span>
                )}

                {/* Plan name */}
                <p className="text-sm font-heading font-semibold text-primary-text">
                  {plan.description || formatDuration(plan.duration)}
                </p>

                {/* Price */}
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-2xl font-heading font-bold text-primary-text">
                    {formatPrice(perMonth, plan.currency)}
                  </span>
                  <span className="text-xs text-secondary-text">/ month</span>
                </div>

                {/* Original price crossed out for multi-month */}
                {savings > 0 && (
                  <p className="text-xs text-tertiary-text mt-0.5">
                    <span className="line-through">
                      {formatPrice(fullPrice, plan.currency)}
                    </span>{" "}
                    <span className="text-primary-text font-medium">
                      {formatPrice(plan.price_usd, plan.currency)}
                    </span>{" "}
                    billed quarterly
                  </p>
                )}

                {/* Divider */}
                <div className="h-px bg-subtle-border my-3" />

                {/* Features */}
                <ul className="space-y-1.5 flex-1">
                  {features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2 text-xs text-secondary-text"
                    >
                      <Check className="w-3.5 h-3.5 text-green shrink-0 mt-0.5" />
                      {feature}
                    </li>
                  ))}
                </ul>

                {/* Subscribe button */}
                <Button
                  className="mt-4 w-full"
                  
                  variant="default"
                  disabled={!!subscribingPlanId || hasPlan}
                  onClick={() => handleSubscribe(plan.plan_id)}
                >
                  {subscribingPlanId === plan.plan_id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : hasPlan ? (
                    "Active"
                  ) : (
                    "Subscribe"
                  )}
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sidebar + Content Layout
// ---------------------------------------------------------------------------

function SettingsSidebar({
  activeTab,
  setActiveTab,
}: {
  activeTab: DopamynSettingsTabId;
  setActiveTab?: (tab: DopamynSettingsTabId) => void;
}) {
  return (
    <nav className="w-[176px] shrink-0 border-r border-subtle-border bg-secondary-bg p-4 flex flex-col gap-1">
      <div className="mb-4">
        <h1 className="text-lg font-heading font-semibold text-primary-text">Account</h1>
      </div>
      {DOPAMYN_SETTINGS_TABS.map((tab) => {
        const isActive = activeTab === tab.id;

        return (
          <button
            key={tab.id}
            type="button"
            disabled={!setActiveTab}
            onClick={() => setActiveTab?.(tab.id)}
            className={cn(
              "flex items-center gap-2 text-left px-3 py-2 rounded-lg text-sm transition-colors disabled:cursor-default",
              isActive
                ? "bg-primary-card text-primary-text font-medium shadow-[0_1px_4px_rgba(15,23,42,0.08)]"
                : setActiveTab
                  ? "text-secondary-text hover:text-primary-text hover:bg-primary-card/50"
                  : "text-secondary-text"
            )}
          >
            {tab.icon}
            {tab.label}
          </button>
        );
      })}
    </nav>
  );
}

function SettingsContentFrame({
  children,
  onClose,
}: {
  children: React.ReactNode;
  onClose?: () => void;
}) {
  return (
    <div className="flex-1 p-6 overflow-y-auto relative">
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-md text-secondary-text hover:text-primary-text hover:bg-secondary-bg transition-colors z-10"
        >
          <X className="w-4 h-4" />
        </button>
      )}
      {children}
    </div>
  );
}

function SubscriptionsLoadingPanel({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  const statusItems = [
    {
      label: "Looking up your active plan",
      active: true,
    },
    {
      label: "Confirming premium access",
      active: false,
    },
    {
      label: "Preparing this page",
      active: false,
    },
  ];

  return (
    <div>
      <h2 className="text-lg font-heading font-semibold text-primary-text mb-1">
        Subscriptions
      </h2>
      <p className="text-sm text-secondary-text mb-5">
        We&apos;re checking access before we load the premium experience.
      </p>

      <div
        className="rounded-xl border border-subtle-border bg-secondary-bg/80 p-4"
        role="status"
        aria-live="polite"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-subtle-border bg-primary-card">
            <Loader2 className="h-5 w-5 animate-spin text-red" />
          </div>
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-red/20 bg-red/5 px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-red">
              <Sparkles className="h-3 w-3" />
              Access Check
            </div>
            <p className="mt-3 text-base font-semibold text-primary-text">{title}</p>
            <p className="mt-1 text-sm text-secondary-text">{description}</p>
          </div>
        </div>

        <div className="mt-4 grid gap-2">
          {statusItems.map((item) => (
            <div
              key={item.label}
              className="flex items-center gap-3 rounded-lg border border-subtle-border bg-primary-card/80 px-3 py-2.5"
            >
              {item.active ? (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-red" />
              ) : (
                <div className="h-2 w-2 shrink-0 rounded-full bg-subtle-border" />
              )}
              <span
                className={cn(
                  "text-sm",
                  item.active ? "font-medium text-primary-text" : "text-secondary-text"
                )}
              >
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5 rounded-xl border border-dashed border-subtle-border bg-secondary-bg/50 p-4">
        <p className="text-xs uppercase tracking-[0.16em] text-tertiary-text">
          If you need a plan
        </p>
        <p className="mt-1 text-sm text-secondary-text">
          Available subscriptions will appear here automatically if this account
          doesn&apos;t already have access.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-3">
          {Array.from({ length: 2 }).map((_, index) => (
            <div
              key={index}
              className="rounded-xl border border-subtle-border bg-primary-card/75 p-4 animate-pulse"
            >
              <div className="h-4 w-24 rounded bg-subtle-border/70" />
              <div className="mt-3 h-8 w-28 rounded bg-subtle-border/60" />
              <div className="mt-4 space-y-2">
                <div className="h-3 rounded bg-subtle-border/50" />
                <div className="h-3 w-5/6 rounded bg-subtle-border/40" />
                <div className="h-3 w-2/3 rounded bg-subtle-border/40" />
              </div>
              <div className="mt-5 h-10 rounded-lg bg-subtle-border/40" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SettingsLayout({
  activeTab,
  setActiveTab,
  onClose,
}: {
  activeTab: DopamynSettingsTabId;
  setActiveTab: (tab: DopamynSettingsTabId) => void;
  onClose?: () => void;
}) {
  return (
    <>
      <SettingsSidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      <SettingsContentFrame onClose={onClose}>
        {activeTab === "profile" && <ProfilePanel />}
        {activeTab === "sessions" && <SessionsPanel />}
        {activeTab === "subscriptions" && <SubscriptionsPanel />}
      </SettingsContentFrame>
    </>
  );
}

export function DopamynSettingsPage({
  defaultTab = "general",
}: {
  defaultTab?: DopamynSettingsPageTabId;
}) {
  const [activeTab, setActiveTab] =
    useState<DopamynSettingsPageTabId>(defaultTab);
  const { logout } = useTwitterDatabaseSync();

  return (
    <div className="flex h-full min-h-0 flex-col gap-6 lg:flex-row lg:gap-8">
      <aside className="min-w-0 lg:w-[220px] lg:shrink-0">
        <nav className="space-y-1">
          {DOPAMYN_SETTINGS_PAGE_TABS.map((tab) => {
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex w-full items-center rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary-text text-inverse-text shadow-[var(--shadow-xs)]"
                    : "text-secondary-text hover:bg-secondary-bg hover:text-primary-text",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </aside>

      <div className="min-h-0 min-w-0 max-w-[960px] flex-1 overflow-visible">
        <div className="h-full min-h-0 overflow-y-auto pl-1 pr-5 pb-6 pt-2">
          {activeTab === "general" && <GeneralPanel />}
          {activeTab === "transactions" && <TransactionsPanel />}
          {activeTab === "subscription" && (
            <SubscriptionsPanel
              title="Subscription"
              description="Manage your current plan and billing access."
            />
          )}
          {activeTab === "capabilities" && <CapabilitiesPanel />}
          {activeTab === "connectors" && <ConnectorsPanel />}
          {activeTab === "privacy" && <PrivacyPanel />}

          <div className="mt-8 flex justify-end">
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={logout}
              className="min-w-[152px]"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export function DopamynSettings({
  mode,
  defaultTab = "profile",
  onClose,
  loadingState,
  overlayBackdropClassName,
}: DopamynSettingsProps) {
  const [activeTab, setActiveTab] = useState<DopamynSettingsTabId>(defaultTab);

  // Inline mode — rendered directly on the page
  if (mode === "inline") {
    return (
      <div className="w-full max-w-[800px] mx-auto rounded-xl border border-subtle-border bg-primary-card shadow-sm flex overflow-hidden min-h-[500px]">
        <SettingsLayout activeTab={activeTab} setActiveTab={setActiveTab} />
      </div>
    );
  }

  // Overlay mode — dismissable Radix Dialog
  return (
    <DialogPrimitive.Root
      open={true}
      onOpenChange={(open) => {
        if (!open) onClose?.();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          className={cn(
            "fixed inset-0 z-50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
            overlayBackdropClassName ?? "bg-black/60 backdrop-blur-[2px]"
          )}
        />
        <DialogPrimitive.Content
          className="fixed left-[50%] top-[50%] z-50 translate-x-[-50%] translate-y-[-50%] w-[92vw] max-w-[750px] h-[520px] rounded-xl border border-subtle-border bg-primary-card shadow-2xl flex overflow-hidden data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
        >
          <DialogPrimitive.Title className="sr-only">Account Settings</DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">
            Manage your Dopamyn profile, sessions, and subscription settings.
          </DialogPrimitive.Description>
          {loadingState ? (
            <>
              <SettingsSidebar activeTab="subscriptions" />
              <SettingsContentFrame>
                <SubscriptionsLoadingPanel
                  title={loadingState.title}
                  description={loadingState.description}
                />
              </SettingsContentFrame>
            </>
          ) : (
            <SettingsLayout activeTab={activeTab} setActiveTab={setActiveTab} onClose={onClose} />
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
