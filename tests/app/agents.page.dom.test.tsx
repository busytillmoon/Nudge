// @vitest-environment jsdom

import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import AgentsPageClient from "@/app/agents/page-client";
import type { DopamynAgentUIMessage } from "@/lib/agent/dopamyn-agent";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  searchParams: new URLSearchParams(),
  setHeaderContent: vi.fn(),
  fetch: vi.fn(),
  theme: "light",
}));

const setRouteState = (href: string) => {
  const queryIndex = href.indexOf("?");
  const queryString = queryIndex >= 0 ? href.slice(queryIndex + 1) : "";
  mocks.searchParams = new URLSearchParams(queryString);
};

const stableSearchParams = {
  get: (key: string) => mocks.searchParams.get(key),
  toString: () => mocks.searchParams.toString(),
} as Pick<URLSearchParams, "get" | "toString"> as URLSearchParams;

const createMemoryStorage = () => {
  let store = new Map<string, string>();

  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store = new Map<string, string>();
    },
  };
};

const memoryStorage = createMemoryStorage();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mocks.push,
    replace: mocks.replace,
  }),
  useSearchParams: () => stableSearchParams,
}));

vi.mock("@/contexts/HeaderContext", () => ({
  useHeader: () => ({
    setHeaderContent: mocks.setHeaderContent,
  }),
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({
    theme: mocks.theme,
    resolvedTheme: mocks.theme,
    setTheme: vi.fn(),
  }),
}));

vi.mock("@/features/audiences/api", () => ({
  useAudiencesList: () => ({
    data: { audiences: [] },
  }),
}));

vi.mock("@/features/competitors/api", () => ({
  useUserWatchlists: () => ({
    data: { watchlists: [] },
  }),
}));

vi.mock("@/lib/auth/clerk-token", () => ({
  getClerkToken: vi.fn(async () => null),
}));

vi.mock("@/features/agent/catalog", () => ({
  buildAssistantCatalog: vi.fn(() => ({ directory: ["founder/ceo"] })),
  hasUsableAssistantCatalog: vi.fn(() => true),
}));

vi.mock("@/components/ai-elements/message", () => ({
  MessageResponse: ({
    children,
    className,
  }: {
    children: React.ReactNode;
    className?: string;
  }) => <div className={className}>{children}</div>,
}));

vi.mock("@/components/ai-elements/conversation", () => ({
  Conversation: ({
    children,
    className,
  }: {
    children: React.ReactNode;
    className?: string;
  }) => <div className={className}>{children}</div>,
  ConversationContent: ({
    children,
    className,
  }: {
    children: React.ReactNode;
    className?: string;
  }) => <div className={className}>{children}</div>,
  ConversationScrollButton: () => null,
}));

vi.mock("@/features/agent/components/AgentDmDraftBatchCard", () => ({
  AgentDmDraftBatchCard: () => <div data-testid="agent-dm-draft-batch-card" />,
}));

vi.mock("@/features/agent/components/AiElementsLab", () => ({
  default: () => <div data-testid="ai-elements-lab">AI Elements Lab</div>,
}));

vi.mock("@/components/MobileTopBar", () => ({
  MobileTopBar: ({
    leftSlot,
    rightSlot,
  }: {
    leftSlot?: React.ReactNode;
    rightSlot?: React.ReactNode;
  }) => (
    <div data-testid="mobile-top-bar">
      {leftSlot}
      {rightSlot}
    </div>
  ),
  MobileSidebarTriggerButton: ({
    ariaLabel = "Toggle menu",
  }: {
    ariaLabel?: string;
  }) => <button type="button" aria-label={ariaLabel} />,
}));

vi.mock("@/components/HeaderProfilePopover", () => ({
  default: () => <button type="button" aria-label="Open account menu" />,
}));

vi.mock("@/hooks/useTwitterDatabaseSync", () => ({
  useTwitterDatabaseSync: () => ({
    isAuthenticated: false,
    getDisplayName: () => "Dr. Gonzo",
    getProfileImage: () => "/avatar.png",
  }),
}));

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}));

vi.mock("ai", () => ({
  DefaultChatTransport: class MockDefaultChatTransport {},
  isTextUIPart: (part: { type?: string }) => part?.type === "text",
  isToolUIPart: (part: { type?: string }) =>
    typeof part?.type === "string" && part.type.startsWith("tool-"),
  lastAssistantMessageIsCompleteWithToolCalls: vi.fn(() => false),
}));

vi.mock("@ai-sdk/react", async () => {
  const ReactModule = await import("react");

  return {
    useChat: () => {
      const [messages, setMessages] = ReactModule.useState<DopamynAgentUIMessage[]>([]);
      const [status, setStatus] = ReactModule.useState("ready");

      return {
        messages,
        setMessages,
        status,
        sendMessage: async ({ text }: { text: string }) => {
          setStatus("submitted");
          setMessages((current) => [
            ...current,
            {
              id: `user-${current.length + 1}`,
              role: "user",
              parts: [{ type: "text", text }],
              createdAt: new Date(),
            },
          ]);
          setStatus("ready");
        },
      };
    },
  };
});

describe("AgentsPageClient", () => {
  beforeAll(() => {
    Object.defineProperty(window, "localStorage", {
      value: memoryStorage,
      configurable: true,
    });
    vi.stubGlobal("localStorage", memoryStorage);
    vi.stubGlobal("fetch", mocks.fetch);
    vi.stubGlobal(
      "requestAnimationFrame",
      ((callback: FrameRequestCallback) => window.setTimeout(() => callback(0), 0)) as typeof requestAnimationFrame
    );
  });

  beforeEach(() => {
    window.localStorage.clear();
    mocks.searchParams = new URLSearchParams();
    mocks.push.mockReset();
    mocks.replace.mockReset();
    mocks.setHeaderContent.mockReset();
    mocks.fetch.mockReset();
    mocks.theme = "light";
    mocks.fetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({}),
    });
    mocks.push.mockImplementation((href: string) => {
      setRouteState(href);
    });
    mocks.replace.mockImplementation((href: string) => {
      setRouteState(href);
    });
  });

  it("[agents-page-inline-chat-shell-renders] renders the transferred agent chat as the full page shell instead of a dialog overlay", async () => {
    render(<AgentsPageClient />);

    expect(screen.queryByRole("dialog")).toEqual(null);
    expect(screen.queryByRole("button", { name: "New chat" })).toEqual(null);
    expect(screen.queryByText("No chat history yet")).toEqual(null);
    await waitFor(() => {
      expect(screen.getAllByRole("textbox").length > 0).toEqual(true);
    });

    await waitFor(() => {
      expect(mocks.setHeaderContent.mock.calls.length > 0).toEqual(true);
    });
  });

  it("[agents-page-restores-session-from-query] restores a stored chat session into the inline agents page when agentSession is present in the URL", async () => {
    window.localStorage.setItem(
      "dopamyn-agent-sessions",
      JSON.stringify([
        {
          id: "session-1",
          title: "Find 20 high-intent accounts",
          createdAt: Date.now() - 10_000,
          updatedAt: Date.now(),
          messages: [
            {
              id: "user-1",
              role: "user",
              parts: [{ type: "text", text: "Find 20 high-intent accounts" }],
            },
            {
              id: "assistant-1",
              role: "assistant",
              parts: [{ type: "text", text: "Loaded session summary" }],
            },
          ],
        },
      ])
    );
    mocks.searchParams = new URLSearchParams("agentSession=session-1");

    render(<AgentsPageClient />);

    await waitFor(() => {
      expect(Boolean(screen.getByText("Loaded session summary"))).toEqual(true);
    });

    expect(screen.getAllByText("Find 20 high-intent accounts").length > 0).toEqual(
      true
    );
    expect(Boolean(screen.getByText("Loaded session summary"))).toEqual(true);
    expect(screen.queryByText("Tell me about my project and goals")).toEqual(
      null
    );
  });

  it("[agents-page-new-chat-query-clears-route-and-preserves-history] clears the special launch query while keeping previous chat history available in the page sidebar", async () => {
    window.localStorage.setItem(
      "dopamyn-agent-sessions",
      JSON.stringify([
        {
          id: "session-2",
          title: "Campaign outreach wave",
          createdAt: Date.now() - 20_000,
          updatedAt: Date.now() - 5_000,
          messages: [
            {
              id: "assistant-2",
              role: "assistant",
              parts: [{ type: "text", text: "Previous stored result" }],
            },
          ],
        },
      ])
    );
    mocks.searchParams = new URLSearchParams("newAgent=1");

    render(<AgentsPageClient />);

    await waitFor(() => {
      expect(
        mocks.replace.mock.calls.some(
          ([href, options]) =>
            href === "/agents" &&
            JSON.stringify(options) === JSON.stringify({ scroll: false })
        )
      ).toEqual(true);
    });

    expect(screen.queryByText("Previous stored result")).toEqual(null);
    expect(screen.getAllByText("Tell me about my project and goals").length > 0).toEqual(
      true
    );
    await waitFor(() => {
      const storedSidebarSessions = JSON.parse(
        window.localStorage.getItem("dopamyn.agent-sessions") ?? "[]"
      ) as Array<{ id: string; title: string }>;

      expect(
        storedSidebarSessions.some(
          (session) =>
            session.id === "session-2" &&
            session.title === "Campaign outreach wave"
        )
      ).toEqual(true);
    });
  });

  it("[agents-page-ai-elements-lab-surface-renders] renders the dedicated AI elements lab when the surface query targets the manual QA route", () => {
    mocks.searchParams = new URLSearchParams("surface=ai-elements-lab");

    render(<AgentsPageClient />);

    expect(Boolean(screen.getByTestId("ai-elements-lab"))).toEqual(true);
    expect(screen.queryByPlaceholderText("Ask Dopamyn anything...")).toEqual(null);
  });
});
