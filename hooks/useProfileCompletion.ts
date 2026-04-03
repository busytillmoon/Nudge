import { useUser } from "@/lib/auth/context/user-context";

export interface ProfileCompletionStatus {
  hasWallet: boolean;
  hasTelegram: boolean;
  hasConnectedX: boolean;
  followsDopamyn: boolean;
  completedCount: number;
  totalCount: number;
  completionPercentage: number;
}

export function useProfileCompletion(): ProfileCompletionStatus {
  const { user } = useUser();

  const hasClaimedXFollow =
    (user as any)?.x_follow_claimed === true ||
    (user as any)?.x_follow_claimed === 1 ||
    (user as any)?.x_follow_claimed === "1";
  const hasFollowedDopamyn =
    (user as any)?.follows_dopamyn === true ||
    (user as any)?.follows_dopamyn === 1 ||
    (user as any)?.follows_dopamyn === "1";

  const hasWallet = !!(user?.evm_wallet || user?.solana_wallet);
  const hasTelegram = !!user?.tg_username;
  const hasConnectedX = !!user?.x_handle; // User is logged in with X
  const followsDopamyn = hasClaimedXFollow || hasFollowedDopamyn;

  const totalCount = 4;
  const completedCount = [
    hasWallet,
    hasTelegram,
    hasConnectedX,
    followsDopamyn,
  ].filter(Boolean).length;

  const completionPercentage = (completedCount / totalCount) * 100;

  return {
    hasWallet,
    hasTelegram,
    hasConnectedX,
    followsDopamyn,
    completedCount,
    totalCount,
    completionPercentage,
  };
}
