// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from "vitest";
import { LocalAgentSessionStore } from "@/lib/agent/local-session-store";
import {
  hasPersistableSessionContent,
  deserializeMessages,
  sanitizeMessages,
  serializeMessages,
  titleFromMessages,
} from "@/lib/agent/session-store";

describe("LocalAgentSessionStore", () => {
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
  });

  it("[agent-session-store-local-roundtrip] saves, lists, loads, and deletes local agent sessions", () => {
    const store = new LocalAgentSessionStore();
    const session = store.createSession();
    session.title = "VC targets";
    session.messages = [
      {
        id: "user-1",
        role: "user",
        parts: [{ type: "text", text: "Find VC targets." }],
      },
    ];

    store.saveSession(session);

    expect(store.listSessions()).toHaveLength(1);
    expect(store.getSession(session.id)?.title).toBe("VC targets");

    store.deleteSession(session.id);

    expect(store.listSessions()).toHaveLength(0);
  });

  it("[agent-session-store-preserves-tool-parts] round-trips step-start and tool parts through serialization helpers", () => {
    const serialized = serializeMessages([
      {
        id: "assistant-1",
        role: "assistant",
        createdAt: new Date("2026-03-27T00:00:00.000Z"),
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
                  totalCount: 42,
                  items: [],
                },
              },
            },
          },
        ],
      } as any,
    ]);

    const restored = deserializeMessages(serialized);

    expect(serialized[0].parts[0]).toEqual({ type: "step-start" });
    expect(serialized[0].parts[1]).toEqual(
      expect.objectContaining({
        type: "tool-searchDirectory",
        state: "output-available",
      })
    );
    expect(restored[0].parts[0]).toEqual({ type: "step-start" });
    expect(restored[0].parts[1]).toEqual(
      expect.objectContaining({
        type: "tool-searchDirectory",
        state: "output-available",
        toolCallId: "tool-1",
      })
    );
  });

  it("[agent-session-store-title-derived-from-first-user-message] keeps titles derived from the first user message text", () => {
    expect(
      titleFromMessages([
        {
          id: "user-1",
          role: "user",
          parts: [{ type: "text", text: "Find 20 high-intent VC accounts in the US." }],
        },
      ])
    ).toBe("Find 20 high-intent VC accounts in the US.");
  });

  it("[agent-session-store-drops-unknown-tool-parts] drops malformed tool calls and non-user-facing reasoning parts from persisted history", () => {
    const restored = sanitizeMessages([
      {
        id: "assistant-1",
        role: "assistant",
        parts: [
          { type: "text", text: "I found a list for you." },
          {
            type: "tool-createAudience<|channel|>commentary",
            toolCallId: "tool-1",
            state: "input-available",
            input: undefined,
          },
          {
            type: "reasoning",
            text: "This should not be persisted or replayed.",
          },
        ],
      } as any,
    ]);

    expect(restored).toHaveLength(1);
    expect(restored[0].role).toBe("assistant");
    expect(restored[0].parts).toEqual([
      { type: "text", text: "I found a list for you." },
    ]);
  });

  it("[agent-session-store-accepts-json-created-at-values] accepts string createdAt values when sanitizing replayed message history", () => {
    const restored = sanitizeMessages([
      {
        id: "assistant-1",
        role: "assistant",
        createdAt: "2026-03-27T07:00:00.000Z",
        parts: [{ type: "text", text: "Welcome back." }],
      } as any,
    ]);

    expect(restored).toHaveLength(1);
    expect(restored[0].createdAt).toBeInstanceOf(Date);
    expect(restored[0].createdAt?.toISOString()).toBe("2026-03-27T07:00:00.000Z");
    expect(restored[0].parts).toEqual([{ type: "text", text: "Welcome back." }]);
  });

  it("[agent-session-store-prunes-empty-placeholder-sessions] removes empty new-chat placeholders from local persistence and only keeps sessions with message content", () => {
    const store = new LocalAgentSessionStore();
    const blankSession = store.createSession();
    const populatedSession = store.createSession();
    populatedSession.messages = [
      {
        id: "user-1",
        role: "user",
        parts: [{ type: "text", text: "Find VC funds in New York." }],
      },
    ];
    populatedSession.title = titleFromMessages(populatedSession.messages);

    expect(hasPersistableSessionContent(blankSession)).toBe(false);
    expect(hasPersistableSessionContent(populatedSession)).toBe(true);

    store.saveSession(blankSession);
    store.saveSession(populatedSession);

    expect(store.listSessions()).toEqual([populatedSession]);
  });
});
