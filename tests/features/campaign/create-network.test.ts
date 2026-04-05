import { describe, expect, it } from "vitest";
import {
  getSwitchNetworkButtonText,
  isExpectedEvmNetwork,
} from "@/features/campaign/create/network";

describe("campaign create network helpers", () => {
  it("[campaign-create-network-matches-selected-evm-chain] matches the connected EVM chain against the selected chain id", () => {
    expect(isExpectedEvmNetwork(BigInt(296), 296)).toBe(true);
    expect(isExpectedEvmNetwork(BigInt(8453), 296)).toBe(false);
    expect(isExpectedEvmNetwork(BigInt(296), undefined)).toBe(false);
  });

  it("[campaign-create-network-switch-label-uses-selected-chain] uses the selected chain name in the switch CTA", () => {
    expect(getSwitchNetworkButtonText("Hedera Testnet")).toBe(
      "Switch to Hedera Testnet",
    );
    expect(getSwitchNetworkButtonText("Base")).toBe("Switch to Base");
    expect(getSwitchNetworkButtonText("")).toBe("Switch Network");
  });
});
