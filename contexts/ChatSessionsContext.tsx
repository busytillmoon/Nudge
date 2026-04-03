"use client";

import { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from "react";
import {
    getAllChatSessions,
    saveChatSession,
    deleteChatSession,
    createChatSession,
    generateChatTitle,
    type ChatSession,
} from "@/lib/chatHistoryManager";

interface ChatSessionsContextType {
    chatSessions: ChatSession[];
    currentChatId: string | null;
    setCurrentChatId: (id: string | null) => void;
    createNewChat: () => ChatSession;
    selectChat: (chatId: string) => void;
    deleteChat: (chatId: string) => void;
    updateChatSession: (session: ChatSession) => void;
    refreshSessions: () => void;
}

const ChatSessionsContext = createContext<
    ChatSessionsContextType | undefined
>(undefined);

export function ChatSessionsProvider({
    children,
}: {
    children: React.ReactNode;
}) {
    const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
    const [currentChatId, setCurrentChatId] = useState<string | null>(null);

    // Ensure we only load from localStorage on the client side
    useEffect(() => {
        // Only access localStorage on client side
        if (typeof window === "undefined") return;

        const sessions = getAllChatSessions();
        setChatSessions(sessions);

        // If no current chat and sessions exist, select the first one
        if (!currentChatId && sessions.length > 0) {
            setCurrentChatId(sessions[0].id);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []); // Only run once on mount

    const refreshSessions = useCallback(() => {
        // Only access localStorage on client side
        if (typeof window === "undefined") return;

        const sessions = getAllChatSessions();
        setChatSessions(sessions);

        // Don't auto-select chat here to avoid loops - let components handle selection
    }, []);

    const createNewChat = useCallback((): ChatSession => {
        // Create a fresh new session with empty messages
        const newSession = createChatSession();
        // Ensure it has empty messages and "New Chat" title
        newSession.messages = [];
        newSession.title = "New Chat";

        setCurrentChatId(newSession.id);
        setChatSessions((prev) => [newSession, ...prev]);
        saveChatSession(newSession);
        return newSession;
    }, []);

    const selectChat = useCallback((chatId: string) => {
        if (chatId === currentChatId) return;
        setCurrentChatId(chatId);
    }, [currentChatId]);

    const deleteChat = useCallback((chatId: string) => {
        deleteChatSession(chatId);

        const isDeletingCurrent = chatId === currentChatId;

        setChatSessions((prev) => {
            const filtered = prev.filter((s) => s.id !== chatId);

            // If deleting current chat and no sessions remain, create a new one
            if (isDeletingCurrent && filtered.length === 0) {
                const newSession = createChatSession();
                saveChatSession(newSession);
                // Update currentChatId in next render cycle
                setTimeout(() => setCurrentChatId(newSession.id), 0);
                return [newSession];
            }

            // If deleting current chat, select first remaining session
            if (isDeletingCurrent && filtered.length > 0) {
                setTimeout(() => setCurrentChatId(filtered[0].id), 0);
            }

            return filtered;
        });
    }, [currentChatId]);

    const updateChatSession = useCallback((session: ChatSession) => {
        // Don't overwrite existing titles - only generate if it's still "New Chat"
        // and there are messages to generate a title from
        if (session.title === "New Chat" && session.messages.length > 0) {
            const firstUserMessage = session.messages.find((m) => m.role === "user");
            if (firstUserMessage) {
                session.title = generateChatTitle(firstUserMessage.content);
            }
        }

        saveChatSession(session);

        // Update state - but check if we need to update to avoid unnecessary re-renders
        setChatSessions((prev) => {
            const existing = prev.find(s => s.id === session.id);
            // If nothing changed, return same array reference to prevent re-renders
            if (existing &&
                JSON.stringify(existing.messages) === JSON.stringify(session.messages) &&
                existing.updatedAt === session.updatedAt &&
                existing.title === session.title) {
                return prev; // No change, return same array
            }

            const filtered = prev.filter((s) => s.id !== session.id);
            // Sort by updatedAt descending (most recent first)
            return [session, ...filtered].sort(
                (a, b) => b.updatedAt - a.updatedAt
            );
        });
    }, []);

    const value = useMemo(
        () => ({
            chatSessions,
            currentChatId,
            setCurrentChatId,
            createNewChat,
            selectChat,
            deleteChat,
            updateChatSession,
            refreshSessions,
        }),
        [chatSessions, currentChatId, createNewChat, selectChat, deleteChat, updateChatSession, refreshSessions]
    );

    return (
        <ChatSessionsContext.Provider value={value}>
            {children}
        </ChatSessionsContext.Provider>
    );
}

export function useChatSessions() {
    const context = useContext(ChatSessionsContext);
    if (context === undefined) {
        throw new Error(
            "useChatSessions must be used within a ChatSessionsProvider"
        );
    }
    return context;
}

