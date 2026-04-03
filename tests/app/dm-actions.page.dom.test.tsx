// @vitest-environment jsdom

import React from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import DmActionsPage from "@/app/dm-actions/page";

const mocks = vi.hoisted(() => {
  const previewTarget = {
    target_id: 101,
    target_key: "eligiblefounder",
    target_payload: {
      display_name: "Eligible Founder",
      profile_image_url:
        "https://pbs.twimg.com/profile_images/1234567890/eligiblefounder_normal.jpg",
    },
  };

  return {
    toast: vi.fn(),
    reserveMutateAsync: vi.fn(),
    executeMutateAsync: vi.fn(),
    claimMutateAsync: vi.fn(),
    claimQuestMutateAsync: vi.fn(),
    unreserveMutateAsync: vi.fn(),
    scheduleAllMutateAsync: vi.fn(),
    feedItems: [] as Array<Record<string, unknown>>,
    dmEarnings: undefined as undefined | Record<string, unknown>,
    dmEarningsIsLoading: false,
    xdmJobTotalRecipients: 3,
    feedItem: {
      quest_id: "quest-1",
      title: "Growth Sprint",
      creator_x_handle: "dopamyn",
      status: "active",
      start_date: "2026-03-26T00:00:00Z",
      end_date: "2026-03-31T00:00:00Z",
      parent_quest_id: "parent-quest-1",
      chain: "base",
      reward_pool: 100,
      total_users_to_reward: 20,
      action_kind: "x_dm" as const,
      reward_timing: "instant" as const,
      assignment_mode: "exclusive_target",
      max_actions_per_user: 5,
      required_actions_per_target: 1,
      instructions: "Send the preset.",
      default_message: "Hey there, you are eligible for this campaign.",
      reward_per_action: 0.75,
      dope_points_per_action: 12,
      config_json: {},
      eligibility: {
        is_eligible: true,
      },
      progress: {
        completed_actions: 0,
        remaining_actions: 5,
        max_actions_per_user: 5,
        total_targets: 3,
        completed_targets: 0,
        available_targets: 3,
      },
      quest_completion: {
        claim_open: false,
        all_targets_completed: false,
        end_date_reached: false,
        status: "active",
      },
      pending_claims: {
        count: 0,
        usd_value: 0,
        tokens_amount: 0,
      },
      can_participate: true,
      active_reservation: null,
      preview_targets: [previewTarget],
    },
    previewTarget,
  };
});

vi.mock("@/features/action-campaigns/api", () => ({
  useActionCampaignFeed: () => ({
    data: {
      items: mocks.feedItems,
      count: mocks.feedItems.length,
      limit: 30,
      offset: 0,
    },
    isLoading: false,
    isRefetching: false,
    error: null,
  }),
  useDmActionEarnings: () => ({
    data: mocks.dmEarnings,
    isLoading: mocks.dmEarningsIsLoading,
    isFetching: mocks.dmEarningsIsLoading,
    isFetched: !mocks.dmEarningsIsLoading,
    isError: false,
    error: null,
  }),
  useReserveNextTarget: () => ({
    isPending: false,
    variables: undefined,
    mutateAsync: mocks.reserveMutateAsync,
  }),
  useExecuteTargetAction: () => ({
    isPending: false,
    variables: undefined,
    mutateAsync: mocks.executeMutateAsync,
  }),
  useClaimAllEarnings: () => ({
    isPending: false,
    mutateAsync: mocks.claimMutateAsync,
  }),
  useClaimQuestEarnings: () => ({
    isPending: false,
    mutateAsync: mocks.claimQuestMutateAsync,
  }),
  useScheduleAllTargets: () => ({
    isPending: false,
    variables: undefined,
    mutateAsync: mocks.scheduleAllMutateAsync,
  }),
  useUnreserveTarget: () => ({
    isPending: false,
    mutateAsync: mocks.unreserveMutateAsync,
  }),
}));

// useXdmStatus and useXdmJob are mocked together in the @/features/xdm/api mock above

vi.mock("@/features/xdm/components", () => ({
  ConnectDmButton: (props: React.ComponentProps<"button">) => (
    <button type="button" {...props}>
      Connect DM
    </button>
  ),
}));

vi.mock("@/features/xdm/api", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    useXdmStatus: () => ({
      data: {
        accounts: [
          {
            x_id: "owner-1",
            x_handle: "ownerhandle",
            dm_connected: true,
            scopes: "dm.write",
            daily_sent: 2,
            daily_limit: 10,
            daily_remaining: 8,
          },
        ],
      },
      isLoading: false,
    }),
    useXdmJob: () => ({
      data: {
        job_id: "job-123",
        status: "in_progress",
        total_recipients: mocks.xdmJobTotalRecipients,
        sent_count: 0,
        failed_count: 0,
        created_at: "2026-03-30T00:00:00Z",
      },
      isLoading: false,
      error: null,
    }),
  };
});

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({
    toast: mocks.toast,
  }),
}));

vi.mock("@/lib/auth/context/user-context", () => ({
  useUser: () => ({
    user: {
      x_handle: "ownerhandle",
      referral_code: "doperef",
      profile_image_url: "",
    },
  }),
}));

vi.mock("@/lib/profile-image", () => ({
  getBestProfileImageUrl: (url?: string | null) =>
    typeof url === "string" ? url.replace("_normal", "_400x400") : "",
}));

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <DmActionsPage />
    </QueryClientProvider>,
  );
}

describe("DmActionsPage", () => {
  beforeEach(() => {
    vi.spyOn(Date, "now").mockReturnValue(new Date("2026-03-30T00:00:00Z").getTime());
    const mem = new Map<string, string>();
    const ls = {
      getItem: (k: string) => (mem.has(k) ? mem.get(k)! : null),
      setItem: (k: string, v: string) => {
        mem.set(k, v);
      },
      removeItem: (k: string) => {
        mem.delete(k);
      },
      clear: () => {
        mem.clear();
      },
      key: (i: number) => Array.from(mem.keys())[i] ?? null,
      get length() {
        return mem.size;
      },
    };
    Object.defineProperty(window, "localStorage", {
      value: ls,
      configurable: true,
      writable: true,
    });
    window.localStorage.removeItem("dopamyn.dm-scheduled-jobs");
    window.localStorage.removeItem("dopamyn.dm-scheduled-handles");
    mocks.toast.mockReset();
    mocks.executeMutateAsync.mockReset();
    mocks.claimMutateAsync.mockReset();
    mocks.claimQuestMutateAsync.mockReset();
    mocks.unreserveMutateAsync.mockReset();
    mocks.scheduleAllMutateAsync.mockReset().mockResolvedValue({
      job_id: "job-123",
      scheduled_count: 3,
    });
    mocks.dmEarnings = undefined;
    mocks.dmEarningsIsLoading = false;
    mocks.xdmJobTotalRecipients = 3;
    mocks.feedItems = [mocks.feedItem];
    mocks.feedItem.active_reservation = null;
    mocks.feedItem.progress = {
      completed_actions: 0,
      remaining_actions: 5,
      max_actions_per_user: 5,
      total_targets: 3,
      completed_targets: 0,
      available_targets: 3,
    };
    mocks.previewTarget.target_payload.profile_image_url =
      "https://pbs.twimg.com/profile_images/1234567890/eligiblefounder_normal.jpg";
    mocks.feedItem.preview_targets = [mocks.previewTarget];
    mocks.reserveMutateAsync.mockReset().mockResolvedValue({
      quest_id: "quest-1",
      has_target: true,
      target: {
        ...mocks.previewTarget,
        reservation_expires_at: "2026-03-30T12:00:00Z",
      },
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("[dm-actions-quick-task-card-copy] shows DM tasks inside a grouped campaign card layout", () => {
    renderPage();

    expect(
      screen.getByRole("heading", { name: "DM Actions" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Remaining DMs")).toBeInTheDocument();
    expect(screen.getByText("8/10")).toBeInTheDocument();
    expect(screen.queryByText("@ownerhandle")).not.toBeInTheDocument();
    expect(screen.queryByText("Connected")).not.toBeInTheDocument();
    expect(screen.getByText("Growth Sprint")).toBeInTheDocument();
    expect(screen.getByText("3 tasks")).toBeInTheDocument();
    expect(screen.getByLabelText(/Total listed reward/i)).toHaveTextContent("2.25 USDC");
    const pageSummary = screen.getByLabelText("Quick DM tasks summary");
    expect(within(pageSummary).getByText("3")).toBeInTheDocument();
    expect(within(pageSummary).getByText(/tasks available/i)).toBeInTheDocument();
    expect(within(pageSummary).getByText("2.25 USDC")).toBeInTheDocument();
    expect(within(pageSummary).getByText(/waiting to be claimed/i)).toBeInTheDocument();
    expect(within(pageSummary).getByRole("combobox")).toHaveTextContent(/Sort by/i);
    expect(screen.getByRole("button", { name: "DM All" })).toHaveClass("h-7");
    expect(screen.getByText("@eligiblefounder")).toBeInTheDocument();
    expect(screen.getAllByText("Additional recipient")).toHaveLength(2);
    expect(screen.queryByText(/more eligible participant/i)).not.toBeInTheDocument();
    expect(screen.getAllByText("0.75 USDC")).toHaveLength(3);
    expect(within(screen.getByLabelText("Total listed reward: 2.25 USDC")).getByRole("img", {
      name: "USDC",
    })).toHaveAttribute("src", "/usd_base.svg");
  });

  it("[dm-actions-earnings-card-always-visible] shows the earnings card immediately and renders skeleton metrics while loading", () => {
    mocks.dmEarnings = undefined;
    mocks.dmEarningsIsLoading = true;

    renderPage();

    const card = screen.getByTestId("dm-earnings-card");
    expect(card).toBeInTheDocument();
    expect(within(card).getByText("Your DM Earnings")).toBeInTheDocument();
    expect(within(card).getByRole("button", { name: "Detailed Earning Report" })).toBeDisabled();
    expect(card.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
  });

  it("[dm-actions-expand-slots-when-feed-shows-more-previews] expands to one card per preview when available_targets is lower than the preview list", () => {
    const secondPreview = {
      target_id: 102,
      target_key: "seconduser",
      target_payload: { display_name: "Second User" },
    };
    mocks.feedItem.preview_targets = [mocks.previewTarget, secondPreview];
    mocks.feedItem.progress = {
      ...mocks.feedItem.progress,
      available_targets: 1,
      total_targets: 2,
      remaining_actions: 1,
    };

    renderPage();

    expect(screen.getByText("2 tasks")).toBeInTheDocument();
    expect(screen.getByText("@eligiblefounder")).toBeInTheDocument();
    expect(screen.getByText("@seconduser")).toBeInTheDocument();
    expect(screen.queryByText(/more eligible participant/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Total listed reward/i)).toHaveTextContent("1.5 USDC");
    expect(screen.getByLabelText("Quick DM tasks summary")).toHaveTextContent(
      "1.5 USDC waiting to be claimed"
    );
    expect(screen.queryByRole("button", { name: "DM All" })).not.toBeInTheDocument();
    expect(
      screen.getAllByText("Hey there, you are eligible for this campaign."),
    ).toHaveLength(2);
    expect(screen.getAllByText("0.75 USDC")).toHaveLength(2);
    expect(
      screen.getByRole("button", { name: "DM @eligiblefounder" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "DM @seconduser" }),
    ).toBeInTheDocument();
  });

  it("[dm-actions-fallback-avatar-image] uses a generated avatar when the X profile image is missing", () => {
    mocks.previewTarget.target_payload.profile_image_url = "";

    renderPage();

    expect(
      screen.getByRole("img", { name: "@eligiblefounder" }),
    ).toHaveAttribute("src", expect.stringMatching(/^data:image\/svg\+xml;charset=UTF-8,/));
  });

  it("[dm-actions-campaign-grouping] groups DM tasks by campaign with an accordion header and inline DM All action", async () => {
    const user = userEvent.setup();
    const secondTarget = {
      target_id: 202,
      target_key: "chainbuilder",
      target_payload: {
        display_name: "Chain Builder",
        profile_image_url:
          "https://pbs.twimg.com/profile_images/1234567890/chainbuilder_normal.jpg",
      },
    };

    mocks.feedItems = [
      mocks.feedItem,
      {
        ...mocks.feedItem,
        preview_targets: [secondTarget],
      },
    ];

    renderPage();

    const campaignToggle = screen.getByRole("button", { name: /Growth Sprint/i });

    expect(screen.getByText("Growth Sprint")).toBeInTheDocument();
    expect(screen.getByText("3 tasks")).toBeInTheDocument();
    expect(screen.getByLabelText(/Total listed reward/i)).toHaveTextContent("2.25 USDC");
    expect(screen.getByRole("button", { name: "DM All" })).toBeInTheDocument();
    expect(campaignToggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("@eligiblefounder")).toBeInTheDocument();
    expect(screen.getByText("@chainbuilder")).toBeInTheDocument();

    await user.click(campaignToggle);

    expect(campaignToggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("@eligiblefounder")).not.toBeInTheDocument();
    expect(screen.queryByText("@chainbuilder")).not.toBeInTheDocument();

    await user.click(campaignToggle);

    expect(campaignToggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("@eligiblefounder")).toBeInTheDocument();
  });

  it("[dm-actions-quick-task-auto-open] reserves the preview target and opens the preset immediately", async () => {
    const user = userEvent.setup();

    renderPage();
    await user.click(screen.getByRole("button", { name: "DM @eligiblefounder" }));

    await waitFor(() => {
      expect(mocks.reserveMutateAsync).toHaveBeenCalledWith({
        questId: "quest-1",
        preferredTargetKey: "eligiblefounder",
      });
    });

    const dialog = await screen.findByRole("dialog");
    const summaryRow = within(dialog)
      .getByText("Reward amount")
      .closest("div.flex.flex-wrap.items-center.gap-x-8.gap-y-2.text-sm");

    expect(within(dialog).getByText("Sending DM to")).toBeInTheDocument();
    expect(within(dialog).getByText("Time remaining")).toBeInTheDocument();
    expect(within(dialog).getByText("Reward amount")).toBeInTheDocument();
    expect(within(dialog).getByText("@eligiblefounder")).toBeInTheDocument();
    expect(within(dialog).getByText("12h 0m remaining")).toBeInTheDocument();
    expect(within(dialog).getByText("0.75 USDC")).toBeInTheDocument();
    expect(within(dialog).getByRole("img", { name: "USDC" })).toHaveAttribute(
      "src",
      "/usd_base.svg",
    );
    expect(summaryRow).not.toBeNull();
    expect(summaryRow).toHaveTextContent(/^Reward amount/);
    expect(
      within(dialog).queryByText("Eligible to participate in Growth Sprint."),
    ).not.toBeInTheDocument();
    expect(
      within(dialog).queryByText(/Campaign link will always be attached/i),
    ).not.toBeInTheDocument();
    expect(
      within(dialog).getByDisplayValue(
        /Hey there, you are eligible for this campaign\./i,
      ),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Send Message" })).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Send preset" })).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: /close/i }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    await waitFor(() => {
      expect(document.querySelector('[data-reserved-task="true"]')).not.toBeNull();
      expect(screen.getByText("Reserved · 12h 0m remaining")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Unreserve task" })).toBeInTheDocument();
    });

    const unreserveButton = screen.getByRole("button", { name: "Unreserve task" });
    await user.hover(unreserveButton);
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Unreserve task");
  });

  it("[dm-actions-dm-all-modal] opens the schedule-all modal and schedules the campaign DM batch", async () => {
    const user = userEvent.setup();
    const secondTarget = {
      target_id: 202,
      target_key: "chainbuilder",
      target_payload: {
        display_name: "Chain Builder",
        profile_image_url:
          "https://pbs.twimg.com/profile_images/1234567890/chainbuilder_normal.jpg",
      },
    };

    mocks.scheduleAllMutateAsync.mockResolvedValueOnce({
      job_id: "job-123",
      scheduled_count: 2,
    });
    mocks.xdmJobTotalRecipients = 2;
    mocks.feedItems = [
      mocks.feedItem,
      {
        ...mocks.feedItem,
        preview_targets: [secondTarget],
      },
    ];

    renderPage();
    await user.click(screen.getByRole("button", { name: "DM All" }));

    const confirmDialog = await screen.findByRole("dialog");

    expect(within(confirmDialog).getByText("Confirm DM batch")).toBeInTheDocument();
    expect(
      within(confirmDialog).getByText(/This action cannot be reversed once the DM batch is scheduled/i),
    ).toBeInTheDocument();
    await user.click(within(confirmDialog).getByRole("button", { name: "Continue" }));

    const dialog = await screen.findByRole("dialog");

    expect(within(dialog).getByText("Schedule All DMs")).toBeInTheDocument();
    expect(within(dialog).getByText("@eligiblefounder")).toBeInTheDocument();
    expect(within(dialog).getByText("@chainbuilder")).toBeInTheDocument();
    expect(within(dialog).queryByText("Additional recipient")).not.toBeInTheDocument();
    expect(within(dialog).getByText("Now")).toBeInTheDocument();
    expect(
      within(dialog).queryByText(/more will be included/i),
    ).not.toBeInTheDocument();
    expect(
      (
        within(dialog).getByDisplayValue(
          /Hey there, you are eligible for this campaign\./i,
        ) as HTMLTextAreaElement
      ).value,
    ).toContain("/studio/campaigns/parent-quest-1?referral_code=doperef");

    await user.click(within(dialog).getByRole("button", { name: "Schedule 2 DMs" }));

    await waitFor(() => {
      expect(mocks.scheduleAllMutateAsync).toHaveBeenCalledWith({
        questId: "quest-1",
        senderXId: "owner-1",
        timeGapSeconds: 300,
        messageText: expect.stringContaining(
          "/studio/campaigns/parent-quest-1?referral_code=doperef",
        ),
      });
    });

    expect(screen.queryByText("DM All progress")).not.toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText(/Live now/)).toBeInTheDocument();
    });
    expect(screen.getByText(/0\/2 sent/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Stop" })).not.toBeInTheDocument();
  });
});
