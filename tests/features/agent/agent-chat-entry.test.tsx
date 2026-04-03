// @vitest-environment jsdom

import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AgentChatEntry from "@/features/agent/components/AgentChatEntry";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mocks.push,
  }),
  usePathname: () => "/directory",
}));

describe("AgentChatEntry", () => {
  beforeEach(() => {
    mocks.push.mockReset();
  });

  it("[agent-chat-entry-click-routes-to-agents-page] routes the Ask AI trigger to the full agents page instead of opening a local dialog", async () => {
    render(React.createElement(AgentChatEntry));

    const askAiButtons = screen.getAllByRole("button", { name: "Ask AI" });
    expect(askAiButtons.length > 0).toEqual(true);

    await userEvent.click(askAiButtons[0] as HTMLElement);

    expect(
      mocks.push.mock.calls.some(([href]) => href === "/agents?newAgent=1")
    ).toEqual(true);
  });

  it("[agent-chat-entry-shortcut-routes-to-agents-page] routes the keyboard shortcut to the full agents page when the user triggers Ask AI from the header", () => {
    render(React.createElement(AgentChatEntry));

    fireEvent.keyDown(window, {
      key: "k",
      metaKey: true,
    });

    expect(
      mocks.push.mock.calls.some(([href]) => href === "/agents?newAgent=1")
    ).toEqual(true);
  });
});
