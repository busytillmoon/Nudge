"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import confetti from "canvas-confetti";
import { useJob, useJobActions } from "@/contexts/JobContext";
import { useRewardJobStatus } from "@/hooks/useRewardJobStatus";
import { useToast } from "@/hooks/use-toast";
import { getClerkToken } from "@/lib/auth/clerk-token";
import { QuestDetails, QuestTask, UserType } from "@/lib/types";
import { renderTaskType } from "@/features/task/helpers";
import * as XFollowTask from "@/features/task/domain/follow-task";

interface UseTaskVerificationParams {
  quest: QuestDetails;
  questId: string;
  isUserEligible: (quest: QuestDetails) => boolean;
  getEligibilityReason: (quest: QuestDetails) => string[] | null;
  user?: UserType | null;
  onQuestUpdate?: () => Promise<void>;
  onTaskStatusUpdate?: (updatedTasks: QuestTask[]) => void;
}

export function useTaskVerification({
  quest,
  questId,
  isUserEligible,
  getEligibilityReason,
  user,
  onQuestUpdate,
  onTaskStatusUpdate,
}: UseTaskVerificationParams) {
  const { toast } = useToast();
  const { upsertJob } = useJobActions();

  const [lastJobId, setLastJobId] = useState<string | null>(null);
  const job = useJob(lastJobId);
  const [isDistributing, setIsDistributing] = useState(false);
  const [optimisticUnderReview, setOptimisticUnderReview] = useState<Set<string>>(new Set());
  const [verifyingTaskIds, setVerifyingTaskIds] = useState<Set<string>>(new Set());
  const [underReviewTimers, setUnderReviewTimers] = useState<{ [key: string]: NodeJS.Timeout }>({});
  const [timerCountdowns, setTimerCountdowns] = useState<{ [key: string]: number }>({});
  const [lastVerificationResponse, setLastVerificationResponse] = useState<{
    all_tasks_completed?: boolean;
    verification_results?: any[];
    user_tx_hash?: string;
    user_tokens_earned?: number;
  } | null>(null);
  const [showCelebrationModal, setShowCelebrationModal] = useState(false);
  const hasFiredConfettiRef = useRef(false);

  const rewardStatus = useRewardJobStatus(job);

  // When the payout job completes or fails, refresh campaign details
  useEffect(() => {
    if (!job || !onQuestUpdate) return;
    if (job.status !== "completed" && job.status !== "failed") return;

    if (job.status === "completed") {
      if (!hasFiredConfettiRef.current) {
        hasFiredConfettiRef.current = true;
        const end = Date.now() + 3 * 1000;
        const colors = ["#00D992", "#1E8B5F", "#DFFCF6"];
        (function frame() {
          confetti({ particleCount: 3, angle: 60, spread: 65, origin: { x: 0 }, colors });
          confetti({ particleCount: 3, angle: 120, spread: 65, origin: { x: 1 }, colors });
          if (Date.now() < end) requestAnimationFrame(frame);
        })();
      }
      setShowCelebrationModal(true);
    }

    if (job.status === "completed" || job.status === "failed") {
      onQuestUpdate().catch((err) => {
        console.error("Failed to refresh campaign after job update", err);
      });
    }
  }, [job, onQuestUpdate]);

  // Countdown timers for tasks under review
  useEffect(() => {
    optimisticUnderReview.forEach((taskId) => {
      if (!timerCountdowns[taskId]) {
        setTimerCountdowns((prev) => ({ ...prev, [taskId]: 30 }));
      }
    });

    const interval = setInterval(() => {
      setTimerCountdowns((prev) => {
        const next = { ...prev };
        Object.keys(next).forEach((taskId) => {
          if (next[taskId] > 0) next[taskId] = next[taskId] - 1;
        });
        return next;
      });
    }, 1000);

    return () => {
      clearInterval(interval);
      Object.values(underReviewTimers).forEach((timer) => clearTimeout(timer));
    };
  }, [underReviewTimers, optimisticUnderReview]);

  const handleTaskVerification = useCallback(
    async (taskId: string) => {
      try {
        if (!isUserEligible(quest)) {
          const reason = getEligibilityReason(quest);
          toast({
            title: "Not Eligible for Rewards",
            description:
              reason && reason.length > 0
                ? reason.join("\n")
                : "You are not eligible for rewards in this campaign.",
            variant: "destructive",
          });
          return;
        }

        setVerifyingTaskIds((prev) => {
          const next = new Set(prev);
          next.add(taskId);
          return next;
        });

        const token = await getClerkToken();
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (token) headers["Authorization"] = `Bearer ${token}`;

        if (user?.solana_wallet) {
          try {
            const solInfoRes = await fetch(
              `/api/solana/wallet-info?address=${encodeURIComponent(user.solana_wallet)}`,
            );
            if (solInfoRes.ok) {
              const solInfo = await solInfoRes.json();
              const needsFunds =
                typeof solInfo?.balanceSol === "number" && solInfo.balanceSol < 0.04;
              const missingUsdcAta = solInfo?.hasUsdcAta === false;
              if (needsFunds || missingUsdcAta) {
                // Silent pre-check — does not block verification
              }
            }
          } catch (e) {
            // Silent fail
          }
        }

        const response = await fetch(
          `/api/quests/verification/quest/${encodeURIComponent(questId)}/verify`,
          {
            method: "POST",
            headers,
            body: JSON.stringify({ user_handle: user?.x_handle }),
          },
        );

        const data = await response.json();
        if (!response.ok || data?.success === false) {
          throw new Error(data?.error || "Verification failed");
        }

        const rewardJobId: string | undefined = data?.data?.reward_job_id;
        if (rewardJobId) {
          upsertJob({ jobId: rewardJobId, jobType: "quest_reward", status: "pending", questId });
          setLastJobId(rewardJobId);
        }

        const underReviewTaskIds = Array.from(optimisticUnderReview);

        interface VerificationResult {
          task_id: string;
          task_type: string;
          status: string;
          verified: boolean;
          message: string;
          details: {
            target_handle?: string | null;
            tweet_id?: string | null;
            verification_source?: string | null;
            api_response?: any;
          };
        }

        let hasSpecificToasts = false;

        if (data?.data?.verification_results) {
          data.data.verification_results.forEach(
            (result: VerificationResult, index: number) => {
              const wasUnderReview = underReviewTaskIds.includes(result.task_id);
              const isFailed = result.status !== "completed" || result.verified === false;
              const shouldShowToast = wasUnderReview || isFailed;

              if (shouldShowToast) {
                hasSpecificToasts = true;

                const taskDescription = (() => {
                  try {
                    return `${renderTaskType(result.task_type as any)} Task`;
                  } catch {
                    return "Task";
                  }
                })();

                setTimeout(() => {
                  if (result.status === "completed" && result.verified !== false) {
                    toast({
                      title: `${taskDescription} Completed`,
                      description:
                        result.message ||
                        "Your task has been verified and marked as completed! 🎉",
                      variant: "success",
                    });
                  } else {
                    const failureMessage =
                      result.message ||
                      (result.task_type === "follow" && result.details.target_handle
                        ? XFollowTask.renderStatus({
                            variant: "failure",
                            task: { task_follow_handle: result.details.target_handle },
                          })
                        : "We couldn't verify your task. Please try again.");

                    toast({
                      title: `${taskDescription} Verification Failed`,
                      description: failureMessage,
                      variant: "destructive",
                    });
                  }
                }, index * 1000);
              }
            },
          );
        }

        if (!underReviewTimers[taskId] && !hasSpecificToasts) {
          toast({
            title: "Verification Done",
            description: "Your tasks status is updated",
            variant: "default",
          });
        }

        setLastVerificationResponse({
          all_tasks_completed: data?.data?.all_tasks_completed,
          verification_results: data?.data?.verification_results,
          user_tx_hash: data?.data?.user_tx_hash,
          user_tokens_earned: data?.data?.user_tokens_earned,
        });

        if (onTaskStatusUpdate && data?.data?.verification_results) {
          onTaskStatusUpdate(data?.data?.verification_results);
        }

        if (data?.data?.all_tasks_completed && !data?.data?.user_tx_hash) {
          if (onQuestUpdate) {
            await onQuestUpdate();
          }
        }

        setOptimisticUnderReview(new Set());
        Object.entries(underReviewTimers).forEach(([_, timer]) => clearTimeout(timer));
        setUnderReviewTimers({});
        setTimerCountdowns({});
      } catch (error: any) {
        console.error("Task verification error:", error);
        toast({
          title: "Verification Failed",
          description: error.message || "Failed to verify tasks. Please try again.",
          variant: "destructive",
        });
      } finally {
        setVerifyingTaskIds(new Set());
      }
    },
    [
      questId,
      quest,
      isUserEligible,
      getEligibilityReason,
      user?.x_handle,
      user?.solana_wallet,
      toast,
      onTaskStatusUpdate,
      onQuestUpdate,
      underReviewTimers,
      upsertJob,
      optimisticUnderReview,
    ],
  );

  const handleRetryVerification = useCallback(async () => {
    if (!user?.x_handle) {
      toast({
        title: "Login Required",
        description: "Please log in to retry verification.",
        variant: "destructive",
      });
      return;
    }

    try {
      const taskId = quest.tasks?.[0]?.task_id;
      if (taskId) {
        await handleTaskVerification(taskId);
      }
    } catch (error: any) {
      toast({
        title: "Retry Failed",
        description: error.message || "Failed to retry verification. Please try again.",
        variant: "destructive",
      });
    }
  }, [user?.x_handle, quest.tasks, handleTaskVerification, toast]);

  const handleRaffleDistribution = async () => {
    if (!user?.is_admin) {
      toast({
        title: "Access Denied",
        description: "Only admins can distribute raffle rewards.",
        variant: "destructive",
      });
      return;
    }

    setIsDistributing(true);
    try {
      const token = await getClerkToken();
      if (!token) throw new Error("No authentication token found");

      const response = await fetch(
        `/api/quests/verification/quest/${questId}/raffle-distribute`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to distribute raffle rewards");
      }

      toast({
        title: "Success",
        description: "Raffle rewards have been distributed successfully!",
        variant: "default",
      });
    } catch (error: any) {
      console.error("Error distributing raffle rewards:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to distribute raffle rewards",
        variant: "destructive",
      });
    } finally {
      setIsDistributing(false);
    }
  };

  return {
    job,
    isDistributing,
    optimisticUnderReview,
    setOptimisticUnderReview,
    verifyingTaskIds,
    underReviewTimers,
    setUnderReviewTimers,
    timerCountdowns,
    lastVerificationResponse,
    showCelebrationModal,
    setShowCelebrationModal,
    rewardStatus,
    handleTaskVerification,
    handleRetryVerification,
    handleRaffleDistribution,
  };
}
