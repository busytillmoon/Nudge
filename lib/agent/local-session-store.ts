import type { AgentSessionRecord } from "./session-types";
import {
  hasPersistableSessionContent,
  type AgentSessionStore,
} from "./session-store";

const STORAGE_KEY = "dopamyn-agent-sessions";
const MAX_SESSIONS = 30;

export class LocalAgentSessionStore implements AgentSessionStore {
  listSessions(): AgentSessionRecord[] {
    if (typeof window === "undefined") return [];

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];

      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];

      const filtered = parsed.filter(hasPersistableSessionContent);
      if (filtered.length !== parsed.length) {
        this.saveAll(filtered);
      }

      return filtered;
    } catch {
      return [];
    }
  }

  getSession(id: string): AgentSessionRecord | null {
    return this.listSessions().find((session) => session.id === id) ?? null;
  }

  createSession(): AgentSessionRecord {
    return {
      id: `agent-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      title: "New Chat",
      messages: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
  }

  saveSession(session: AgentSessionRecord): void {
    const sessions = this.listSessions();

    if (!hasPersistableSessionContent(session)) {
      this.saveAll(sessions.filter((candidate) => candidate.id !== session.id));
      return;
    }

    const existingIndex = sessions.findIndex(
      (candidate) => candidate.id === session.id
    );

    if (existingIndex >= 0) {
      sessions[existingIndex] = session;
    } else {
      sessions.push(session);
    }

    this.saveAll(sessions);
  }

  deleteSession(id: string): void {
    this.saveAll(this.listSessions().filter((session) => session.id !== id));
  }

  private saveAll(sessions: AgentSessionRecord[]) {
    if (typeof window === "undefined") return;

    try {
      const sorted = [...sessions]
        .sort((left, right) => right.updatedAt - left.updatedAt)
        .slice(0, MAX_SESSIONS);

      localStorage.setItem(STORAGE_KEY, JSON.stringify(sorted));
    } catch (error) {
      console.error("Failed to save agent sessions:", error);
    }
  }
}
