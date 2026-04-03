export type StoredAgentSession = {
  id: string;
  title: string;
  prompt: string;
  filter: string;
  createdAt: string;
  status: "running" | "ready";
  runTraceId: string;
  model: string;
  activeStepIndex: number;
  selectedWaveHandles: string[];
  run?: unknown;
  logs?: Array<{
    id: string;
    timestamp: string;
    message: string;
  }>;
};

export const AGENT_SESSIONS_STORAGE_KEY = "dopamyn.agent-sessions";
export const AGENT_SESSIONS_UPDATED_EVENT = "dopamyn-agent-sessions-updated";
const MAX_STORED_AGENT_SESSIONS = 30;

export function getStoredAgentSessions(): StoredAgentSession[] {
  if (typeof window === "undefined") return [];
  const storage = window.localStorage;
  if (!storage || typeof storage.getItem !== "function") return [];

  try {
    const raw = storage.getItem(AGENT_SESSIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (session): session is StoredAgentSession =>
        !!session &&
        typeof session === "object" &&
        typeof session.id === "string" &&
        typeof session.title === "string" &&
        typeof session.createdAt === "string" &&
        (session.status === "running" || session.status === "ready")
    );
  } catch {
    return [];
  }
}

export function saveStoredAgentSessions(sessions: StoredAgentSession[]) {
  if (typeof window === "undefined") return;
  const storage = window.localStorage;
  if (!storage || typeof storage.setItem !== "function") return;

  const limitedSessions = [...sessions]
    .sort(
      (left, right) =>
        new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()
    )
    .slice(0, MAX_STORED_AGENT_SESSIONS);

  storage.setItem(
    AGENT_SESSIONS_STORAGE_KEY,
    JSON.stringify(limitedSessions)
  );
}

export function emitStoredAgentSessionsUpdated() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(AGENT_SESSIONS_UPDATED_EVENT));
}

const ACTIVE_SESSION_KEY = "dopamyn.active-agent-session";
export const ACTIVE_AGENT_SESSION_EVENT = "dopamyn-active-agent-session-changed";

export function setActiveAgentSessionId(id: string | null) {
  if (typeof window === "undefined") return;
  if (id) {
    window.localStorage.setItem(ACTIVE_SESSION_KEY, id);
  } else {
    window.localStorage.removeItem(ACTIVE_SESSION_KEY);
  }
  window.dispatchEvent(new CustomEvent(ACTIVE_AGENT_SESSION_EVENT, { detail: id }));
}

export function getActiveAgentSessionId(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(ACTIVE_SESSION_KEY);
}
