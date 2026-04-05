// @vitest-environment jsdom

import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useOnboardingDmCampaignLauncher } from "@/features/onboarding/hooks/useOnboardingDmCampaignLauncher";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  toast: vi.fn(),
  connectWallet: vi.fn(),
  switchChain: vi.fn(),
  useMultiChainQuest: vi.fn(),
  createMultiChainQuest: vi.fn(),
  approveTokens: vi.fn(),
  checkAllowance: vi.fn(),
  getNetwork: vi.fn(),
  getClerkToken: vi.fn(),
  fetch: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mocks.push,
  }),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({
    toast: mocks.toast,
  }),
}));

vi.mock("@/lib/auth/clerk-token", () => ({
  getClerkToken: mocks.getClerkToken,
}));

vi.mock("@/hooks/useMultiChainQuest", () => ({
  useMultiChainQuest: mocks.useMultiChainQuest,
}));

vi.mock("@privy-io/react-auth", () => ({
  useConnectWallet: () => ({
    connectWallet: mocks.connectWallet,
  }),
  useWallets: () => ({
    wallets: [
      {
        type: "ethereum",
        switchChain: mocks.switchChain,
      },
    ],
  }),
}));

describe("useOnboardingDmCampaignLauncher", () => {
  beforeEach(() => {
    mocks.push.mockReset();
    mocks.toast.mockReset();
    mocks.connectWallet.mockReset().mockResolvedValue(undefined);
    mocks.switchChain.mockReset().mockResolvedValue(undefined);
    mocks.createMultiChainQuest.mockReset().mockResolvedValue({
      txHash: "0xabc123",
    });
    mocks.approveTokens.mockReset().mockImplementation(async (_tokenAddress, _amount, onStepChange) => {
      onStepChange("Approving payment...", "success", "Token approval successful!");
    });
    mocks.checkAllowance.mockReset().mockResolvedValue(false);
    mocks.getNetwork.mockReset().mockResolvedValue({
      chainId: BigInt(296),
    });
    mocks.getClerkToken.mockReset().mockResolvedValue("clerk-token");
    mocks.fetch.mockReset();
    mocks.useMultiChainQuest.mockReset().mockReturnValue({
      createMultiChainQuest: mocks.createMultiChainQuest,
      approveTokens: mocks.approveTokens,
      checkAllowance: mocks.checkAllowance,
      walletProvider: {
        getNetwork: mocks.getNetwork,
      },
    });

    vi.stubGlobal("fetch", mocks.fetch);
  });

  it("[onboarding-dm-launcher-uses-hedera-testnet] creates and finalizes the onboarding DM campaign on Hedera testnet", async () => {
    mocks.fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: {
            id: "quest-123",
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
        }),
      });

    const { result } = renderHook(() => useOnboardingDmCampaignLauncher());

    await act(async () => {
      await result.current.launchCampaign({
        handle: "dopamynhq",
        budgetAmount: 50,
        messageTemplate: "Hey {{handle}}, quick intro from onboarding.",
        recipientCount: 500,
      });
    });

    await waitFor(() => {
      expect(mocks.fetch).toHaveBeenCalledTimes(2);
    });

    expect(mocks.useMultiChainQuest).toHaveBeenCalledWith("hedera-testnet");
    expect(mocks.switchChain).not.toHaveBeenCalled();

    const createRequest = mocks.fetch.mock.calls[0];
    expect(createRequest?.[0]).toBe("/api/quests/null/addons/action");
    expect(createRequest?.[1]?.method).toBe("POST");
    expect(createRequest?.[1]?.headers?.Authorization).toBe("Bearer clerk-token");

    const createBody = JSON.parse(String(createRequest?.[1]?.body));
    expect(createBody.blockchain).toBe("hedera");
    expect(createBody.token_address).toBe("0x0000000000000000000000000000000000068cda");

    expect(mocks.createMultiChainQuest).toHaveBeenCalledWith(
      expect.objectContaining({
        questId: "quest-123",
        tokenAddress: "0x0000000000000000000000000000000000068cda",
      })
    );

    const finalizeRequest = mocks.fetch.mock.calls[1];
    expect(finalizeRequest?.[0]).toBe("/api/quests/quest-123");
    const finalizeBody = JSON.parse(String(finalizeRequest?.[1]?.body));
    expect(finalizeBody).toMatchObject({
      status: "active",
      txn_hash: "0xabc123",
      contract_status: 1,
      blockchain: "hedera",
    });

    expect(mocks.toast).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "DM campaign launched",
        description: "Your onboarding DM campaign is live on Hedera Testnet.",
      })
    );
    expect(result.current.transactionError).toBeNull();
  });
});
