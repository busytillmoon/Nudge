"use client";

import { QuestDetails, QuestCriteria, UserType } from "@/lib/types";
import { formatNumber } from "@/lib/utils";
import {
  CheckCircle2,
  Users,
  MapPin,
  Calendar,
  Shield,
  Pencil,
  X,
  Plus,
  Save,
  Loader2,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useCallback, useEffect } from "react";
import { getClerkToken } from "@/lib/auth/clerk-token";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import KolListBuilder from "@/components/KolListBuilder";
import LocationSelector from "@/components/LocationSelector";
import { AccountAgeSelector } from "@/components/account-age-selector";

interface CampaignCriteriasTabProps {
  quest: QuestDetails;
  user?: UserType | null;
  onQuestUpdate?: () => Promise<void>;
  questId: string;
}

// Helper function to format criteria display name
const getCriteriaDisplayName = (criteria: string): string => {
  const displayNames: Record<string, string> = {
    min_followers: "Minimum Followers",
    min_smart_followers: "Minimum Smart Followers",
    is_verified_account: "Verified Account",
    is_smart_account: "Smart Account",
    location: "Location",
    account_created_at: "Account Age",
  };
  return displayNames[criteria] || criteria;
};

// Helper function to format criteria value
const formatCriteriaValue = (criterion: QuestCriteria): string => {
  switch (criterion.criteria) {
    case "min_followers":
    case "min_smart_followers":
      return criterion.count !== undefined
        ? formatNumber(criterion.count, 0)
        : "N/A";
    case "is_verified_account":
    case "is_smart_account":
      return "Required";
    case "location":
      if (Array.isArray(criterion.value)) {
        return criterion.value.join(", ");
      }
      return criterion.value || "N/A";
    case "account_created_at":
      if (criterion.value) {
        try {
          let date: Date | null = null;

          // Handle different input types
          if (typeof criterion.value === "string") {
            // Try parsing as timestamp (milliseconds) first
            const timestamp = parseInt(criterion.value, 10);
            if (!isNaN(timestamp)) {
              // If it's a large number (likely timestamp in milliseconds)
              if (timestamp > 1000000000000) {
                date = new Date(timestamp);
              } else {
                // Small number, treat as months
                const months = timestamp;
                const now = new Date();
                const targetDate = new Date(
                  now.getFullYear(),
                  now.getMonth() - months,
                  now.getDate()
                );
                date = targetDate;
              }
            } else {
              // Try parsing as date string
              date = new Date(criterion.value);
            }
          } else if (typeof criterion.value === "number") {
            // If it's a large number (likely timestamp in milliseconds)
            if (criterion.value > 1000000000000) {
              date = new Date(criterion.value);
            } else {
              // Small number, treat as months
              const months = criterion.value;
              const now = new Date();
              const targetDate = new Date(
                now.getFullYear(),
                now.getMonth() - months,
                now.getDate()
              );
              date = targetDate;
            }
          }

          if (date && !isNaN(date.getTime())) {
            // Calculate time difference from now
            const now = new Date();
            const diffMs = now.getTime() - date.getTime();

            if (diffMs <= 0) {
              return "Less than 1 month";
            }

            // Calculate months difference
            const monthsDiff = Math.floor(diffMs / (1000 * 60 * 60 * 24 * 30));

            if (monthsDiff === 0) {
              // Calculate days if less than a month
              const daysDiff = Math.floor(diffMs / (1000 * 60 * 60 * 24));
              if (daysDiff === 0) {
                const hoursDiff = Math.floor(diffMs / (1000 * 60 * 60));
                if (hoursDiff === 0) {
                  return "Less than 1 hour";
                }
                return `At least ${hoursDiff} hour${hoursDiff > 1 ? "s" : ""}`;
              }
              return `At least ${daysDiff} day${daysDiff > 1 ? "s" : ""}`;
            }

            // Format as human-readable age
            const years = Math.floor(monthsDiff / 12);
            const months = monthsDiff % 12;

            if (years > 0 && months > 0) {
              return `At least ${years} year${
                years > 1 ? "s" : ""
              } ${months} month${months > 1 ? "s" : ""}`;
            } else if (years > 0) {
              return `At least ${years} year${years > 1 ? "s" : ""}`;
            } else {
              return `At least ${monthsDiff} month${monthsDiff > 1 ? "s" : ""}`;
            }
          }
        } catch {
          // If parsing fails, return as is
        }

        // If it's an array, join it
        if (Array.isArray(criterion.value)) {
          return criterion.value.join(", ");
        }
        return String(criterion.value);
      }
      return "N/A";
    default:
      return criterion.count !== undefined
        ? String(criterion.count)
        : criterion.value
        ? String(criterion.value)
        : "N/A";
  }
};

// Helper function to get icon for criteria
const getCriteriaIcon = (criteria: string) => {
  switch (criteria) {
    case "min_followers":
    case "min_smart_followers":
      return Users;
    case "is_verified_account":
    case "is_smart_account":
      return Shield;
    case "location":
      return MapPin;
    case "account_created_at":
      return Calendar;
    default:
      return CheckCircle2;
  }
};

export default function CampaignCriteriasTab({
  quest: initialQuest,
  user,
  onQuestUpdate,
  questId,
}: CampaignCriteriasTabProps) {
  const { toast } = useToast();
  const [quest, setQuest] = useState<QuestDetails>(initialQuest);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isKolDialogOpen, setIsKolDialogOpen] = useState(false);

  // Track if we just saved to prevent parent update from overwriting
  const [justSaved, setJustSaved] = useState(false);

  // Sync quest state and form inputs when initialQuest prop changes
  useEffect(() => {
    // If we just saved, skip this update as we've already updated from API response
    if (justSaved) {
      setJustSaved(false);
      return;
    }

    setQuest(initialQuest);

    // Update form inputs based on updated quest criteria
    const updatedCriterias = initialQuest.criteria || [];
    setMinFollowers(
      updatedCriterias.find(
        (c: QuestCriteria) => c.criteria === "min_followers"
      )?.count
    );
    setMinSmartFollowers(
      updatedCriterias.find(
        (c: QuestCriteria) => c.criteria === "min_smart_followers"
      )?.count
    );
    setIsVerifiedAccount(
      updatedCriterias.some(
        (c: QuestCriteria) => c.criteria === "is_verified_account"
      )
    );
    setIsSmartAccount(
      updatedCriterias.some(
        (c: QuestCriteria) => c.criteria === "is_smart_account"
      )
    );
    const locCriterion = updatedCriterias.find(
      (c: QuestCriteria) => c.criteria === "location"
    );
    if (locCriterion?.value) {
      setLocations(
        Array.isArray(locCriterion.value)
          ? locCriterion.value
          : [locCriterion.value]
      );
    } else {
      setLocations([]);
    }
    const ageCriterion = updatedCriterias.find(
      (c: QuestCriteria) => c.criteria === "account_created_at"
    );
    if (ageCriterion?.value && typeof ageCriterion.value === "string") {
      try {
        const date = new Date(ageCriterion.value);
        if (!isNaN(date.getTime())) {
          const monthsDiff = Math.floor(
            (Date.now() - date.getTime()) / (1000 * 60 * 60 * 24 * 30)
          );
          setAccountAge(monthsDiff > 0 ? monthsDiff : undefined);
        }
      } catch {
        const num = parseInt(ageCriterion.value, 10);
        setAccountAge(!isNaN(num) ? num : undefined);
      }
    } else {
      setAccountAge(undefined);
    }

    // Update KOL list
    setEditedKolList(initialQuest.kol_data || []);
  }, [initialQuest, justSaved]);

  // Helper functions to check campaign status
  const hasQuestStarted = (startDate?: string) => {
    if (!startDate) return false;
    const offset = new Date().getTimezoneOffset();
    const now = new Date().getTime() + offset * 60 * 1000;
    const start = new Date(startDate).getTime();
    return now >= start;
  };

  const hasQuestEnded = (endDate?: string) => {
    if (!endDate) return false;
    const now = new Date();
    const nowISO = now.toISOString().slice(0, 19);
    return endDate < nowISO;
  };

  const criterias = quest.criteria || [];
  const canEdit = quest.creator_x_handle === user?.x_handle || user?.is_admin;

  // Check if campaign was originally created with KOL list
  const wasCreatedWithKolList =
    initialQuest.kol_data && initialQuest.kol_data.length > 0;

  // Check campaign status
  const campaignStarted = hasQuestStarted(quest.start_date);
  const campaignEnded = hasQuestEnded(quest.end_date);
  const isCustomRewardSystem = quest.reward_system === "custom";

  // Determine what can be edited:
  // - For custom reward system: no editing once started
  // - For first_come/raffle: can add KOLs if started but not ended (only if created with KOL list)
  // - Otherwise: full editing allowed
  const canEditCriteria = canEdit && !campaignStarted;
  const canAddKOLs =
    canEdit &&
    !isCustomRewardSystem &&
    campaignStarted &&
    !campaignEnded &&
    wasCreatedWithKolList;

  // Edit state for criteria
  const [editedCriteria, setEditedCriteria] = useState<QuestCriteria[]>(
    quest.criteria || []
  );
  const [editedKolList, setEditedKolList] = useState<string[]>(
    quest.kol_data || []
  );

  // Check if KOL list exists (mutually exclusive with criteria)
  const hasKolList =
    (quest.kol_data && quest.kol_data.length > 0) || editedKolList.length > 0;
  const hasCriteria = criterias.length > 0;

  // Local state for form inputs
  const [minFollowers, setMinFollowers] = useState<number | undefined>(
    criterias.find((c) => c.criteria === "min_followers")?.count
  );
  const [minSmartFollowers, setMinSmartFollowers] = useState<
    number | undefined
  >(criterias.find((c) => c.criteria === "min_smart_followers")?.count);
  const [isVerifiedAccount, setIsVerifiedAccount] = useState<boolean>(
    criterias.some((c) => c.criteria === "is_verified_account")
  );
  const [isSmartAccount, setIsSmartAccount] = useState<boolean>(
    criterias.some((c) => c.criteria === "is_smart_account")
  );
  const [locations, setLocations] = useState<string[]>(
    (() => {
      const locCriterion = criterias.find((c) => c.criteria === "location");
      if (locCriterion?.value) {
        return Array.isArray(locCriterion.value)
          ? locCriterion.value
          : [locCriterion.value];
      }
      return [];
    })()
  );
  const [accountAge, setAccountAge] = useState<number | undefined>(
    (() => {
      const ageCriterion = criterias.find(
        (c) => c.criteria === "account_created_at"
      );
      if (ageCriterion?.value && typeof ageCriterion.value === "string") {
        // Try to parse as months if it's a date string
        try {
          const date = new Date(ageCriterion.value);
          if (!isNaN(date.getTime())) {
            const monthsDiff = Math.floor(
              (Date.now() - date.getTime()) / (1000 * 60 * 60 * 24 * 30)
            );
            return monthsDiff > 0 ? monthsDiff : undefined;
          }
        } catch {
          // If parsing fails, try to parse as number
          const num = parseInt(ageCriterion.value, 10);
          return !isNaN(num) ? num : undefined;
        }
      }
      return undefined;
    })()
  );

  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
      const token = await getClerkToken();
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      // Build criteria array
      const newCriteria: QuestCriteria[] = [];

      if (minFollowers !== undefined && minFollowers > 0) {
        newCriteria.push({
          quest_id: questId,
          criteria: "min_followers",
          count: minFollowers,
        });
      }

      if (minSmartFollowers !== undefined && minSmartFollowers > 0) {
        newCriteria.push({
          quest_id: questId,
          criteria: "min_smart_followers",
          count: minSmartFollowers,
        });
      }

      if (isVerifiedAccount) {
        newCriteria.push({
          quest_id: questId,
          criteria: "is_verified_account",
          count: 1,
        });
      }

      if (isSmartAccount) {
        newCriteria.push({
          quest_id: questId,
          criteria: "is_smart_account",
          count: 1,
        });
      }

      if (locations.length > 0) {
        newCriteria.push({
          quest_id: questId,
          criteria: "location",
          value: locations,
        });
      }

      if (accountAge !== undefined && accountAge > 0) {
        // Calculate date from months ago
        const date = new Date();
        date.setMonth(date.getMonth() - accountAge);
        newCriteria.push({
          quest_id: questId,
          criteria: "account_created_at",
          value: date.toISOString(),
        });
      }

      // Prepare update payload - mutually exclusive: either criteria OR KOL list
      // Only include fields if they have values (don't send empty arrays)
      const updatePayload: any = {};

      if (wasCreatedWithKolList) {
        // If campaign was created with KOL list, only allow editing KOL list
        if (editedKolList.length > 0) {
          updatePayload.kol_list_data = editedKolList.map((handle) => ({
            handle,
            amount: 0,
          }));
        } else {
          throw new Error(
            "Cannot remove KOL list. This campaign requires a KOL list."
          );
        }
      } else {
        // If campaign was created with criteria, only allow editing criteria
        if (editedKolList.length > 0) {
          throw new Error(
            "Cannot add KOL list. This campaign was created with criteria-based eligibility."
          );
        }
        // Only include criteria if there are any (don't send empty array)
        if (newCriteria.length > 0) {
          updatePayload.criteria = newCriteria;
        }
        // Only include kol_list_data if we need to clear it (when switching from KOL list to criteria)
        if (quest.kol_data && quest.kol_data.length > 0) {
          updatePayload.kol_list_data = [];
        }
      }

      // Don't send empty payload
      if (Object.keys(updatePayload).length === 0) {
        toast({
          title: "No Changes",
          description: "No changes to save",
          variant: "default",
        });
        return;
      }

      const response = await fetch(`/api/quests/${questId}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify(updatePayload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to update criteria");
      }

      const data = await response.json();

      // Handle both response formats: { data: {...} } or direct quest object
      const updatedQuest = data.data || data;

      if (updatedQuest && updatedQuest.quest_id) {
        // Mark that we just saved to prevent parent update from overwriting
        setJustSaved(true);

        // Update local state immediately from API response
        setQuest(updatedQuest);

        // Also update form inputs immediately to reflect changes
        const updatedCriterias = updatedQuest.criteria || [];
        setMinFollowers(
          updatedCriterias.find(
            (c: QuestCriteria) => c.criteria === "min_followers"
          )?.count
        );
        setMinSmartFollowers(
          updatedCriterias.find(
            (c: QuestCriteria) => c.criteria === "min_smart_followers"
          )?.count
        );
        setIsVerifiedAccount(
          updatedCriterias.some(
            (c: QuestCriteria) => c.criteria === "is_verified_account"
          )
        );
        setIsSmartAccount(
          updatedCriterias.some(
            (c: QuestCriteria) => c.criteria === "is_smart_account"
          )
        );
        const locCriterion = updatedCriterias.find(
          (c: QuestCriteria) => c.criteria === "location"
        );
        if (locCriterion?.value) {
          setLocations(
            Array.isArray(locCriterion.value)
              ? locCriterion.value
              : [locCriterion.value]
          );
        } else {
          setLocations([]);
        }
        const ageCriterion = updatedCriterias.find(
          (c: QuestCriteria) => c.criteria === "account_created_at"
        );
        if (ageCriterion?.value && typeof ageCriterion.value === "string") {
          try {
            const date = new Date(ageCriterion.value);
            if (!isNaN(date.getTime())) {
              const monthsDiff = Math.floor(
                (Date.now() - date.getTime()) / (1000 * 60 * 60 * 24 * 30)
              );
              setAccountAge(monthsDiff > 0 ? monthsDiff : undefined);
            }
          } catch {
            const num = parseInt(ageCriterion.value, 10);
            setAccountAge(!isNaN(num) ? num : undefined);
          }
        } else {
          setAccountAge(undefined);
        }

        // Update KOL list
        setEditedKolList(updatedQuest.kol_data || []);
      }

      // Also refresh quest data from parent to ensure complete sync (but don't overwrite our update)
      if (onQuestUpdate) {
        await onQuestUpdate();
      }

      setIsEditModalOpen(false);
      toast({
        title: "Success",
        description: "Criteria updated successfully",
        variant: "default",
      });
    } catch (error: any) {
      console.error("Failed to save criteria:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to update criteria",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  }, [
    minFollowers,
    minSmartFollowers,
    isVerifiedAccount,
    isSmartAccount,
    locations,
    accountAge,
    editedKolList,
    wasCreatedWithKolList,
    quest.id,
    questId,
    onQuestUpdate,
    toast,
  ]);

  const handleCancel = useCallback(() => {
    // Reset to original values
    const originalCriterias = initialQuest.criteria || [];
    setMinFollowers(
      originalCriterias.find((c) => c.criteria === "min_followers")?.count
    );
    setMinSmartFollowers(
      originalCriterias.find((c) => c.criteria === "min_smart_followers")?.count
    );
    setIsVerifiedAccount(
      originalCriterias.some((c) => c.criteria === "is_verified_account")
    );
    setIsSmartAccount(
      originalCriterias.some((c) => c.criteria === "is_smart_account")
    );
    const locCriterion = originalCriterias.find(
      (c) => c.criteria === "location"
    );
    if (locCriterion?.value) {
      setLocations(
        Array.isArray(locCriterion.value)
          ? locCriterion.value
          : [locCriterion.value]
      );
    } else {
      setLocations([]);
    }
    setEditedKolList(initialQuest.kol_data || []);
    setIsEditModalOpen(false);
  }, [initialQuest]);

  if (criterias.length === 0 && !hasKolList && !canEdit) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4">
        <div className="text-center space-y-4">
          <CheckCircle2 className="w-16 h-16 text-tertiary-text mx-auto" />
          <h3 className="text-xl font-semibold text-primary-text">
            No Criteria Set
          </h3>
          <p className="text-tertiary-text max-w-md">
            This campaign does not have any eligibility criteria or KOL list.
            All users can participate.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-primary-text mb-2">
            Campaign Criteria
          </h2>
          <p className="text-tertiary-text">
            Eligibility requirements for participating in this campaign
          </p>
        </div>
        {(canEditCriteria || canAddKOLs) && (
          <Button onClick={() => setIsEditModalOpen(true)} size={"sm"}>
            <Pencil className="w-4 h-4 mr-2" />
            {canAddKOLs ? "Add KOLs" : "Edit Criteria"}
          </Button>
        )}
      </div>

      {/* View Mode */}
      <>
        {/* Show criteria only if no KOL list */}
        {hasCriteria && !hasKolList && (
          <div className="space-y-3">
            {criterias.map((criterion, index) => {
              const Icon = getCriteriaIcon(criterion.criteria);
              const displayName = getCriteriaDisplayName(criterion.criteria);
              const value = formatCriteriaValue(criterion);

              return (
                <div
                  key={index}
                  className="flex items-center justify-between gap-12 py-2"
                >
                  <div className="text-sm font-medium text-primary-text flex items-center gap-2 flex-shrink-0">
                    <Icon className="w-4 h-4" />
                    {displayName}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-primary-text text-right">
                      {value}
                    </span>
                    {criterion.criteria === "min_followers" ||
                    criterion.criteria === "min_smart_followers" ? (
                      <span className="text-sm text-tertiary-text">
                        followers
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Show KOL List only if no criteria */}
        {hasKolList &&
          !hasCriteria &&
          quest.kol_data &&
          quest.kol_data.length > 0 && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-primary-text" />
                  <h3 className="text-base font-semibold text-primary-text">
                    Eligible KOL List
                  </h3>
                  <span className="text-xs font-medium text-tertiary-text bg-secondary-bg px-2 py-0.5 rounded-full">
                    {quest.kol_data.length}
                  </span>
                </div>
              </div>
              <div className="bg-secondary-bg border border-subtle-border rounded-lg overflow-hidden">
                <div className="max-h-72 overflow-y-auto p-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
                    {quest.kol_data.map((handle, idx) => (
                      <div
                        key={idx}
                        className="flex items-center px-3 py-2 bg-primary-bg border border-card-border rounded-md text-sm text-primary-text hover:border-subtle-border hover:bg-secondary-card transition-all duration-200"
                      >
                        <span className="text-tertiary-text font-medium mr-1.5">
                          @
                        </span>
                        <span className="text-primary-text truncate">
                          {handle}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
      </>

      {/* Edit Criteria Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="w-[95vw] p-4 max-w-3xl max-h-[85vh] bg-primary-bg border border-subtle-border rounded-xl shadow-2xl backdrop-blur-sm overflow-y-auto">
          <DialogHeader className="pb-2">
            <DialogTitle className="text-xl font-semibold text-primary-text">
              Edit Campaign Criteria
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3">
            {/* Show info message if campaign started */}
            {campaignStarted && (
              <div className="p-3 bg-secondary-bg border border-subtle-border rounded-lg">
                <p className="text-sm text-secondary-text">
                  {isCustomRewardSystem
                    ? "This campaign has started. No changes are allowed for customized reward campaigns."
                    : canAddKOLs
                    ? "Campaign has started. You can only add more KOLs to the list. Other criteria cannot be changed."
                    : "This campaign has started. No changes are allowed."}
                </p>
              </div>
            )}

            {/* Show KOL List editing only if campaign was originally created with KOL list */}
            {hasKolList && wasCreatedWithKolList ? (
              /* KOL List Editing */
              <div className="flex flex-col gap-3 py-2">
                <div className="flex items-center justify-between gap-4">
                  <label className="text-sm font-medium text-primary-text flex items-center gap-2 flex-shrink-0">
                    <Users className="w-4 h-4" />
                    Eligible KOL List
                  </label>
                  <div className="flex items-center gap-2 flex-1 justify-end">
                    <p className="text-xs text-tertiary-text">
                      {editedKolList.length > 0
                        ? `${editedKolList.length} KOL${
                            editedKolList.length !== 1 ? "s" : ""
                          } in list`
                        : "No KOL list set. All users can participate."}
                    </p>
                    {(canEditCriteria || canAddKOLs) && (
                      <Button
                        onClick={() => setIsKolDialogOpen(true)}
                        variant="outline"
                        
                        className="border-subtle-border h-8 text-xs"
                      >
                        <Plus className="w-3 h-3 mr-1.5" />
                        {canAddKOLs ? "Add KOLs" : "Edit KOL List"}
                      </Button>
                    )}
                  </div>
                </div>
                {editedKolList.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 ml-4">
                    {editedKolList.slice(0, 10).map((handle, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 px-2 py-0.5 bg-secondary-bg border border-subtle-border rounded text-xs text-primary-text"
                      >
                        @{handle}
                        {(canEditCriteria || canAddKOLs) && (
                          <button
                            onClick={() =>
                              setEditedKolList(
                                editedKolList.filter((h) => h !== handle)
                              )
                            }
                            className="hover:text-red transition-colors ml-0.5"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        )}
                      </span>
                    ))}
                    {editedKolList.length > 10 && (
                      <span className="text-xs text-tertiary-text self-center">
                        +{editedKolList.length - 10} more
                      </span>
                    )}
                  </div>
                )}
              </div>
            ) : /* Criteria Editing - Only allowed if campaign hasn't started */
            canEditCriteria ? (
              <>
                {/* Minimum Followers */}
                <div className="flex items-center justify-between gap-4 py-2">
                  <label className="text-sm font-medium text-primary-text flex items-center gap-2 flex-shrink-0">
                    <Users className="w-4 h-4" />
                    Minimum Followers
                  </label>
                  <Input
                    type="number"
                    value={minFollowers || ""}
                    onChange={(e) =>
                      setMinFollowers(
                        e.target.value
                          ? parseInt(e.target.value, 10)
                          : undefined
                      )
                    }
                    placeholder="Enter minimum followers"
                    min={0}
                    className="max-w-xs h-9"
                    disabled={!canEditCriteria}
                  />
                </div>

                {/* Minimum Smart Followers */}
                <div className="flex items-center justify-between gap-4 py-2">
                  <label className="text-sm font-medium text-primary-text flex items-center gap-2 flex-shrink-0">
                    <Users className="w-4 h-4" />
                    Minimum Smart Followers
                  </label>
                  <Input
                    type="number"
                    value={minSmartFollowers || ""}
                    onChange={(e) =>
                      setMinSmartFollowers(
                        e.target.value
                          ? parseInt(e.target.value, 10)
                          : undefined
                      )
                    }
                    placeholder="Enter minimum smart followers"
                    min={0}
                    className="max-w-xs h-9"
                    disabled={!canEditCriteria}
                  />
                </div>

                {/* Verified Account */}
                <div className="flex items-center justify-between gap-4 py-2">
                  <label
                    className={`text-sm font-medium text-primary-text flex items-center gap-2 flex-shrink-0 ${
                      canEditCriteria
                        ? "cursor-pointer"
                        : "cursor-not-allowed opacity-50"
                    }`}
                  >
                    <Shield className="w-4 h-4" />
                    Verified Account
                  </label>
                  <label
                    className={`flex items-center gap-2 ${
                      canEditCriteria
                        ? "cursor-pointer"
                        : "cursor-not-allowed opacity-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isVerifiedAccount}
                      onChange={(e) => setIsVerifiedAccount(e.target.checked)}
                      className="w-4 h-4 rounded border-subtle-border bg-tertiary-bg checked:bg-red focus:ring-red"
                      disabled={!canEditCriteria}
                    />
                    <span className="text-sm text-primary-text">
                      Require verified account
                    </span>
                  </label>
                </div>

                {/* Smart Account */}
                <div className="flex items-center justify-between gap-4 py-2">
                  <label
                    className={`text-sm font-medium text-primary-text flex items-center gap-2 flex-shrink-0 ${
                      canEditCriteria
                        ? "cursor-pointer"
                        : "cursor-not-allowed opacity-50"
                    }`}
                  >
                    <Shield className="w-4 h-4" />
                    Smart Account
                  </label>
                  <label
                    className={`flex items-center gap-2 ${
                      canEditCriteria
                        ? "cursor-pointer"
                        : "cursor-not-allowed opacity-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSmartAccount}
                      onChange={(e) => setIsSmartAccount(e.target.checked)}
                      className="w-4 h-4 rounded border-subtle-border bg-tertiary-bg checked:bg-red focus:ring-red"
                      disabled={!canEditCriteria}
                    />
                    <span className="text-sm text-primary-text">
                      Require smart account
                    </span>
                  </label>
                </div>

                {/* Location */}
                <div className="flex items-start justify-between gap-4 py-2">
                  <label className="text-sm font-medium text-primary-text flex items-center gap-2 flex-shrink-0 pt-2">
                    <MapPin className="w-4 h-4" />
                    Location
                  </label>
                  <div
                    className={`flex-1 max-w-xs ${
                      !canEditCriteria ? "opacity-50 pointer-events-none" : ""
                    }`}
                  >
                    <LocationSelector
                      locations={locations}
                      onChange={setLocations}
                      maxLocations={10}
                    />
                  </div>
                </div>

                {/* Account Age */}
                <div className="flex items-start justify-between gap-4 py-2">
                  <label className="text-sm font-medium text-primary-text flex items-center gap-2 flex-shrink-0 pt-2">
                    <Calendar className="w-4 h-4" />
                    Account Age
                  </label>
                  <div
                    className={`flex-1 max-w-xs ${
                      !canEditCriteria ? "opacity-50 pointer-events-none" : ""
                    }`}
                  >
                    <AccountAgeSelector
                      ageInMonths={accountAge}
                      onChange={setAccountAge}
                    />
                  </div>
                </div>

                {/* Option to switch to KOL List - only if campaign was originally created with KOL list */}
                {wasCreatedWithKolList && (
                  <>
                    <div className="flex items-center justify-between gap-4 py-2 border-t border-subtle-border pt-3 mt-2">
                      <label className="text-sm font-medium text-primary-text flex items-center gap-2 flex-shrink-0">
                        <Users className="w-4 h-4" />
                        Eligible KOL List
                      </label>
                      <Button
                        onClick={() => {
                          // Clear criteria when switching to KOL list
                          setMinFollowers(undefined);
                          setMinSmartFollowers(undefined);
                          setIsVerifiedAccount(false);
                          setIsSmartAccount(false);
                          setLocations([]);
                          setAccountAge(undefined);
                          setIsKolDialogOpen(true);
                        }}
                        variant="outline"
                        
                        className="border-subtle-border h-8 text-xs"
                      >
                        <Plus className="w-3 h-3 mr-1.5" />
                        Switch to KOL List
                      </Button>
                    </div>
                    <p className="text-xs text-tertiary-text">
                      Note: Setting a KOL list will replace all criteria above.
                      KOL list is for specific users only.
                    </p>
                  </>
                )}
              </>
            ) : (
              <div className="p-4 text-center text-secondary-text">
                <p className="text-sm">
                  {isCustomRewardSystem
                    ? "Customized reward campaigns cannot be edited after they start."
                    : "Criteria cannot be edited after the campaign has started."}
                </p>
              </div>
            )}
          </div>

          {/* Modal Footer */}
          <div className="flex justify-end gap-2 mt-4 pt-4 border-t border-subtle-border">
            <Button
              onClick={handleCancel}
              variant="outline"
              disabled={isSaving}
              
              className="border-subtle-border h-9"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={isSaving}
              
              className="bg-red hover:bg-red/90 text-inverse-text h-9"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5 mr-1.5" />
                  Save Changes
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* KOL List Dialog */}
      <Dialog open={isKolDialogOpen} onOpenChange={setIsKolDialogOpen}>
        <DialogContent className="w-[95vw] p-6 max-w-6xl max-h-[85vh] bg-primary-bg border border-subtle-border rounded-2xl shadow-2xl backdrop-blur-sm overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Manage Eligible KOL List</DialogTitle>
          </DialogHeader>
          <KolListBuilder
            mode="eligibility"
            existingList={editedKolList.map((handle) => ({ handle }))}
            onApply={(kols) => {
              const handles = kols.map((kol) =>
                typeof kol === "string" ? kol : kol.handle
              );
              setEditedKolList(handles);
              // Clear criteria when KOL list is set (mutually exclusive)
              if (handles.length > 0) {
                setMinFollowers(undefined);
                setMinSmartFollowers(undefined);
                setIsVerifiedAccount(false);
                setIsSmartAccount(false);
                setLocations([]);
                setAccountAge(undefined);
              }
              setIsKolDialogOpen(false);
              toast({
                title: "KOL List Updated",
                description: `Successfully updated eligible KOL list with ${handles.length} KOLs. Other criteria will be cleared when saved.`,
              });
            }}
            onClose={() => setIsKolDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
