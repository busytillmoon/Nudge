"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { PublicKey } from "@solana/web3.js";
import { useSolanaContract } from "@/hooks/useSolanaContract";
import { QuestDetails, UserType } from "@/lib/types";

const DEFAULT_USDC_MINT_MAINNET =
  process.env.NEXT_PUBLIC_SOLANA_USDC_MINT ||
  "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

interface UseAtaStatusOptions {
  quest: QuestDetails | null;
  user: UserType | null;
}

export function useAtaStatus({ quest, user }: UseAtaStatusOptions) {
  const { ensureUserAtaForMint, hasUserAtaForMint, checkATAExists, wallet } =
    useSolanaContract(
      (process.env.NEXT_PUBLIC_ENABLE_SOLANA_DEVNET === "true"
        ? "devnet"
        : "mainnet") as "mainnet" | "devnet",
    );

  const [ataCheckInProgress, setAtaCheckInProgress] = useState(false);
  const [hasAta, setHasAta] = useState<boolean | null>(null);

  // Compute token address from quest
  const tokenAddress = useMemo(() => {
    if (!quest) return null;
    return (
      (quest as any)?.token_address ||
      (quest as any)?.token_mint ||
      DEFAULT_USDC_MINT_MAINNET
    );
  }, [quest]);

  // Memoize wallet addresses to prevent unnecessary re-renders
  const userSolanaWalletAddress = useMemo(() => {
    if (!user?.solana_wallet) return null;
    if (typeof user.solana_wallet === "string") {
      return user.solana_wallet;
    }
    const walletValue = user.solana_wallet as any;
    return walletValue?.toString?.() || null;
  }, [user?.solana_wallet]);

  const connectedWalletAddress = useMemo(() => {
    return wallet?.publicKey?.toString() || null;
  }, [wallet?.publicKey]);

  // Check if backend indicates missing ATA
  const showMissingAtaBackendFlag = useMemo(() => {
    if (!quest) return false;
    return Array.isArray((quest as any)?.tasks)
      ? (quest as any).tasks.some((t: any) => t?.user_status === "missingATA")
      : (quest as any)?.user_status === "missingATA";
  }, [quest]);

  // Pre-check ATA using stored user.solana_wallet (primary) or connected wallet (fallback)
  useEffect(() => {
    const maybeCheckAta = async () => {
      try {
        if (!quest) return;
        // Only relevant for Solana quests
        if ((quest as any)?.chain !== "solana") {
          setHasAta(true);
          return;
        }

        const ownerAddress = userSolanaWalletAddress || connectedWalletAddress;

        if (!ownerAddress) {
          setHasAta(null);
          return;
        }
        if (tokenAddress && ownerAddress) {
          setAtaCheckInProgress(true);
          const mint = new PublicKey(tokenAddress);
          let exists: boolean = false;
          if (wallet && connectedWalletAddress === ownerAddress) {
            exists = await hasUserAtaForMint(mint);
          } else {
            exists = await checkATAExists(new PublicKey(ownerAddress), mint);
          }
          setHasAta(exists);
        }
      } catch (e) {
        console.warn("ATA pre-check failed", e);
        setHasAta(null);
      } finally {
        setAtaCheckInProgress(false);
      }
    };
    maybeCheckAta();
  }, [
    quest,
    connectedWalletAddress,
    userSolanaWalletAddress,
    hasUserAtaForMint,
    checkATAExists,
    wallet,
    tokenAddress,
  ]);

  // Callback to refresh ATA status
  const refreshAtaStatus = useCallback(async () => {
    if (!quest || (quest as any)?.chain !== "solana") return;

    const ownerAddress = userSolanaWalletAddress || connectedWalletAddress;
    if (!ownerAddress || !tokenAddress) return;

    try {
      setAtaCheckInProgress(true);
      const mint = new PublicKey(tokenAddress);
      let exists: boolean = false;
      if (wallet && connectedWalletAddress === ownerAddress) {
        exists = await hasUserAtaForMint(mint);
      } else {
        exists = await checkATAExists(new PublicKey(ownerAddress), mint);
      }
      setHasAta(exists);
    } catch (e) {
      console.warn("ATA refresh failed", e);
    } finally {
      setAtaCheckInProgress(false);
    }
  }, [
    quest,
    connectedWalletAddress,
    userSolanaWalletAddress,
    hasUserAtaForMint,
    checkATAExists,
    wallet,
    tokenAddress,
  ]);

  // Wrapper for ensureUserAtaForMint that updates local state
  const createAta = useCallback(async () => {
    if (!tokenAddress) throw new Error("Missing token mint address");
    if (connectedWalletAddress !== userSolanaWalletAddress) {
      throw new Error(
        "Please connect your registered Solana wallet to proceed",
      );
    }

    const sig = await ensureUserAtaForMint(new PublicKey(tokenAddress));
    if (sig) {
      setHasAta(true);
    }
    return sig;
  }, [
    tokenAddress,
    connectedWalletAddress,
    userSolanaWalletAddress,
    ensureUserAtaForMint,
  ]);

  return {
    hasAta,
    ataCheckInProgress,
    userSolanaWalletAddress,
    connectedWalletAddress,
    tokenAddress,
    showMissingAtaBackendFlag,
    wallet,
    ensureUserAtaForMint,
    refreshAtaStatus,
    createAta,
  };
}
