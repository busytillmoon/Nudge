// @vitest-environment jsdom

import React from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import StudioReplyActionsPage from "@/app/studio/reply-actions/page";

const mocks = vi.hoisted(() => ({
  toast: vi.fn(),
  reserveMutateAsync: vi.fn(),
  executeMutateAsync: vi.fn(),
  claimMutateAsync: vi.fn(),
  claimQuestMutateAsync: vi.fn(),
  unreserveMutateAsync: vi.fn(),
}));

vi.mock("@/features/action-campaigns/api", () => ({
  useActionCampaignFeed: () => ({
    data: {
      items: [],
      count: 0,
      limit: 30,
      offset: 0,
    },
    isLoading: false,
    isRefetching: false,
    error: null,
  }),
  useDmActionEarnings: () => ({
    data: undefined,
    isLoading: false,
    isFetching: false,
    isFetched: true,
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
    mutateAsync: vi.fn(),
  }),
  useUnreserveTarget: () => ({
    isPending: false,
    mutateAsync: mocks.unreserveMutateAsync,
  }),
}));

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
      data: { accounts: [] },
      isLoading: false,
    }),
    useXdmJob: () => ({
      data: null,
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

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <StudioReplyActionsPage />
    </QueryClientProvider>
  );
}

describe("studio reply-actions page", () => {
  it("[studio-reply-actions-demo-layout] shows Reply Actions header, remaining replies, and reply-only demo rows", () => {
    renderPage();

    expect(screen.getByRole("heading", { name: "Reply Actions" })).toBeInTheDocument();
    expect(screen.getByText("Remaining replies")).toBeInTheDocument();
    expect(screen.getByText("8 / 12")).toBeInTheDocument();
    expect(screen.getByTestId("reply-actions-tasks-demo")).toBeInTheDocument();
    expect(screen.getByText("Announce Base Season Launch")).toBeInTheDocument();
    expect(screen.getByText("Posting reply")).toBeInTheDocument();
    expect(screen.queryByLabelText("Direct message task")).not.toBeInTheDocument();
  });

  it("[reply-actions-demo-dm-parity-task-cards] renders each demo task as its own card row like DM quick tasks", () => {
    renderPage();
    expect(screen.getAllByTestId("reply-demo-task-row")).toHaveLength(5);
  });

  it("[reply-demo-compose-brief-before-post-x-composer] orders reply rules before post summary and surfaces X-style composer", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole("button", { name: /Reply now to @pmarca/ }));

    const replyRules = screen.getByLabelText("Reply rules");
    const summary = screen.getByLabelText("X post summary");
    expect(
      replyRules.compareDocumentPosition(summary) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    const composer = screen.getByTestId("reply-demo-x-composer");
    expect(composer).toBeInTheDocument();
    expect(composer).not.toHaveTextContent("@pmarca");
    expect(screen.getByPlaceholderText("Post your reply")).toBeInTheDocument();
    const replyRulesSection = screen.getByLabelText("Reply rules");
    expect(within(replyRulesSection).getByText("Reply rules")).toBeInTheDocument();
    expect(
      within(replyRulesSection).getByText(/Reply hook on distribution: short agreement/)
    ).toBeInTheDocument();

    const engagement = screen.getByTestId("reply-demo-post-engagement");
    expect(engagement).toBeInTheDocument();
    expect(engagement).toHaveTextContent("189");
    expect(engagement).toHaveTextContent("412");
    expect(engagement).toHaveTextContent("3.4K");
    expect(engagement).toHaveTextContent("128K");
  });

  it("[reply-actions-demo-compose-verify-flow] opens compose dialog, posts reply with loading, then row shows verified disabled", async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole("button", { name: /Reply now to @pmarca/ }));

    expect(screen.getByTestId("reply-demo-compose-dialog")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Reply to post and win 3.00 USDC" })
    ).toBeInTheDocument();
    const postSummary = screen.getByLabelText("X post summary");
    expect(postSummary).toBeInTheDocument();
    expect(within(postSummary).queryByText("@pmarca")).not.toBeInTheDocument();
    expect(screen.getByText("Marc Andreessen")).toBeInTheDocument();
    expect(
      screen.getByText(/Distribution is the hardest unsolved problem in tech/)
    ).toBeInTheDocument();
    expect(screen.getByTestId("reply-demo-post-engagement")).toBeInTheDocument();

    await user.type(
      screen.getByLabelText("Your reply"),
      "Thanks — distribution is everything."
    );
    await user.click(screen.getByTestId("reply-demo-post-button"));

    expect(screen.getByTestId("reply-demo-post-button")).toBeDisabled();
    expect(screen.getByTestId("reply-demo-post-button")).toHaveTextContent("Posting…");

    await waitFor(
      () => {
        expect(screen.queryByTestId("reply-demo-compose-dialog")).not.toBeInTheDocument();
      },
      { timeout: 5_000 }
    );

    const verified = screen.getByRole("button", { name: /Reply verified for @pmarca/ });
    expect(verified).toBeDisabled();
    expect(verified).toHaveTextContent("Verified");
  });
});
