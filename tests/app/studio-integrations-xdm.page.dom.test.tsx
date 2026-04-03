// @vitest-environment jsdom

import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import XdmPage from "@/app/studio/integrations/xdm/page";

const mocks = vi.hoisted(() => ({
  xdmStatus: null as any,
  rateLimitStatus: [] as any[],
  audiencesData: { audiences: [] as Array<{ short_id: string; audience_name: string }> },
  disconnectMutate: vi.fn(),
  toast: vi.fn(),
}));

vi.mock("@/features/xdm/api", () => ({
  useXdmStatus: () => ({ data: mocks.xdmStatus }),
  useRateLimitStatus: () => ({ data: mocks.rateLimitStatus, isFetching: false }),
  useDisconnectAccount: () => ({
    mutate: mocks.disconnectMutate,
    isPending: false,
    variables: undefined,
  }),
}));

vi.mock("@/features/audiences/api", () => ({
  useAudiencesList: () => ({ data: mocks.audiencesData }),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: mocks.toast }),
}));

vi.mock("@/features/xdm/components", () => ({
  ConnectDmButton: ({
    connectedButtonLabel,
    connectLabel,
    reconnectLabel,
  }: {
    connectedButtonLabel?: string;
    connectLabel?: string;
    reconnectLabel?: string;
  }) => (
    <button type="button">
      {connectedButtonLabel || connectLabel || reconnectLabel || "Connect"}
    </button>
  ),
  DmHistoryTable: () => <div>History table</div>,
  JobsTable: () => <div>Jobs table</div>,
  SendDmDialog: () => null,
  BulkDmDialog: () => null,
  DraftMessagesPanel: () => <div>Draft panel</div>,
  DmEventsPanel: () => <div>DM events</div>,
}));

describe("XdmPage", () => {
  beforeEach(() => {
    mocks.xdmStatus = {
      dm_connected: true,
      accounts: [
        {
          x_id: "1",
          x_handle: "Anu_patel84",
          dm_connected: true,
          scopes: "dm.read dm.write",
          daily_sent: 0,
          daily_limit: 500,
          daily_remaining: 500,
          token_expires_at: null,
          needs_reconnect: false,
          status_message: null,
        },
        {
          x_id: "2",
          x_handle: "FairyOfCrpto",
          dm_connected: true,
          scopes: "dm.read dm.write",
          daily_sent: 0,
          daily_limit: 500,
          daily_remaining: 500,
          token_expires_at: null,
          needs_reconnect: false,
          status_message: null,
        },
      ],
      total_daily_sent: 0,
      total_daily_limit: 1000,
      total_daily_remaining: 1000,
      needs_reconnect: false,
      reconnect_required_accounts: 0,
    };
    mocks.rateLimitStatus = [];
    mocks.audiencesData = { audiences: [] };
    mocks.disconnectMutate.mockReset();
    mocks.toast.mockReset();
  });

  it("[xdm-page-connected-profiles-dropdown] shows the connected-profile dropdown summary and reveals per-profile daily limits", async () => {
    const user = userEvent.setup();

    render(React.createElement(XdmPage));

    expect(
      screen.getByRole("button", { name: /Anu_patel84.*Connected/i })
    ).toBeInTheDocument();
    expect(screen.queryByText("2 Accounts Connected")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Connect Another" })
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Anu_patel84.*Connected/i }));

    expect(screen.getAllByText("@Anu_patel84").length).toBeGreaterThan(0);
    expect(screen.getAllByText("@FairyOfCrpto").length).toBeGreaterThan(0);
    expect(document.querySelector('img[src*="unavatar.io/x/Anu_patel84"]')).not.toBeNull();
    expect(document.querySelector('img[src*="unavatar.io/x/FairyOfCrpto"]')).not.toBeNull();
    expect(
      screen.getAllByText("500/500 DMs remaining today")
    ).toHaveLength(2);
  });

  it("[xdm-page-rate-window-display-limit] normalizes oversized rate-limit windows to a 15-send frontend cap", () => {
    mocks.rateLimitStatus = [
      {
        sender_x_id: "1",
        current_window: {
          limit: 99,
          remaining: 98,
          resets_at: "2099-03-25 18:34:16",
        },
        last_api_update: "2099-03-25 18:34:16",
        queued_messages: 1,
        estimated_completion: "2099-03-25 18:49:16",
      },
    ];

    render(React.createElement(XdmPage));

    expect(screen.getByText("14 of 15 sends available")).toBeInTheDocument();
    expect(screen.queryByText("98 of 99 sends available")).not.toBeInTheDocument();
    expect(screen.getByText("14/15")).toBeInTheDocument();
  });

  it("[xdm-page-rate-window-past-reset-preserves-remaining] keeps the used-count remaining values even when the backend reset timestamp is already past", () => {
    mocks.rateLimitStatus = [
      {
        sender_x_id: "1",
        current_window: {
          limit: 99,
          remaining: 98,
          resets_at: "2026-03-25 18:34:16",
        },
        last_api_update: "2026-03-25 18:34:16",
        queued_messages: 1,
        estimated_completion: "2026-03-25 18:49:16",
      },
      {
        sender_x_id: "2",
        current_window: {
          limit: 99,
          remaining: 99,
          resets_at: "2026-03-25 18:34:16",
        },
        last_api_update: "2026-03-25 18:34:16",
        queued_messages: 0,
        estimated_completion: "2026-03-25 18:49:16",
      },
    ];

    render(React.createElement(XdmPage));

    expect(screen.getByText("29/30")).toBeInTheDocument();
    expect(screen.getByText("14 of 15 sends available")).toBeInTheDocument();
  });
});
