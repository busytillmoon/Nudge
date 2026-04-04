"use client";

import { PrivyProvider as PrivyAuthProvider } from "@privy-io/react-auth";
import { toSolanaWalletConnectors } from "@privy-io/react-auth/solana";
import { createSolanaRpc, createSolanaRpcSubscriptions } from "@solana/kit";
import { ReactNode } from "react";
// Replace this with any of the networks listed at https://viem.sh/docs/chains/introduction#chains
import {base, baseSepolia} from 'viem/chains';
import {
  APP_URL,
  isPrivyAppIdWellFormed,
  resolvePrivyAppId,
} from "@/lib/constants";
interface PrivyProviderProps {
  children: ReactNode;
}

export default function PrivyProvider({ children }: PrivyProviderProps) {
  const appId = resolvePrivyAppId(
    process.env.NEXT_PUBLIC_PRIVY_APP_ID,
    process.env.NODE_ENV,
  );

  if (!isPrivyAppIdWellFormed(appId)) {
    if (process.env.NODE_ENV === "development") {
      console.warn(
        "[Privy] NEXT_PUBLIC_PRIVY_APP_ID must be exactly 25 characters (see Privy dashboard). Wallet features are disabled until it is set.",
      );
    }
    return <>{children}</>;
  }

  return (
    <PrivyAuthProvider
      appId={appId}
      config={{
        // Supported EVM chains (Base Sepolia + Base mainnet)
        supportedChains: [baseSepolia, base],
        defaultChain: base,
        // Only enable wallet connections, disable social auth
        loginMethods: ["wallet"],
        appearance: {
          theme: "light",
          accentColor: "#676FFF",
          logo: `${APP_URL}/dope.png`,
          walletChainType: "ethereum-and-solana",
        },
        embeddedWallets: {
          ethereum: {
            createOnLogin: "users-without-wallets",
          },
          solana: {
            createOnLogin: "users-without-wallets",
          },
        },
        externalWallets: {
          solana: {
            connectors: toSolanaWalletConnectors({
              shouldAutoConnect: false,
            }),
          },
        },
        // Configure Solana RPCs for devnet and mainnet
        solana: {
          rpcs: {
            "solana:mainnet": {
              rpc: createSolanaRpc(
                process.env.NEXT_PUBLIC_SOLANA_MAINNET_RPC_URL ||
                  "https://api.mainnet-beta.solana.com"
              ),
              rpcSubscriptions: createSolanaRpcSubscriptions(
                process.env.NEXT_PUBLIC_SOLANA_MAINNET_RPC_URL?.replace(
                  "http",
                  "ws"
                ) || "wss://api.mainnet-beta.solana.com"
              ),
            },
            "solana:devnet": {
              rpc: createSolanaRpc(
                process.env.NEXT_PUBLIC_SOLANA_DEVNET_RPC_URL || 
                "https://api.devnet.solana.com"
              ),
              rpcSubscriptions: createSolanaRpcSubscriptions(
                process.env.NEXT_PUBLIC_SOLANA_DEVNET_RPC_URL?.replace(
                  "http",
                  "ws"
                ) || "wss://api.devnet.solana.com"
              ),
            },
          },
        },
      }}
    >
      {children}
    </PrivyAuthProvider>
  );
}
