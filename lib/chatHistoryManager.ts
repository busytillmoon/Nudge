/**
 * Manages localStorage-based chat history storage for CopilotChatInterface.
 * Similar to draftManager.ts pattern.
 */

export interface ChatSession {
    id: string;
    title: string; // Generated from first user message or "New Chat"
    messages: Array<{
        role: "user" | "assistant";
        content: string;
        componentType?: "competitors" | "default" | null;
        tab?: "watchlist" | "stream" | "common-followers" | "pre-tge" | "fans";
    }>;
    createdAt: number;
    updatedAt: number;
}

/**
 * Storage key for all chat sessions
 */
const STORAGE_KEY = "copilotChatSessions";

/**
 * Maximum number of chat sessions to keep
 */
const MAX_SESSIONS = 50;

/**
 * Get all chat sessions from localStorage
 */
export function getAllChatSessions(): ChatSession[] {
    if (typeof window === "undefined") {
        return [];
    }

    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (!stored) {
            return [];
        }
        const sessions = JSON.parse(stored);
        // Ensure it's an array
        return Array.isArray(sessions) ? sessions : [];
    } catch (error) {
        console.error("Error reading chat sessions from localStorage:", error);
        return [];
    }
}

/**
 * Save all chat sessions to localStorage
 */
export function saveAllChatSessions(sessions: ChatSession[]): void {
    if (typeof window === "undefined") {
        return;
    }

    try {
        // Sort by updatedAt descending (most recent first) and limit to MAX_SESSIONS
        const sortedSessions = sessions
            .sort((a, b) => b.updatedAt - a.updatedAt)
            .slice(0, MAX_SESSIONS);

        localStorage.setItem(STORAGE_KEY, JSON.stringify(sortedSessions));
    } catch (error) {
        console.error("Error saving chat sessions to localStorage:", error);
        if (error instanceof DOMException && error.name === "QuotaExceededError") {
            console.warn(
                "localStorage quota exceeded. Consider cleaning up old chat sessions."
            );
        }
    }
}

/**
 * Get a specific chat session by ID
 */
export function getChatSession(id: string): ChatSession | null {
    const sessions = getAllChatSessions();
    return sessions.find((s) => s.id === id) || null;
}

/**
 * Save or update a chat session
 */
export function saveChatSession(session: ChatSession): void {
    const sessions = getAllChatSessions();
    const existingIndex = sessions.findIndex((s) => s.id === session.id);

    if (existingIndex >= 0) {
        // Update existing session
        sessions[existingIndex] = session;
    } else {
        // Add new session
        sessions.push(session);
    }

    saveAllChatSessions(sessions);
}

/**
 * Delete a chat session
 */
export function deleteChatSession(id: string): void {
    const sessions = getAllChatSessions();
    const filtered = sessions.filter((s) => s.id !== id);
    saveAllChatSessions(filtered);
}

/**
 * Create a new chat session
 */
export function createChatSession(): ChatSession {
    const id = `chat-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const now = Date.now();

    return {
        id,
        title: "New Chat",
        messages: [],
        createdAt: now,
        updatedAt: now,
    };
}

/**
 * Generate a title from the first user message
 */
export function generateChatTitle(firstUserMessage: string): string {
    if (!firstUserMessage || !firstUserMessage.trim()) {
        return "New Chat";
    }
    // Take first 50 characters and clean up
    const title = firstUserMessage.trim().slice(0, 50);
    return title || "New Chat";
}

