import { useCallback } from "react";
import { Quest, QuestDetails, UserType } from "@/lib/types";

type QuestLike = QuestDetails | Quest;

/**
 * Shared hook for eligibility logic used in both quest details and quest list views.
 * Returns array of eligibility reasons (or null if eligible) and a boolean eligibility check.
 */
export function useQuestEligibility({ user }: { user: UserType | null }) {
  /**
   * Get specific eligibility reasons for a quest.
   * Returns null if user is eligible, or an array of reason strings if not.
   */
  const getEligibilityReason = useCallback(
    (quest: QuestLike): string[] | null => {
      if (!user) return null;

      // Priority 1: Use backend-provided eligibility data (source of truth)
      // Check user_progress.eligibility_message from details API
      const userProgress = (quest as QuestDetails).user_progress;
      if (userProgress?.eligibility_message) {
        return [userProgress.eligibility_message];
      }

      // Check is_user_eligible from list API with eligibility_reasons array
      if (typeof (quest as Quest).is_user_eligible === "boolean") {
        if ((quest as Quest).is_user_eligible === false) {
          const reasons = (quest as Quest).eligibility_reasons;
          if (Array.isArray(reasons) && reasons.length > 0) {
            return reasons;
          }
          // Fall back to eligibility_reason (string) for backward compatibility
          const reason = (quest as Quest).eligibility_reason;
          if (reason && reason !== "User is eligible") {
            return [reason];
          }
        } else {
          return null; // User is eligible according to backend
        }
      }

      // Check eligibility_reason from list API (legacy)
      const listEligibilityReason = (quest as Quest).eligibility_reason;
      if (
        listEligibilityReason &&
        listEligibilityReason !== "User is eligible"
      ) {
        return [listEligibilityReason];
      }

      if (userProgress?.is_eligible === false) {
        return ["You are not eligible for rewards in this campaign."];
      }

      // Priority 2: Fall back to client-side checks
      // Check criteria (applies to all reward systems)
      if (quest.criteria && quest.criteria.length > 0) {
        const failingReasons: string[] = [];

        for (const criterion of quest.criteria) {
          if (criterion.criteria === "min_followers") {
            if (
              criterion.count !== undefined &&
              (user.followers || 0) < criterion.count
            ) {
              failingReasons.push(
                `Minimum ${criterion.count} followers required (you have ${user.followers || 0})`,
              );
            }
          } else if (criterion.criteria === "min_smart_followers") {
            if (
              criterion.count !== undefined &&
              (user.smart_followers || 0) < criterion.count
            ) {
              failingReasons.push(
                `Minimum ${criterion.count} smart followers required (you have ${user.smart_followers || 0})`,
              );
            }
          } else if (criterion.criteria === "is_verified_account") {
            if (!user.is_verified) {
              failingReasons.push("This campaign requires a verified account");
            }
          } else if (criterion.criteria === "is_smart_account") {
            if (!user.is_smart_account) {
              failingReasons.push("This campaign requires a smart account");
            }
          }
        }

        if (failingReasons.length > 0) {
          return failingReasons;
        }
      }

      // Check custom reward system eligibility
      if (quest.reward_system === "custom" && user?.x_handle) {
        const userHandle = user.x_handle.toLowerCase().trim();

        // Check if user is in eligible_kol_list (simple array of handles)
        if (quest.eligible_kol_list && quest.eligible_kol_list.length > 0) {
          if (
            quest.eligible_kol_list.some(
              (handle) => handle.toLowerCase().trim() === userHandle,
            )
          ) {
            return null; // User is eligible
          }
        }

        // Check if user is in kol_list_data (array of objects with handle property)
        const kolListData = (quest as Quest).kol_list_data;
        if (kolListData && kolListData.length > 0) {
          if (
            kolListData.some(
              (kol) =>
                kol.handle && kol.handle.toLowerCase().trim() === userHandle,
            )
          ) {
            return null; // User is eligible
          }
        }

        // If both lists exist but user is not in either, they are not eligible
        if (quest.eligible_kol_list || (quest as Quest).kol_list_data) {
          return [
            "This is a custom campaign. You are not in the eligible users list for this campaign set by the creator.",
          ];
        }
      }

      // Check first_come with kol_list eligibility
      if (
        quest.reward_system === "first_come" &&
        quest.eligibility_type === "kol_list"
      ) {
        const userHandle = user.x_handle.toLowerCase().trim();

        // Check if user is in eligible_kol_list (simple array of handles)
        if (quest.eligible_kol_list && quest.eligible_kol_list.length > 0) {
          if (
            quest.eligible_kol_list.some(
              (handle) => handle.toLowerCase().trim() === userHandle,
            )
          ) {
            return null; // User is eligible
          }
        }

        // Check if user is in kol_list_data (array of objects with handle property)
        const kolListData = (quest as Quest).kol_list_data;
        if (kolListData && kolListData.length > 0) {
          if (
            kolListData.some(
              (kol) =>
                kol.handle && kol.handle.toLowerCase().trim() === userHandle,
            )
          ) {
            return null; // User is eligible
          }
        }

        // If both lists exist but user is not in either, they are not eligible
        if (quest.eligible_kol_list || (quest as Quest).kol_list_data) {
          return [
            "This is a custom campaign. You are not in the eligible users list for this campaign set by the creator.",
          ];
        }
      }

      return null; // User is eligible
    },
    [user],
  );

  /**
   * Check if user is eligible for a quest.
   * Prioritizes backend-provided is_eligible, falls back to client-side checks.
   */
  const isUserEligible = useCallback(
    (quest: QuestLike): boolean => {
      // Priority 1: Use backend-provided eligibility if available (source of truth)
      // Check user_progress.is_eligible first (from details API)
      const userProgress = (quest as QuestDetails).user_progress;
      if (userProgress && typeof userProgress.is_eligible === "boolean") {
        return userProgress.is_eligible;
      }

      // For list API, check is_user_eligible field
      const listEligibility = (quest as Quest).is_user_eligible;
      if (typeof listEligibility === "boolean") {
        return listEligibility;
      }

      // Priority 2: If backend provided an eligibility message, check is_eligible flag
      if (userProgress?.eligibility_message) {
        if (typeof userProgress.is_eligible === "boolean") {
          return userProgress.is_eligible;
        }
        return false;
      }

      // Check eligibility_reason from list API
      const listEligibilityReason = (quest as Quest).eligibility_reason;
      if (
        listEligibilityReason &&
        listEligibilityReason !== "User is eligible"
      ) {
        return false;
      }

      // Priority 3: Fall back to client-side checks
      return getEligibilityReason(quest) === null;
    },
    [getEligibilityReason],
  );

  return { isUserEligible, getEligibilityReason };
}
