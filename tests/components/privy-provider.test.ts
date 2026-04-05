import { describe, expect, it } from "vitest";
import { base, baseSepolia, hederaTestnet } from "viem/chains";
import { getPrivyConfig } from "@/components/PrivyProvider";

describe("getPrivyConfig", () => {
  it("[privy-provider-supports-hedera-testnet] includes Hedera testnet alongside the existing EVM chains", () => {
    const config = getPrivyConfig();

    expect(config.supportedChains).toEqual(
      expect.arrayContaining([baseSepolia, base, hederaTestnet])
    );
    expect(config.defaultChain).toBe(base);
    expect(config.appearance.walletChainType).toBe("ethereum-and-solana");
  });
});
