"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getClerkToken } from "@/lib/auth/clerk-token";
import { useUser } from "@/lib/auth/context/user-context";
import { useToast } from "@/hooks/use-toast";
import { useTwitterDatabaseSync } from "@/hooks/useTwitterDatabaseSync";
import { HelpCircle, Loader2 } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useEffect, useState, useRef } from "react";

export default function AddWalletsPage() {
  const { user, refreshUser } = useUser();
  const { isAuthenticated, isLoading: authLoading } = useTwitterDatabaseSync();
  const { toast } = useToast();
  const router = useRouter();
  const [evmWallet, setEvmWallet] = useState("");
  const [solanaWallet, setSolanaWallet] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const previousPathRef = useRef<string | null>(null);

  // Store the previous page path when component mounts
  useEffect(() => {
    if (typeof window !== "undefined") {
      // Store the referrer or use a default fallback
      const referrer = document.referrer;
      const currentPath = window.location.pathname;

      // If we have a referrer and it's not the same as current path, store it
      if (referrer && !referrer.includes(currentPath)) {
        try {
          const referrerUrl = new URL(referrer);
          previousPathRef.current = referrerUrl.pathname;
        } catch {
          // If URL parsing fails, try to extract pathname manually
          const match = referrer.match(/https?:\/\/[^\/]+(\/.*)/);
          if (match) {
            previousPathRef.current = match[1];
          }
        }
      }

      // Fallback: check if there's a stored return path in sessionStorage
      const storedReturnPath = sessionStorage.getItem("wallet_return_path");
      if (storedReturnPath) {
        previousPathRef.current = storedReturnPath;
      }
    }
  }, []);

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/");
    }
  }, [authLoading, isAuthenticated, router]);

  // Load existing wallet addresses if any
  useEffect(() => {
    if (user) {
      setEvmWallet(user.evm_wallet || "");
      setSolanaWallet(user.solana_wallet || "");
    }
  }, [user]);

  const handleCancel = () => {
    // Go back to previous page or fallback to campaigns
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push(previousPathRef.current || "/studio/campaigns");
    }
  };

  const handleNext = async (e?: React.FormEvent) => {
    if (e) {
      e.preventDefault();
    }

    // Check if at least one wallet is provided
    if (!evmWallet.trim() && !solanaWallet.trim()) {
      toast({
        title: "Error",
        description: "Please add at least one wallet address",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      const payload: {
        evm_wallet?: string;
        solana_wallet?: string;
      } = {};

      if (evmWallet.trim()) {
        payload.evm_wallet = evmWallet.trim();
      }
      if (solanaWallet.trim()) {
        payload.solana_wallet = solanaWallet.trim();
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
        await refreshUser();
        toast({
          title: "Success",
          description: "Wallet addresses added successfully",
        });
        // Small delay to show the toast, then redirect back
        setTimeout(() => {
          if (typeof window !== "undefined" && window.history.length > 1) {
            router.back();
          } else {
            router.push(previousPathRef.current || "/studio/campaigns");
          }
        }, 500);
      }
    } catch (error: any) {
      toast({
        title: "Failed to add wallet addresses",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Show loading state while checking authentication or user data
  if (authLoading || !user) {
    return (
      <div className="h-screen-minus-header bg-primary-bg flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-text mx-auto mb-4"></div>
          <p className="text-secondary-text">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen-minus-header bg-primary-bg flex flex-col">
      <div className="max-w-2xl mx-auto px-4 py-12 flex-1 pb-32">
        {/* Heading */}
        <h1 className="text-4xl font-bold text-primary-text mb-8">
          Add wallets
        </h1>

        <form onSubmit={handleNext} className="space-y-8">
          {/* EVM Wallet Section */}
          <div className="space-y-3">
            <label
              htmlFor="evmWallet"
              className="flex items-center gap-2 text-sm font-medium text-primary-text"
            >
              <img src="/eth.svg" alt="EVM" className="w-5 h-5" />
              EVM
            </label>
            <Input
              id="evmWallet"
              value={evmWallet}
              onChange={(e) => setEvmWallet(e.target.value)}
              placeholder="Paste EVM wallet ID"
              className="bg-white border-neutral-border text-primary-text placeholder:text-secondary-text focus:border-primary-border"
            />
          </div>

          {/* Solana Wallet Section */}
          <div className="space-y-3">
            <label
              htmlFor="solanaWallet"
              className="flex items-center gap-2 text-sm font-medium text-primary-text"
            >
              <img src="/sol.svg" alt="Solana" className="w-5 h-5" />
              Solana
            </label>
            <Input
              id="solanaWallet"
              value={solanaWallet}
              onChange={(e) => setSolanaWallet(e.target.value)}
              placeholder="Paste Solana wallet ID"
              className="bg-white border-neutral-border text-primary-text placeholder:text-secondary-text focus:border-primary-border"
            />
            {/* Info Note */}
            <div className="flex items-start gap-2 text-sm text-secondary-text">
              <HelpCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <p>Minimum 0.002 SOL for one-time USDC airdrop fees</p>
            </div>
          </div>
        </form>
      </div>

      {/* Fixed Action Buttons at Bottom */}
      <div className="fixed bottom-4 left-0 right-0 bg-primary-bg px-4 py-4">
        <div className="max-w-2xl mx-auto flex items-center gap-4">
          <Button
            type="button"
            onClick={handleCancel}
            variant={"secondary"}
            className="w-full text-primary-text hover:text-secondary-text transition-colors"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => handleNext()}
            disabled={isLoading}
            className="w-full text-md"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                Saving...
              </>
            ) : (
              <>
                Save <span className="ml-1">→</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
