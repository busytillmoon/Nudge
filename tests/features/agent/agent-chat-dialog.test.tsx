// @vitest-environment jsdom

import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import AgentChatDialog from "@/features/agent/components/AgentChatDialog";
import type { DopamynAgentUIMessage } from "@/lib/agent/dopamyn-agent";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  searchParams: new URLSearchParams(),
  setHeaderContent: vi.fn(),
  replace: vi.fn(),
  sendMessage: vi.fn(),
  setMessages: vi.fn(),
  useChatOptions: undefined as Record<string, unknown> | undefined,
  chatState: {
    messages: [] as DopamynAgentUIMessage[],
    status: "ready",
  },
  theme: "light",
  resolvedTheme: "light",
  isMobile: false,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mocks.push,
    replace: mocks.replace,
  }),
  useSearchParams: () => mocks.searchParams,
}));

vi.mock("@ai-sdk/react", () => ({
  useChat: (options: Record<string, unknown>) => {
    mocks.useChatOptions = options;
    return {
      messages: mocks.chatState.messages,
      status: mocks.chatState.status,
      sendMessage: mocks.sendMessage,
      setMessages: mocks.setMessages,
    };
  },
}));

vi.mock("ai", () => ({
  DefaultChatTransport: class MockDefaultChatTransport {},
  isTextUIPart: (part: { type?: string }) => part?.type === "text",
  isToolUIPart: (part: { type?: string }) => part?.type?.startsWith("tool-") ?? false,
  lastAssistantMessageIsCompleteWithToolCalls: ({
    messages,
  }: {
    messages: DopamynAgentUIMessage[];
  }) => {
    const message = messages[messages.length - 1];
    if (!message || message.role !== "assistant") return false;

    const stepStartIndex = message.parts.reduce(
      (lastIndex, part, index) => (part.type === "step-start" ? index : lastIndex),
      -1
    );
    const toolParts = message.parts
      .slice(stepStartIndex + 1)
      .filter((part) => part.type?.startsWith("tool-"));

    return (
      toolParts.length > 0 &&
      toolParts.every((part) => {
        const state = (part as { state?: string }).state;
        return state === "output-available" || state === "output-error";
      })
    );
  },
}));

vi.mock("@/features/audiences/api", () => ({
  useAudiencesList: () => ({ data: { audiences: [] } }),
}));

vi.mock("@/features/competitors/api", () => ({
  useUserWatchlists: () => ({ data: { watchlists: [] } }),
}));

vi.mock("@/features/agent/catalog", () => ({
  buildAssistantCatalog: vi.fn(() => ({ directory: ["vc"] })),
  hasUsableAssistantCatalog: vi.fn(() => true),
}));

vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({
    children,
    open,
  }: {
    children: React.ReactNode;
    open?: boolean;
  }) => (open ? <div data-testid="mock-dialog">{children}</div> : null),
  DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DropdownMenuItem: ({
    children,
    onClick,
  }: {
    children: React.ReactNode;
    onClick?: () => void;
  }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/lib/auth/clerk-token", () => ({
  getClerkToken: vi.fn().mockResolvedValue(null),
}));

vi.mock("@/contexts/HeaderContext", () => ({
  useHeader: () => ({
    setHeaderContent: mocks.setHeaderContent,
  }),
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({
    theme: mocks.theme,
    resolvedTheme: mocks.resolvedTheme,
    setTheme: vi.fn(),
  }),
}));

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => mocks.isMobile,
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

vi.mock("use-stick-to-bottom", () => {
  const StickToBottom = Object.assign(
    ({ children, ...props }: React.ComponentProps<"div">) => (
      <div {...props}>{children}</div>
    ),
    {
      Content: ({ children, ...props }: React.ComponentProps<"div">) => (
        <div {...props}>{children}</div>
      ),
    }
  );

  return {
    StickToBottom,
    useStickToBottomContext: () => ({
      isAtBottom: false,
      scrollToBottom: vi.fn(),
    }),
  };
});

describe("AgentChatDialog", () => {
  beforeEach(() => {
    const storage = new Map<string, string>();
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => {
          storage.set(key, value);
        },
        removeItem: (key: string) => {
          storage.delete(key);
        },
        clear: () => {
          storage.clear();
        },
      },
    });
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
    mocks.push.mockReset();
    mocks.searchParams = new URLSearchParams();
    mocks.replace.mockReset();
    mocks.sendMessage.mockReset();
    mocks.setMessages.mockReset();
    mocks.setHeaderContent.mockReset();
    mocks.useChatOptions = undefined;
    mocks.chatState.status = "ready";
    mocks.chatState.messages = [];
    mocks.theme = "light";
    mocks.resolvedTheme = "light";
    mocks.isMobile = false;
    window.localStorage.clear();
    document.head.innerHTML = '<meta name="theme-color" content="#000000" />';
    document.documentElement.classList.remove("dark", "agent-mobile-page");
    document.documentElement.style.colorScheme = "";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({}),
      })
    );
  });

  it("[agent-chat-dialog-renders-ai-elements-assistant-flow] renders reasoning, inline tool activity, and final answer without a timeline card", async () => {
    mocks.chatState.messages = [
      {
        id: "user-1",
        role: "user",
        parts: [{ type: "text", text: "Find VCs" }],
      },
      {
        id: "assistant-1",
        role: "assistant",
        parts: [
          { type: "step-start" },
          {
            type: "tool-searchDirectory",
            toolCallId: "tool-1",
            state: "output-available",
            input: { summary: "Find VCs" },
            output: {
              success: true,
              search: {
                source: "directory",
                sourceName: null,
                filterLabels: [],
                assumptions: [],
                href: "/directory",
                preview: {
                  totalCount: 12,
                  items: [],
                },
              },
            },
          },
          {
            type: "reasoning",
            text: "I should search the directory before answering.",
          },
          {
            type: "text",
            text: "Here are a few VC targets to review.",
          },
        ],
      },
    ];

    render(React.createElement(AgentChatDialog));
    fireEvent.click(screen.getByTitle("Ask AI"));

    await waitFor(() => {
      expect(Boolean(screen.queryByText("Directory search"))).toEqual(true);
    });

    expect(Boolean(screen.queryByText("Agent Timeline"))).toEqual(false);
    expect(Boolean(screen.queryByText("I should search the directory before answering."))).toEqual(
      true
    );
    expect(Boolean(screen.queryByText("Here are a few VC targets to review."))).toEqual(true);
  });

  it("[agent-chat-dialog-keeps-current-session-workflow] loads saved sessions and restores them through setMessages", async () => {
    window.localStorage.setItem(
      "dopamyn-agent-sessions",
      JSON.stringify([
        {
          id: "session-1",
          title: "Saved VC list",
          createdAt: Date.now(),
          updatedAt: Date.now(),
          messages: [
            {
              id: "user-1",
              role: "user",
              parts: [{ type: "text", text: "Show my saved list." }],
            },
          ],
        },
      ])
    );
    mocks.chatState.messages = [];

    render(React.createElement(AgentChatDialog));
    fireEvent.click(screen.getByTitle("Ask AI"));

    await waitFor(() => {
      expect(Boolean(screen.queryByText("Saved VC list"))).toEqual(true);
    });

    fireEvent.click(screen.getByText("Saved VC list"));

    const restoredMessages = mocks.setMessages.mock.calls[0]?.[0];

    expect(Array.isArray(restoredMessages)).toEqual(true);
    expect(restoredMessages?.[0]?.role).toEqual("user");
  });

  it("[agent-chat-dialog-auto-resubmits-after-tool-results] configures automatic continuation after tool-only assistant steps", () => {
    render(React.createElement(AgentChatDialog));

    const sendAutomaticallyWhen = mocks.useChatOptions?.sendAutomaticallyWhen as
      | ((args: { messages: DopamynAgentUIMessage[] }) => boolean)
      | undefined;

    expect(typeof sendAutomaticallyWhen).toEqual("function");
    expect(
      sendAutomaticallyWhen?.({
        messages: [
          {
            id: "assistant-1",
            role: "assistant",
            parts: [
              { type: "step-start" },
              {
                type: "tool-analyzeFollowerQuality",
                toolCallId: "tool-1",
                state: "output-available",
                output: { success: true },
              },
            ],
          },
        ],
      })
    ).toEqual(true);
  });

  it("[agent-chat-dialog-does-not-list-empty-placeholder-sessions] does not render or persist blank New Chat placeholders before any message content exists", async () => {
    window.localStorage.setItem(
      "dopamyn-agent-sessions",
      JSON.stringify([
        {
          id: "empty-session",
          title: "New Chat",
          createdAt: Date.now(),
          updatedAt: Date.now(),
          messages: [],
        },
      ])
    );

    render(React.createElement(AgentChatDialog));
    fireEvent.click(screen.getByTitle("Ask AI"));

    await waitFor(() => {
      expect(Boolean(screen.queryByText("No chat history yet"))).toEqual(true);
    });

    fireEvent.click(
      screen.getByRole("button", { name: "Tell me about my project and goals" })
    );

    expect(mocks.sendMessage).toHaveBeenCalledWith({
      text: "Tell me about my project and goals",
    });
    expect(Boolean(screen.queryByText("New Chat"))).toEqual(false);
    expect(window.localStorage.getItem("dopamyn-agent-sessions")).toEqual("[]");
  });

  it("[agent-chat-dialog-renders-tool-only-response-inline] keeps tool-only responses inline without a timeline shell", async () => {
    mocks.chatState.messages = [
      {
        id: "user-1",
        role: "user",
        parts: [{ type: "text", text: "Analyze my followers" }],
      },
      {
        id: "assistant-1",
        role: "assistant",
        parts: [
          { type: "step-start" },
          {
            type: "tool-analyzeFollowerQuality",
            toolCallId: "tool-1",
            state: "output-available",
            input: { handle: "latebuddha" },
            output: {
              success: true,
              handle: "latebuddha",
              summary: {
                result: {
                  followers: { total: 96 },
                  smarts: { total: 5 },
                  verified: { total: 32 },
                  kols: { total: 8 },
                  traders: { total: 1 },
                },
              },
              tagSegments: {
                result: {
                  segments: [{ label: "All", count: 96 }],
                },
              },
            },
          },
        ],
      },
    ];

    render(React.createElement(AgentChatDialog));
    fireEvent.click(screen.getByTitle("Ask AI"));

    await waitFor(() => {
      expect(Boolean(screen.queryByText("Follower quality"))).toEqual(true);
    });

    expect(Boolean(screen.queryByText("Agent Timeline"))).toEqual(false);
    expect(
      Boolean(
        screen.queryByText(
          "96 followers • 5 smart followers • 32 verified followers • 8 KOLs • 1 trader"
        )
      )
    ).toEqual(true);
  });

  it("[agent-chat-dialog-mobile-page-uses-global-theme-state] does not force an agent-specific mobile theme class or theme-color override", async () => {
    mocks.isMobile = true;

    const { unmount } = render(
      React.createElement(AgentChatDialog, { mode: "page" })
    );

    await waitFor(() => {
      expect(screen.getByTestId("mobile-top-bar")).toBeInTheDocument();
    });

    expect(document.documentElement.classList.contains("agent-mobile-page")).toEqual(false);
    expect(
      document
        .querySelector('meta[name="theme-color"]')
        ?.getAttribute("content")
    ).toEqual("#000000");

    unmount();

    expect(document.documentElement.classList.contains("agent-mobile-page")).toEqual(false);
    expect(
      document
        .querySelector('meta[name="theme-color"]')
        ?.getAttribute("content")
    ).toEqual("#000000");
  });
});
