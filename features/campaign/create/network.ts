export function isExpectedEvmNetwork(
  walletChainId: bigint,
  expectedChainId?: number | null,
): boolean {
  if (expectedChainId == null) {
    return false;
  }

  return walletChainId === BigInt(expectedChainId);
}

export function getSwitchNetworkButtonText(chainName?: string | null): string {
  const normalizedName = String(chainName || "").trim();

  if (!normalizedName) {
    return "Switch Network";
  }

  return `Switch to ${normalizedName}`;
}
