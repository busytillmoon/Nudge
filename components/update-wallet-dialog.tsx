import { PopoverContent } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { useUser } from "@/lib/auth/context/user-context";
import { getClerkToken } from "@/lib/auth/clerk-token";
import { useToast } from "@/hooks/use-toast";

import { CheckIcon, CircleHelpIcon, Loader2 } from "@/components/icons";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { WalletShadowIcon } from "@/components/icons/wallet-icon";
import AlertFillIcon from "@/components/icons/alert-fill-icon";
import { BlockChainStashIcon } from "@/components/icons/block-chains-stash-icon";

const HEADER_PANEL_CLASSNAME = "rounded-[16px] px-3 py-2.5";
const SECTION_LABEL_CLASSNAME =
  "px-0.5 text-[12px] font-medium leading-4 text-tertiary-text";
const FIELD_INPUT_CLASSNAME =
  "h-10 rounded-[16px] border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] px-3.5 text-[13px] text-primary-text shadow-[var(--table-chip-shadow)] placeholder:text-tertiary-text focus-visible:ring-0";

function Header() {
  const { user } = useUser();

  const walletAddrList = [user?.evm_wallet, user?.solana_wallet];
  const total = walletAddrList.length;
  const has = walletAddrList.filter((addr) => !!addr).length;
  const summary =
    has === total
      ? "All reward wallets are connected"
      : has === 0
        ? "Add a wallet to claim rewards"
        : `${has}/${total} connected for reward claims`;

  return (
    <div className={HEADER_PANEL_CLASSNAME}>
      <div className="flex items-start gap-3">
        {has === total ? (
          <span className="relative flex size-10 shrink-0 items-center justify-center text-green">
            <WalletShadowIcon className="h-8 w-8" />
            <span className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-current">
              <CheckIcon className="h-2.5 w-2.5 text-white" />
            </span>
          </span>
        ) : (
          <span className="relative flex size-10 shrink-0 items-center justify-center text-red">
            <WalletShadowIcon className="h-8 w-8" />
            <AlertFillIcon className="absolute -right-0.5 -top-0.5" />
          </span>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[15px] font-semibold text-primary-text">
              Recipient wallets
            </p>
            <span className="text-[15px] font-semibold text-secondary-text">
              {has}/{total}
            </span>
          </div>
          <p className="mt-0.5 text-[13px] leading-5 text-secondary-text">
            {summary}
          </p>
        </div>
      </div>
    </div>
  );
}
export function UpdateWalletDialog({
  onClose, open,
}: {
  onClose: () => void;
  open: boolean;
}) {
  const { user, refreshUser } = useUser();
  const { toast } = useToast();
  const [evmWallet, setEvmWallet] = useState(user?.evm_wallet || "");
  const [solanaWallet, setSolanaWallet] = useState(user?.solana_wallet || "");
  const [celoWallet, setCeloWallet] = useState(user?.celo_wallet || "");
  const [algorandWallet, setAlgorandWallet] = useState(
    user?.algorand_wallet || ""
  );
  const [isLoading, setIsLoading] = useState(false);

  // Sync state with user data when dialog opens or user changes
  useEffect(() => {
    if (open && user) {
      setEvmWallet(user.evm_wallet || "");
      setSolanaWallet(user.solana_wallet || "");
      setCeloWallet(user.celo_wallet || "");
      setAlgorandWallet(user.algorand_wallet || "");
    }
  }, [open, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Create payload with only non-empty wallet addresses
      const payload: {
        evm_wallet?: string;
        solana_wallet?: string;
        celo_wallet?: string;
        algorand_wallet?: string;
      } = {};
      if (evmWallet.trim()) {
        payload.evm_wallet = evmWallet;
      }
      if (solanaWallet.trim()) {
        payload.solana_wallet = solanaWallet;
      }
      if (celoWallet.trim()) {
        payload.celo_wallet = celoWallet;
      }
      if (algorandWallet.trim()) {
        payload.algorand_wallet = algorandWallet;
      }

      const token = await getClerkToken();
      if (!token) {
        throw new Error("No token found");
      }

      const response = await fetch("/api/user/update-user", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      }).then((res) => {
        if (!res.ok) {
          return res.json().then((err) => {
            throw new Error(err.error || "Failed to update wallet addresses");
          });
        }
        return res.json();
      });

      if (response.result) {
        toast({
          title: "Success",
          description: "Wallet addresses updated successfully",
        });
        await refreshUser();
        onClose();
      }
    } catch (error: any) {
      // Reset input fields on error
      setEvmWallet(user?.evm_wallet || "");
      setSolanaWallet(user?.solana_wallet || "");
      setCeloWallet(user?.celo_wallet || "");
      setAlgorandWallet(user?.algorand_wallet || "");
      toast({
        title: "Failed to update wallet addresses",
        description: error.message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <PopoverContent
      side="bottom"
      align="end"
      sideOffset={10}
      className="dropdown-surface w-[320px] overflow-hidden rounded-[22px] border border-[var(--table-chip-border)] p-1.5 text-primary-text shadow-[var(--shadow-md)] [&>button]:text-primary-text [&>button]:hover:text-secondary-text"
    >
      <Header />

      <div role="divider" className="mx-1.5 border-b border-subtle-border/80" />

      <form onSubmit={handleSubmit}>
        <div className="space-y-4 px-3 pb-2.5 pt-2.5">
          <section className="space-y-2.5">
            <p className={SECTION_LABEL_CLASSNAME}>Wallets</p>

            <div className="space-y-3">
              <label
                htmlFor="evmWallet"
                className="flex items-center gap-2 text-[13px] font-medium text-primary-text"
              >
                <BlockChainStashIcon className="h-4" />
                EVM
              </label>
              <Input
                id="evmWallet"
                value={evmWallet}
                onChange={(e) => setEvmWallet(e.target.value)}
                placeholder="Paste EVM wallet ID"
                className={FIELD_INPUT_CLASSNAME}
              />
            </div>

            <div role="divider" className="border-b border-subtle-border/80" />

            <div className="space-y-3">
              <label
                htmlFor="solanaWallet"
                className="flex items-center gap-2 text-[13px] font-medium text-primary-text"
              >
                <span className="size-4 rounded-full border border-secondary-bg bg-black p-[3px]">
                  <img src="/sol.svg" alt="Solana" className="size-full" />
                </span>
                Solana
              </label>
              <Input
                id="solanaWallet"
                value={solanaWallet}
                onChange={(e) => setSolanaWallet(e.target.value)}
                placeholder="Paste Solana wallet ID"
                className={FIELD_INPUT_CLASSNAME}
              />
              <p className="flex items-center text-[12px] leading-4 text-secondary-text">
                <CircleHelpIcon className="mr-0.5 size-[1em]" />
                Minimum 0.002 SOL for one-time USDC airdrop fees
              </p>
            </div>
          </section>
        </div>

        <div role="divider" className="mx-1.5 border-b border-subtle-border/80" />

        <div className="px-3 py-2">
          <button
            type="submit"
            className="inline-flex items-center rounded-[12px] px-3 py-2 text-[13px] font-medium text-primary-text transition-colors hover:bg-[color-mix(in_srgb,var(--table-chip-bg)_80%,white_20%)] disabled:pointer-events-none disabled:opacity-40"
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : null}
            Update wallets
          </button>
        </div>
      </form>
    </PopoverContent>
  );
}
