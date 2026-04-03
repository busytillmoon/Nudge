"use client";

import { useCallback, useEffect, useState } from "react";
import { getClerkToken } from "@/lib/auth/clerk-token";
import { useToast } from "@/hooks/use-toast";
import type { ReferralEntry } from "@/lib/types";
import { JobStatus, useJobActions } from "@/contexts/JobContext";

type ReferralAggregates = {
  claimed_usd: number;
  pending_usd: number;
  total_usd: number;
};

type ClaimJobResult = {
  job_id: string;
  job_status: JobStatus | "processing";
  message?: string;
};

type ClaimResponse = {
  success?: boolean;
  message?: string;
  data?: {
    claims: Array<{
      chain: string;
      token_contract: string;
      token_decimals: number;
      claimed_tokens_amount: number;
      claimed_usd_value: number;
      tx_hash: string;
      groups: Array<{
        reward_type: string;
        quest_ids: string[];
        source_claim_ids: number[];
      }>;
    }>;
    skipped: Array<{
      chain: string;
      token_contract: string;
      total_usd_value: number;
      min_usd_threshold: number;
      reason: string;
    }>;
  };
  // New-style async job response
  result?: ClaimJobResult;
};

export function useReferralEarnings() {
  const { toast } = useToast();
  const { upsertJob } = useJobActions();

  const [loading, setLoading] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [claimQueued, setClaimQueued] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [referrals, setReferrals] = useState<ReferralEntry[]>([]);
  const [aggregates, setAggregates] = useState<ReferralAggregates | undefined>(
    undefined
  );
  // Removed: fetchReferralSummary - use /user/earnings/summary instead
  // The comprehensive earnings summary endpoint includes all referral data

  const fetchReferralEarnings = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const token = await getClerkToken();
      if (!token) {
        throw new Error("No authentication token found");
      }

      const res = await fetch(
        "/api/user/referral-earnings?sort_by=reward_earned_desc&start=0&limit=50",
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(json?.message || `HTTP ${res.status}`);
      }

      const payload = (json?.data || json?.result) as
        | {
            referrals?: any[];
            total_referrals?: number;
          }
        | undefined;

      if (!payload) {
        throw new Error("Malformed referral earnings response");
      }

      const transformedReferrals: ReferralEntry[] = (payload.referrals || []).map(
        (ref: any): ReferralEntry => ({
          x_handle: ref.x_handle,
          used_time: ref.last_used_time || ref.used_time || null,
          followers_count: ref.followers_count ?? null,
          smart_followers_count: ref.smart_followers_count ?? null,
          reward_earned:
            ref.total_reward ??
            ref.pending_reward ??
            ref.claimed_reward ??
            0,
          claimed_reward: ref.claimed_reward ?? 0,
          pending_reward: ref.pending_reward ?? 0,
          total_reward:
            ref.total_reward ??
            (ref.claimed_reward ?? 0) +
              (ref.pending_reward ?? 0),
          profile_image_url: ref.profile_image_url ?? null,
          remaining_action: ref.remaining_action,
        })
      );

      const aggregatesFromReferrals: ReferralAggregates = transformedReferrals.reduce(
        (acc, ref) => {
          const claimed = ref.claimed_reward ?? 0;
          const pending = ref.pending_reward ?? 0;
          const total =
            ref.total_reward ??
            (ref.claimed_reward ?? 0) + (ref.pending_reward ?? 0);
          return {
            claimed_usd: acc.claimed_usd + claimed,
            pending_usd: acc.pending_usd + pending,
            total_usd: acc.total_usd + total,
          };
        },
        { claimed_usd: 0, pending_usd: 0, total_usd: 0 }
      );

      setReferrals(transformedReferrals);
      setAggregates(aggregatesFromReferrals);
    } catch (e: any) {
      console.error("Error fetching referral earnings", e);
      const message =
        e?.message || "Something went wrong while loading referral earnings";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  const claimReferralEarnings = useCallback(async () => {
    try {
      setClaiming(true);
      setError(null);

      const token = await getClerkToken();
      if (!token) {
        throw new Error("No authentication token found");
      }

      const res = await fetch("/api/user/referral-earnings/claim", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      });

      const json: ClaimResponse = await res.json().catch(() => ({} as any));

      if (!res.ok) {
        throw new Error(json?.message || "Failed to claim referral earnings");
      }

      // New-style async job response (queued / processing / completed / failed)
      if (json.result && json.result.job_status) {
        const { job_id, job_status, message: jobMessage } = json.result;

        if (job_id) {
          upsertJob({
            jobId: job_id,
            jobType: "referral_claim",
            status:
              job_status === "processing"
                ? "processing"
                : (job_status as JobStatus),
          });
        }

        if (job_status === "pending" || job_status === "processing") {
          setClaimQueued(true);
          toast({
            title: "Referral claim queued",
            description:
              jobMessage ||
              json.message ||
              "Your referral claim has been queued and will be processed on-chain shortly.",
          });
        } else if (job_status === "completed") {
          setClaimQueued(false);
          toast({
            title: "Referral claim completed",
            description:
              jobMessage ||
              json.message ||
              "Your referral rewards have been claimed. It may take a moment to reflect on-chain.",
          });
        } else if (job_status === "failed") {
          setClaimQueued(false);
          throw new Error(
            jobMessage || json.message || "Referral claim job failed."
          );
        }
      } else {
        // Legacy immediate-claim response
        if (json.success === false) {
          throw new Error(json?.message || "Failed to claim referral earnings");
        }

        const claims = json.data?.claims ?? [];
        const skipped = json.data?.skipped ?? [];

        if (claims.length > 0) {
          claims.forEach((claim) => {
            toast({
              title: "Referral rewards claimed",
              description: `Claimed $${claim.claimed_usd_value.toFixed(
                3
              )} on ${claim.chain.toUpperCase()} – tx: ${claim.tx_hash.slice(
                0,
                6
              )}...${claim.tx_hash.slice(-4)}`,
            });
          });
        } else {
          toast({
            title: "Nothing to claim",
            description:
              "You have no referral rewards above the claim threshold.",
          });
        }

        if (skipped.length > 0) {
          const totalSkippedUsd = skipped.reduce(
            (sum, s) => sum + (s.total_usd_value || 0),
            0
          );
          const threshold = skipped[0]?.min_usd_threshold ?? 1;

          toast({
            title: "Some rewards not claimed",
            description: `You need at least $${threshold} pending per token to claim. You currently have ~$${totalSkippedUsd.toFixed(
              3
            )} below that threshold.`,
            variant: "destructive",
          });
        }
      }

      await fetchReferralEarnings();

      return json;
    } catch (e: any) {
      console.error("Error claiming referral earnings", e);
      const message =
        e?.message ||
        "Something went wrong while claiming your referral earnings";
      setError(message);
      toast({
        title: "Claim failed",
        description: message,
        variant: "destructive",
      });
      throw e;
    } finally {
      setClaiming(false);
    }
  }, [fetchReferralEarnings, toast, upsertJob]);

  useEffect(() => {
    fetchReferralEarnings();
  }, [fetchReferralEarnings]);

  return {
    referrals,
    aggregates,
    // Removed: summary, summaryLoading - use /user/earnings/summary endpoint instead
    loading,
    claiming,
    claimQueued,
    error,
    refetchReferralEarnings: fetchReferralEarnings,
    // Removed: refetchReferralSummary - use /user/earnings/summary endpoint instead
    claimReferralEarnings,
  };
}


