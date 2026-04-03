/**
 * Agent user profile — persists company/goals context across sessions.
 * Stored in localStorage so the agent remembers who the user is.
 */

const STORAGE_KEY = "dopamyn-agent-user-profile";

export type AgentUserProfile = {
  companyName?: string;
  companyDescription?: string;
  role?: string;
  industry?: string;
  targetMarket?: string;
  goals?: string[];
  notes?: string;
  updatedAt?: number;
};

export function loadUserProfile(): AgentUserProfile {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AgentUserProfile) : {};
  } catch {
    return {};
  }
}

export function saveUserProfile(profile: AgentUserProfile): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...profile, updatedAt: Date.now() })
    );
  } catch {
    // localStorage full or unavailable — silently ignore
  }
}

export function mergeUserProfile(
  partial: Partial<AgentUserProfile>
): AgentUserProfile {
  const existing = loadUserProfile();

  // For goals, merge arrays instead of overwriting
  const mergedGoals =
    partial.goals && existing.goals
      ? [...new Set([...existing.goals, ...partial.goals])]
      : partial.goals ?? existing.goals;

  const merged: AgentUserProfile = {
    ...existing,
    ...partial,
    ...(mergedGoals ? { goals: mergedGoals } : {}),
  };

  saveUserProfile(merged);
  return merged;
}
