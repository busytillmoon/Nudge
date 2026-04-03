// @vitest-environment jsdom

import ChatPage from "@/app/chat/page";

const mocks = vi.hoisted(() => ({
  redirect: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: mocks.redirect,
}));

describe("ChatPage", () => {
  beforeEach(() => {
    mocks.redirect.mockReset();
  });

  it("[chat-page-redirects-to-agents] redirects the legacy chat route to Agents", () => {
    ChatPage();

    expect(mocks.redirect).toHaveBeenCalledWith("/agents");
  });
});
