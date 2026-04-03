// @vitest-environment jsdom

import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QuestDetailsTab } from "@/app/studio/campaigns/[questId]/-components/tabs/QuestDetailsTab";

const mocks = vi.hoisted(() => ({
  fetch: vi.fn(),
  toast: vi.fn(),
  getClerkToken: vi.fn(async () => "test-token"),
  login: vi.fn(),
  routerPush: vi.fn(),
  openWalletDialog: vi.fn(),
  onQuestUpdate: vi.fn(async () => {}),
  setOptimisticUnderReview: vi.fn(),
  setUnderReviewTimers: vi.fn(),
  setShowCelebrationModal: vi.fn(),
  handleTaskVerification: vi.fn(),
  handleRetryVerification: vi.fn(),
  handleRaffleDistribution: vi.fn(),
  handleCustomTaskSubmit: vi.fn(),
  setContentLabOpen: vi.fn(),
  setSelectedTaskForContentLab: vi.fn(),
  setCustomTaskModalOpen: vi.fn(),
  setSelectedCustomTask: vi.fn(),
}));

vi.stubGlobal("fetch", mocks.fetch);

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mocks.routerPush,
  }),
}));

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({
    toast: mocks.toast,
  }),
}));

vi.mock("@/lib/auth/clerk-token", () => ({
  getClerkToken: mocks.getClerkToken,
}));

vi.mock("@/contexts/WalletDialogContext", () => ({
  useWalletDialog: () => ({
    openWalletDialog: mocks.openWalletDialog,
  }),
}));

vi.mock("@/hooks/useTwitterDatabaseSync", () => ({
  useTwitterDatabaseSync: () => ({
    isAuthenticated: true,
    login: mocks.login,
    isProcessing: false,
    getTwitterHandle: () => "dopamyn",
  }),
}));

vi.mock("@/components/TweetHoverLink", () => ({
  default: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));

vi.mock("@/components/ProfileHoverLink", () => ({
  default: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));

vi.mock("@/features/campaign/components/quest-content-lab", () => ({
  default: () => null,
}));

vi.mock("@/features/campaign/components/custom-task-submission-modal", () => ({
  default: () => null,
}));

vi.mock("@/features/campaign/create/components/campaign-user-preview-modal", () => ({
  CampaignUserPreviewModal: () => null,
}));

vi.mock("@/features/campaign/components/modal/celebration-modal", () => ({
  CelebrationModal: () => null,
}));

vi.mock("@/public/icons/XIcon", () => ({
  XIcon: () => <span data-testid="x-icon" />,
}));

vi.mock("@/public/icons/TgIcon", () => ({
  TgIcon: () => <span data-testid="tg-icon" />,
}));

vi.mock("@/features/task/domain/follow-task", () => ({
  Title: ({
    task,
    render,
  }: {
    task: { task_follow_handle?: string };
    render: (args: { handle: string }) => React.ReactNode;
  }) => render({ handle: `@${task.task_follow_handle ?? ""}` }),
}));

vi.mock("@/app/studio/campaigns/[questId]/-components/tabs/hooks/useTaskVerification", () => ({
  useTaskVerification: () => ({
    job: null,
    isDistributing: false,
    optimisticUnderReview: new Set<string>(),
    setOptimisticUnderReview: mocks.setOptimisticUnderReview,
    verifyingTaskIds: new Set<string>(),
    underReviewTimers: {},
    setUnderReviewTimers: mocks.setUnderReviewTimers,
    timerCountdowns: {},
    lastVerificationResponse: null,
    showCelebrationModal: false,
    setShowCelebrationModal: mocks.setShowCelebrationModal,
    rewardStatus: null,
    handleTaskVerification: mocks.handleTaskVerification,
    handleRetryVerification: mocks.handleRetryVerification,
    handleRaffleDistribution: mocks.handleRaffleDistribution,
  }),
}));

vi.mock("@/app/studio/campaigns/[questId]/-components/tabs/hooks/useContentLab", () => ({
  useContentLab: () => ({
    contentLabOpen: false,
    setContentLabOpen: mocks.setContentLabOpen,
    selectedTaskForContentLab: null,
    setSelectedTaskForContentLab: mocks.setSelectedTaskForContentLab,
  }),
}));

vi.mock("@/app/studio/campaigns/[questId]/-components/tabs/hooks/useCustomTask", () => ({
  useCustomTask: () => ({
    customTaskModalOpen: false,
    setCustomTaskModalOpen: mocks.setCustomTaskModalOpen,
    selectedCustomTask: null,
    setSelectedCustomTask: mocks.setSelectedCustomTask,
    isSubmittingCustomTask: false,
    handleCustomTaskSubmit: mocks.handleCustomTaskSubmit,
  }),
}));

const baseUser = {
  x_handle: "dopamyn",
  evm_wallet: "0x123",
  solana_wallet: "",
  celo_wallet: "",
  algorand_wallet: "",
  referral_code: "dope123",
  referral_code_used: "",
  referrals: [],
  partial_referrals: [],
  tg_username: "dopamyn_tg",
};

const baseQuest = {
  id: "quest-1",
  sharable_id: "quest-1",
  creator_x_handle: "dopamyn",
  title: "Quest",
  reward_pool: 100,
  total_users_to_reward: 10,
  start_date: "2026-03-01T00:00:00",
  end_date: "2099-03-30T00:00:00",
  reward_system: "first_come",
  status: "active",
  created_at: "2026-03-01T00:00:00",
  updated_at: "2026-03-01T00:00:00",
  total_claimed: 0,
  total_participants: 0,
  eligibility_type: "filters",
  eligible_kol_list: [],
  tasks: [
    {
      task_id: "task-1",
      task_type: "follow",
      task_follow_handle: "dopamyn_fun",
      user_status: "rejected",
      llm_verification_message:
        "Your profile details may be stale. Refresh your profile and retry verification.",
    },
  ],
  criteria: [],
  kol_data: [],
  is_raffle: false,
  chain: "base",
} as any;

describe("QuestDetailsTab", () => {
  beforeEach(() => {
    mocks.fetch.mockReset();
    mocks.fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({}),
    } as Response);
    mocks.toast.mockReset();
    mocks.getClerkToken.mockReset();
    mocks.getClerkToken.mockResolvedValue("test-token");
    mocks.onQuestUpdate.mockReset();
    mocks.onQuestUpdate.mockResolvedValue(undefined);
  });

  it(
    "[quest-details-tab-profile-refresh] refreshes the viewer profile from the verified-account eligibility banner only",
    async () => {
      render(
        <QuestDetailsTab
          quest={baseQuest}
          isUserEligible={() => false}
          getEligibilityReason={() => ["Account must be verified"]}
          handleTaskStart={vi.fn()}
          user={baseUser as any}
          questId="quest-1"
          onQuestUpdate={mocks.onQuestUpdate}
          onTaskStatusUpdate={vi.fn()}
          login={mocks.login}
          hasAta
        />
      );

      expect(screen.getAllByText("Account must be verified").length).toBeGreaterThan(0);
      expect(screen.getByText("Verification Issue")).toBeInTheDocument();

      const refreshButtons = screen.getAllByRole("button", {
        name: "Refresh profile",
      });
      expect(refreshButtons.length).toBeGreaterThan(0);

      const verificationIssueTitle = screen.getByText("Verification Issue");
      const verificationIssueCard = verificationIssueTitle.closest("div.mt-3");
      if (verificationIssueCard) {
        expect(
          within(verificationIssueCard).queryByRole("button", {
            name: "Refresh profile",
          })
        ).not.toBeInTheDocument();
      }

      fireEvent.click(refreshButtons[0]);

      await waitFor(() => {
        expect(mocks.fetch).toHaveBeenCalledWith("/api/auth/refresh-profile", {
          method: "POST",
          headers: { Authorization: "Bearer test-token" },
        });
      });

      await waitFor(() => {
        expect(mocks.onQuestUpdate).toHaveBeenCalledTimes(1);
      });

      expect(mocks.toast).toHaveBeenCalledWith({
        title: "Profile refreshed",
        description: "Your X profile details have been updated. Retry verification if needed.",
      });
    },
    15000
  );
});
