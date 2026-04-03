"use client";

import { Button } from "@/components/ui/button";
import { QuestDetails } from "@/lib/types";

interface SolanaAtaBannerProps {
  quest: QuestDetails;
  hasAta: boolean | null;
  ataCheckInProgress: boolean;
  userSolanaWalletAddress: string | null;
  connectedWalletAddress: string | null;
  showMissingAtaBackendFlag: boolean;
  wallet: any;
  onConnectWallet: () => void;
  onCreateAta: () => Promise<string | null>;
}

export function SolanaAtaBanner({
  quest,
  hasAta,
  ataCheckInProgress,
  userSolanaWalletAddress,
  connectedWalletAddress,
  showMissingAtaBackendFlag,
  wallet,
  onConnectWallet,
  onCreateAta,
}: SolanaAtaBannerProps) {
  const isSolanaQuest = (quest as any)?.chain === "solana";

  // Only show banner if:
  // 1. User has no wallet, OR
  // 2. User has wallet but ATA is confirmed missing (hasAta === false), OR
  // 3. Backend says missing ATA and we haven't confirmed it exists yet
  const shouldOfferAtaBanner =
    isSolanaQuest &&
    (!userSolanaWalletAddress ||
      (userSolanaWalletAddress && hasAta === false) ||
      (userSolanaWalletAddress &&
        showMissingAtaBackendFlag &&
        hasAta !== true));

  const walletMatches =
    !!connectedWalletAddress &&
    !!userSolanaWalletAddress &&
    connectedWalletAddress === userSolanaWalletAddress;

  const showWalletMismatch =
    wallet &&
    connectedWalletAddress &&
    userSolanaWalletAddress &&
    !walletMatches;

  const handleCreateAta = async () => {
    try {
      await onCreateAta();
    } catch (e) {
      console.error("Failed to create ATA", e);
    }
  };

  if (!shouldOfferAtaBanner) return null;

  return (
    <div className="max-w-6xl mx-auto my-2 sm:mb-6 px-4">
      <div className="bg-yellow-bg border border-yellow rounded-md p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="text-yellow text-sm">
          {!userSolanaWalletAddress ? (
            "Add a Solana wallet to receive rewards."
          ) : showWalletMismatch ? (
            <>
              Your connected wallet doesn&apos;t match the wallet added.
              <br />
              Switch in your connected solana wallet (e.g. Phantom) manually if
              this button doesn&apos;t work.
            </>
          ) : hasAta === false ? (
            walletMatches ? (
              "Your associated token account for this campaign's token is missing. Create it to receive rewards."
            ) : (
              "Please connect your registered Solana wallet to create the token account and receive rewards."
            )
          ) : (
            "We could not confirm your token account. Connect your wallet to proceed."
          )}
        </div>
        <div
          className={`flex ${
            showWalletMismatch ? "flex-col items-end" : "items-center"
          } gap-2`}
        >
          {!wallet ? (
            <Button onClick={onConnectWallet}  variant="secondary">
              Connect Wallet
            </Button>
          ) : showWalletMismatch ? (
            <Button onClick={onConnectWallet}  variant="secondary">
              Switch Wallet
            </Button>
          ) : (
            <Button
              disabled={
                ataCheckInProgress ||
                !connectedWalletAddress ||
                connectedWalletAddress !== userSolanaWalletAddress
              }
              onClick={handleCreateAta}
              
              variant="secondary"
            >
              Create Token Account
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
