import { useMemo } from "react";
import { Job } from "@/contexts/JobContext";

/**
 * Hook to derive user-friendly status messages and UI state from a reward job
 * Handles all job statuses: pending, processing, completed, failed
 * Special handling for "Already rewarded" errors
 */
export function useRewardJobStatus(job: Job | undefined) {
  const isAlreadyRewarded = useMemo(() => {
    if (!job?.errorMessage) return false;
    const error = job.errorMessage.toLowerCase();
    return error.includes("already rewarded");
  }, [job?.errorMessage]);

  const isRewardPoolFull = useMemo(() => {
    if (!job?.errorMessage) return false;
    const error = job.errorMessage.toLowerCase();
    return (
      error.includes("insufficient reward balance") ||
      error.includes("reddibuct") ||
      error.includes("redistribute")
    );
  }, [job?.errorMessage]);

  const isPending = !job || job.status === "pending";
  const isProcessing = job?.status === "processing";
  const isCompleted = job?.status === "completed";
  const isFailed = job?.status === "failed";
  const isNonRetriable = isAlreadyRewarded || isRewardPoolFull;

  const statusMessage = useMemo(() => {
    if (!job) {
      return "Your reward transfer is queued. This usually starts within a few seconds.";
    }

    if (isPending) {
      return "Your reward transfer is queued. This usually starts within a few seconds.";
    }

    if (isProcessing) {
      return "Transfer in progress. We're sending your reward on-chain. This can take a few seconds.";
    }

    if (isCompleted) {
      const amount = job.amountBase ?? job.tokensEarned;
      if (amount !== null && amount !== undefined) {
        return `Reward sent successfully. You received ${amount} tokens.`;
      }
      return "Reward sent successfully.";
    }

    if (isFailed) {
      if (isAlreadyRewarded) {
        return "You've already received this reward. No additional transfer was needed.";
      }

      if (isRewardPoolFull) {
        return "Reward pool is full. All rewards have been distributed.";
      }

      const base = "Transfer failed, please try again later.";
      if (job.retryCount !== undefined && job.maxRetries !== undefined) {
        return `${base} We tried ${job.retryCount}/${job.maxRetries} times.`;
      }
      return base;
    }

    return `Status: ${job.status}`;
  }, [
    job,
    isPending,
    isProcessing,
    isCompleted,
    isFailed,
    isAlreadyRewarded,
    isRewardPoolFull,
  ]);

  const canRetry = useMemo(() => {
    // Can retry if failed, not already rewarded, not reward pool full, and we have retry info
    if (!isFailed || isNonRetriable) return false;
    if (job?.retryCount !== undefined && job?.maxRetries !== undefined) {
      // Only show retry if all backend retries are exhausted
      return job.retryCount >= job.maxRetries;
    }
    // If no retry info, assume we can retry
    return true;
  }, [isFailed, isNonRetriable, job?.retryCount, job?.maxRetries]);

  return {
    isPending,
    isProcessing,
    isCompleted,
    isFailed,
    isAlreadyRewarded,
    isRewardPoolFull,
    isNonRetriable,
    statusMessage,
    canRetry,
    amount: job?.amountBase ?? job?.tokensEarned,
    txHash: job?.txHash,
    error: job?.errorMessage,
    retryCount: job?.retryCount,
    maxRetries: job?.maxRetries,
  };
}

