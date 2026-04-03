// @vitest-environment jsdom

import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AgentDmDraftBatchCard } from "@/features/agent/components/AgentDmDraftBatchCard";
import type { AgentDmDraftBatch } from "@/lib/agent/dm-drafts";

const mocks = vi.hoisted(() => ({
  sendBulk: vi.fn(),
  toast: vi.fn(),
}));

vi.mock("@/features/xdm/api", () => ({
  useXdmStatus: () => ({
    data: {
      dm_connected: true,
      total_daily_sent: 10,
      total_daily_limit: 100,
      total_daily_remaining: 90,
      needs_reconnect: false,
      reconnect_required_accounts: 0,
      accounts: [
        {
          x_id: "acc-1",
          x_handle: "dopamyn",
          dm_connected: true,
          scopes: "dm.write",
          daily_sent: 10,
          daily_limit: 100,
          daily_remaining: 90,
          needs_reconnect: false,
          status_message: null,
        },
      ],
    },
  }),
  useSendBulkDm: () => ({
    mutate: mocks.sendBulk,
    isPending: false,
  }),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({
    toast: mocks.toast,
  }),
}));

const batch: AgentDmDraftBatch = {
  batchId: "batch-1",
  sourceType: "followers",
  sourceHandle: "dopamyn",
  objective: "Invite followers to our beta",
  tone: "warm and direct",
  messageTemplate:
    "Hey, noticed you've been following us and thought this might be relevant. We're opening a small beta and happy to share access if it's relevant.",
  recipients: [
    {
      handle: "alice",
      displayName: "Alice",
      primaryTag: "vc",
      smartFollowers: 300,
      followers: 5000,
    },
    {
      handle: "bob",
      displayName: "Bob",
      primaryTag: "founder",
      smartFollowers: 220,
      followers: 4200,
    },
  ],
  createdAt: "2026-03-26T10:00:00.000Z",
};

describe("AgentDmDraftBatchCard", () => {
  beforeEach(() => {
    mocks.sendBulk.mockReset();
    mocks.toast.mockReset();
  });

  it("[agent-smart-followers-dm-draft-send-reject-actions] sends the approved draft through bulk DMs and lets the user reject the batch", async () => {
    mocks.sendBulk.mockImplementation((_payload, options) => {
      options?.onSuccess?.({
        success: true,
        data: {
          job_id: "job-123",
          total_recipients: 2,
        },
      });
    });

    const onReject = vi.fn();
    render(<AgentDmDraftBatchCard batch={batch} onReject={onReject} />);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Send" })
      ).not.toBeDisabled();
    });

    await userEvent.click(screen.getByRole("button", { name: "Exclude bob" }));
    await userEvent.click(
      screen.getByRole("button", { name: "Send" })
    );

    expect(mocks.sendBulk).toHaveBeenCalledWith(
      {
        handles: ["alice"],
        message: batch.messageTemplate,
        defaults: {
          first_name: "there",
        },
        personalization_data: [
          {
            author_handle: "alice",
            first_name: "Alice",
            twitter_name: "Alice",
          },
        ],
        sender_x_id: "acc-1",
      },
      expect.objectContaining({
        onSuccess: expect.any(Function),
        onError: expect.any(Function),
      })
    );
    expect(mocks.toast).toHaveBeenCalledWith({
      title: "Bulk DM job created",
      description: "Queued 1 follower DMs.",
    });
    expect(screen.getByText(/Send approved\./)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Exclude bob" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Reject" }));
    expect(onReject).not.toHaveBeenCalled();
  });

  it("[agent-smart-followers-dm-draft-reject-before-send] rejects the draft without sending when the user dismisses it first", async () => {
    const onReject = vi.fn();
    render(<AgentDmDraftBatchCard batch={batch} onReject={onReject} />);

    await userEvent.click(screen.getByRole("button", { name: "Reject" }));

    expect(onReject).toHaveBeenCalledWith("batch-1");
    expect(mocks.sendBulk).not.toHaveBeenCalled();
    expect(mocks.toast).toHaveBeenCalledWith({
      title: "Draft rejected",
      description: "The follower DM draft was dismissed.",
    });
  });

  it("[agent-smart-followers-dm-draft-high-volume-warning] shows the over-100 DM warning when the draft batch carries a high-volume warning", () => {
    render(
      <AgentDmDraftBatchCard
        batch={{
          ...batch,
          warning: "Sending more than 100 DMs at once isn't recommended.",
        }}
        onReject={vi.fn()}
      />
    );

    expect(
      screen.getByText("Sending more than 100 DMs at once isn't recommended.")
    ).toBeInTheDocument();
  });
});
