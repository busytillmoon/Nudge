"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { flushSync } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MentionInput } from "@/components/ui/mention-input";
import {
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Plus, Star, Loader2, X, MessageSquare, Send, ArrowUp, Clock, ChevronDown, Trash2, Check, ImageIcon, Sparkles } from "@/components/icons";
import { cn } from "@/lib/utils";
import { SelectablePill } from "@/components/ui/selectable-pill";
import { Reasoning, ReasoningTrigger, ReasoningContent } from "@/components/ai-elements/reasoning";
import {
    ChainOfThought,
    ChainOfThoughtHeader,
    ChainOfThoughtContent,
    ChainOfThoughtStep,
    ChainOfThoughtSearchResults,
    ChainOfThoughtSearchResult,
    ChainOfThoughtImage,
} from "@/components/ai-elements/chain-of-thought";
import { MessageResponse } from "@/components/ai-elements/message";
import { useTwitterDatabaseSync } from "@/hooks/useTwitterDatabaseSync";
import Image from "next/image";
import {
    generateChatTitle,
    getAllChatSessions,
    type ChatSession
} from "@/lib/chatHistoryManager";
import { useChatSessions } from "@/contexts/ChatSessionsContext";

export type ComponentType = "competitors" | "default" | null;

// Generic suggestion type
export type Suggestion = {
    id: string;
    label: string;
    name?: string;
    image?: string;
    [key: string]: any; // Allow additional properties
};

// Generic message interface
export interface Message<TTab extends string = string, TSuggestion extends Suggestion = Suggestion> {
    role: "user" | "assistant";
    content: string;
    componentType?: ComponentType;
    tab?: TTab;
    suggestions?: TSuggestion[];
    pillOptions?: { id: string; label: string; tab?: TTab }[];
}

export interface Category {
    icon: React.ReactNode;
    title: string;
    prompts: string[];
}

// Chain of thought step structure
export type ChainOfThoughtStep = {
    icon: any;
    label: string;
    items?: string[];
    image?: { src: string; alt: string; caption?: string };
};

export type ChainOfThoughtData = {
    steps: ChainOfThoughtStep[];
};

export interface CopilotChatInterfaceProps<TTab extends string = string, TSuggestion extends Suggestion = Suggestion> {
    mode: "centered" | "sidebar" | "fullscreen";
    initialSuggestions?: TSuggestion[];
    initialMessages?: Message<TTab, TSuggestion>[]; // Pre-populate chat with existing messages
    onComplete?: (selectedIds: string[]) => void;
    className?: string;
    // Customization props
    title?: string;
    sidebarTitle?: string;
    showSuggestions?: boolean;
    showAddButton?: boolean;
    contextLabel?: string;
    // Minimize control
    isMinimized?: boolean;
    onMinimize?: (minimized: boolean) => void;
    // Chat functionality
    onSendMessage?: (message: string, onStreamChunk?: (chunk: string, fullText: string) => void) => Promise<{ content: string; componentType: ComponentType; tab?: TTab; pillOptions?: { id: string; label: string; tab?: TTab }[]; suggestions?: TSuggestion[] }>;
    categories?: Category[];
    showWelcomeScreen?: boolean;
    renderComponent?: (componentType: ComponentType, tab?: TTab) => React.ReactNode;
    // Footer input customization
    showFooterInput?: boolean;
    footerInputPlaceholder?: string;
    // Reasoning and chain of thought callbacks
    getChainOfThought?: (prompt: string) => ChainOfThoughtData | null;
    getReasoning?: (prompt: string) => string;
    defaultReasoning?: string;
    // Inline component rendering
    renderComponentsInline?: boolean; // If true, render components inline in messages instead of sidebar
    // Session persistence control
    persistSessions?: boolean; // If false, do not load/save chat sessions; treat each mount as a fresh chat
}

// Detect which component to load based on AI responses
function detectComponentType(messages: Message[]): ComponentType {
    if (messages.length === 0) return null;

    // Check assistant messages for component type (reverse to get most recent first)
    const reversedMessages = [...messages].reverse();

    for (const message of reversedMessages) {
        if (message.role === "assistant" && message.componentType) {
            return message.componentType;
        }
    }

    return null;
}

// Detect which tab to open based on AI responses
function detectTab<TTab extends string = string>(messages: Message<TTab>[]): TTab | undefined {
    if (messages.length === 0) return undefined;

    // Check assistant messages for tab (reverse to get most recent first)
    const reversedMessages = [...messages].reverse();

    for (const message of reversedMessages) {
        if (message.role === "assistant" && message.tab) {
            return message.tab;
        }
    }

    return undefined;
}

export function CopilotChatInterface<TTab extends string = string, TSuggestion extends Suggestion = Suggestion>({
    mode,
    initialSuggestions = [],
    initialMessages = [],
    persistSessions = true,
    onComplete,
    className,
    title,
    sidebarTitle,
    showSuggestions = true,
    showAddButton = true,
    contextLabel,
    isMinimized = false,
    onMinimize,
    onSendMessage,
    categories = [],
    showWelcomeScreen = false,
    renderComponent,
    showFooterInput = false,
    footerInputPlaceholder = "Type your message here...",
    getChainOfThought,
    getReasoning,
    defaultReasoning = "Processing your request...\n\n• Analyzing requirements\n• Gathering relevant data\n• Preparing response\n• Finalizing insights...",
    renderComponentsInline = false,
}: CopilotChatInterfaceProps<TTab, TSuggestion>) {
    const [searchQuery, setSearchQuery] = useState("");
    const [chatMessage, setChatMessage] = useState("");
    const [messages, setMessages] = useState<Message<TTab, TSuggestion>[]>(initialMessages);
    const [isTyping, setIsTyping] = useState(false);
    const [reasoningText, setReasoningText] = useState("");
    const [showReasoning, setShowReasoning] = useState(false);
    const [chainOfThoughtData, setChainOfThoughtData] = useState<ChainOfThoughtData | null>(null);
    const [chainOfThoughtOpen, setChainOfThoughtOpen] = useState(true);
    const [visibleStepsCount, setVisibleStepsCount] = useState(0); // Track how many steps are visible for typewriter effect
    const chainOfThoughtTypewriterRef = useRef<NodeJS.Timeout | null>(null);
    const hasStartedStreaming = useRef(false);
    const [isSidebarClosed, setIsSidebarClosed] = useState(false);

    const chatInputRef = useRef<{ focus: () => void; blur: () => void } | null>(null);

    const DEMO_SUGGESTIONS: TSuggestion[] = useMemo(() => ([
        { id: "polymarket", label: "Polymarket" },
        { id: "kalshi", label: "Kalshi" },
        { id: "forrestolab", label: "ForrestOLAB" },
        { id: "noise_xyz", label: "noise_xyz" },
    ] as TSuggestion[]), []);

    const normalizeSuggestions = useMemo<TSuggestion[]>(() => {
        if (!initialSuggestions || initialSuggestions.length === 0) return [];
        return initialSuggestions
            .filter((c: any) => c && (c.id || c.label))
            .map((c: any) => {
                const label = c.label ?? c.name ?? "";
                const id = String(c.id ?? "");
                return {
                    id,
                    label: String(label).replace(/^@/, ""),
                    name: c.name ? String(c.name) : undefined,
                    image: c.image ?? undefined,
                    ...c, // Preserve any additional properties
                } as TSuggestion;
            })
            .filter((c: TSuggestion) => c.id && c.label);
    }, [initialSuggestions]);

    const appendSuggestionToInput = (suggestion: TSuggestion) => {
        // Insert react-mentions markup token so it renders as a pill in MentionInput
        const displayText = suggestion.label || suggestion.name || "";
        const token = `@[${displayText}](${suggestion.id})`;
        setChatMessage((prev) => {
            const next = (prev || "").trimEnd();
            // Avoid duplicates
            if (next.includes(`](${suggestion.id})`) || next.includes(`@[${displayText}](`)) return prev;
            return (next ? `${next} ` : "") + token + " ";
        });
        // Focus input after insert (works for whichever MentionInput is currently mounted)
        setTimeout(() => {
            chatInputRef.current?.focus();
        }, 0);
    };

    const removeSuggestionFromInput = (suggestionId: string) => {
        setChatMessage((prev) => {
            const text = prev || "";
            // Remove any mention token with this id
            const escapedId = suggestionId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            const tokenRegex = new RegExp(String.raw`@\[[^\]]+\]\(${escapedId}\)\s*`, "g");
            const cleaned = text.replace(tokenRegex, " ").replace(/\s{2,}/g, " ").trim();
            return cleaned ? cleaned + " " : "";
        });
        setTimeout(() => {
            chatInputRef.current?.focus();
        }, 0);
    };

    const selectedMentions = useMemo(() => {
        const text = chatMessage || "";
        const results: { id: string; handle: string }[] = [];
        // Parse via standard capture groups (keep TS target-compatible)
        const regexNoNames = /@\[(.*?)\]\(([^)]+)\)/g;
        let match: RegExpExecArray | null;
        while ((match = regexNoNames.exec(text)) !== null) {
            const handle = (match[1] || "").trim();
            const id = (match[2] || "").trim();
            if (!id) continue;
            if (!results.some((r) => r.id === id)) results.push({ id, handle });
        }
        return results;
    }, [chatMessage]);

    const renderSelectedMentionsRow = () => {
        if (!selectedMentions.length) return null;
        return (
            <div className="mb-2 flex flex-wrap gap-2">
                {selectedMentions.map((m) => (
                    <SelectablePill
                        key={m.id}
                        label={`@${m.handle}`}
                        selected={true}
                        onClick={() => removeSuggestionFromInput(m.id)}
                        className="text-xs px-3 py-1"
                    />
                ))}
            </div>
        );
    };

    // Parse message content and render mentions as pills
    const renderMessageWithMentions = (content: string) => {
        const regex = /@\[(.*?)\]\(([^)]+)\)/g;
        const parts: Array<{ type: 'text' | 'mention'; content: string; id?: string; handle?: string }> = [];
        let lastIndex = 0;
        let match: RegExpExecArray | null;

        while ((match = regex.exec(content)) !== null) {
            // Add text before mention
            if (match.index > lastIndex) {
                const textBefore = content.substring(lastIndex, match.index);
                if (textBefore) {
                    parts.push({ type: 'text', content: textBefore });
                }
            }

            // Add mention
            const handle = (match[1] || "").trim();
            const id = (match[2] || "").trim();
            if (id && handle) {
                parts.push({ type: 'mention', content: handle, id, handle });
            }

            lastIndex = match.index + match[0].length;
        }

        // Add remaining text
        if (lastIndex < content.length) {
            const textAfter = content.substring(lastIndex);
            if (textAfter) {
                parts.push({ type: 'text', content: textAfter });
            }
        }

        // If no mentions found, return original content
        if (parts.length === 0) {
            return <p className="text-sm whitespace-pre-wrap leading-relaxed">{content}</p>;
        }

        return (
            <div className="text-sm leading-relaxed flex flex-wrap items-center gap-0.5">
                {parts.map((part, index) => {
                    if (part.type === 'mention') {
                        return (
                            <SelectablePill
                                key={`mention-${part.id}-${index}`}
                                label={`@${part.handle}`}
                                selected={false}
                                // disabled={true}
                                showCross={false}
                                className="cursor-default"
                            />
                        );
                    }
                    // Preserve whitespace and newlines in text
                    const textContent = part.content;
                    return (
                        <span key={`text-${index}`} className="whitespace-pre-wrap">
                            {textContent}
                        </span>
                    );
                })}
            </div>
        );
    };

    const shouldAttachCompetitorSuggestions = (promptOrContent: string, componentType?: ComponentType) => {
        if (componentType === "competitors") return true;
        const s = promptOrContent.toLowerCase();
        return (
            s.includes("competitor") ||
            s.includes("competitors") ||
            s.includes("saved by you") ||
            s.includes("watchlist") ||
            s.includes("curate")
        );
    };

    const shouldShowPillsOnThisAssistantMessage = (messagesUpToNow: Message<TTab, TSuggestion>[]) => {
        // Only show pills for the *first* assistant message in a chat session
        // (exclude the current placeholder assistant message, which is always last in our update paths)
        return !messagesUpToNow.some(
            (m) =>
                m.role === "assistant" &&
                ((m.content && m.content.trim().length > 0) ||
                    (m.suggestions && m.suggestions.length > 0))
        );
    };

    const getSuggestionsForContext = (): TSuggestion[] => {
        const fromProps = normalizeSuggestions.slice(0, 8);
        return fromProps.length > 0 ? fromProps : DEMO_SUGGESTIONS;
    };

    // Helper function to get favicon URL for a domain/item
    const getFaviconUrl = (item: string, size: number = 16): string | null => {
        // Skip items that don't look like domains
        if (item.startsWith("$") || item.includes("cashtag") ||
            item === "posts" || item === "comments" || item === "narrative") {
            return null;
        }

        // Extract domain from item
        let domain = item.trim();

        // Remove protocol if present
        domain = domain.replace(/^https?:\/\//, "");

        // Remove www. prefix for cleaner domain
        domain = domain.replace(/^www\./, "");

        // Remove path if present (take only the domain part)
        domain = domain.split("/")[0];

        // Remove port if present
        domain = domain.split(":")[0];

        // Special domain mappings for services
        const domainMappings: Record<string, string> = {
            "telegram": "telegram.org",
            "discord": "discord.com",
            "farcaster": "farcaster.xyz",
            "x.com": "x.com",
            "twitter": "x.com",
        };

        // Check if we have a specific mapping
        const lowerDomain = domain.toLowerCase();
        if (domainMappings[lowerDomain]) {
            domain = domainMappings[lowerDomain];
        } else if (!domain.includes(".")) {
            // If it's a simple word without dots, add .com (default)
            domain = `${domain}.com`;
        }

        return `https://www.google.com/s2/favicons?domain=${domain}&sz=${size}`;
    };

    // Chain of thought structure - use callback if provided
    const getPromptChainOfThought = (prompt: string): ChainOfThoughtData | null => {
        if (getChainOfThought) {
            return getChainOfThought(prompt);
        }
        return null;
    };

    // Chain of thought text - use callback if provided
    const getPromptReasoning = (prompt: string): string => {
        if (getReasoning) {
            return getReasoning(prompt);
        }
        return defaultReasoning;
    };

    // Chat session management - use global context
    const {
        chatSessions,
        currentChatId,
        setCurrentChatId,
        createNewChat: contextCreateNewChat,
        selectChat,
        deleteChat: contextDeleteChat,
        updateChatSession,
        refreshSessions,
    } = useChatSessions();

    // Typewriter effect state
    const typewriterQueueRef = useRef<string[]>([]);
    const typewriterIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const displayedTextRef = useRef<string>("");
    const targetTextRef = useRef<string>("");
    const isTypewritingRef = useRef<boolean>(false);

    // Get user profile image
    const { getProfileImage, getDisplayName } = useTwitterDatabaseSync();

    // Load chat sessions on mount and sync messages with current chat
    useEffect(() => {
        if (!persistSessions) {
            return;
        }

        if (mode === "fullscreen") {
            refreshSessions();

            // Create new chat if none exists
            if (!currentChatId && chatSessions.length === 0) {
                contextCreateNewChat();
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mode]); // Only run when mode changes

    // Track previous chat ID for sync
    const syncPrevChatIdRef = useRef<string | null>(null);

    // Initialize / update messages from initialMessages when they become available
    // - For non-fullscreen modes: use initialMessages once on mount
    // - For fullscreen: initialMessages are only used if there is no existing session (handled in the sync effect below)
    const initialMessagesSetRef = useRef(false);
    useEffect(() => {
        if (!initialMessagesSetRef.current && initialMessages.length > 0 && messages.length === 0) {
            setMessages(initialMessages);
            initialMessagesSetRef.current = true;
        }
    }, [initialMessages, messages.length]);

    // Sync messages when current chat changes
    useEffect(() => {
        if (!persistSessions) {
            return;
        }

        if (mode === "fullscreen" && currentChatId) {
            // Only sync if chat actually changed
            if (syncPrevChatIdRef.current === currentChatId) {
                return;
            }

            // Get fresh from storage to avoid dependency on chatSessions state
            const sessions = getAllChatSessions();
            const session = sessions.find(s => s.id === currentChatId);
            if (session) {
                setMessages(session.messages as Message<TTab, TSuggestion>[]);
            } else {
                // If no session found, use initialMessages if provided, otherwise empty
                setMessages(initialMessages.length > 0 ? initialMessages : []);
            }
            setChatMessage("");

            // Update ref
            syncPrevChatIdRef.current = currentChatId;
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentChatId, mode, persistSessions]); // Don't depend on chatSessions to avoid loops

    // Track previous messages to detect actual changes
    const prevMessagesRef = useRef<Message<TTab, TSuggestion>[]>([]);
    const prevChatIdRef = useRef<string | null>(null);

    // Auto-save chat session when messages change
    useEffect(() => {
        if (mode === "fullscreen" && currentChatId && persistSessions) {
            // Get existing session data from storage to avoid dependency on state
            const sessions = getAllChatSessions();
            const existingSession = sessions.find(s => s.id === currentChatId);

            // Check if messages actually changed
            const messagesChanged =
                JSON.stringify(prevMessagesRef.current) !== JSON.stringify(messages) ||
                prevChatIdRef.current !== currentChatId;

            // If chat changed, update refs but don't save (messages will be loaded by sync effect)
            if (prevChatIdRef.current !== currentChatId) {
                prevChatIdRef.current = currentChatId;
                prevMessagesRef.current = messages;
                return;
            }

            // If messages haven't changed, don't save
            if (!messagesChanged) {
                return;
            }

            // Find first user message for title
            const firstUserMessage = messages.find(m => m.role === "user");

            // Only update updatedAt if messages actually changed
            const updatedAt = messagesChanged ? Date.now() : (existingSession?.updatedAt || Date.now());

            // Only generate title if this is a new chat or if existing session has no title
            let title = existingSession?.title || "New Chat";
            if (firstUserMessage && (!existingSession || existingSession.title === "New Chat")) {
                title = generateChatTitle(firstUserMessage.content);
            }

            const session: ChatSession = {
                id: currentChatId,
                title: title,
                messages: messages as any, // ChatSession uses a generic message type
                createdAt: existingSession?.createdAt || Date.now(),
                updatedAt: updatedAt,
            };

            updateChatSession(session);

            // Update refs after saving
            prevMessagesRef.current = messages;
            prevChatIdRef.current = currentChatId;
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [messages, currentChatId, mode]);


    // Detect component type and tab based on messages
    const componentType = useMemo<ComponentType>(() => {
        return detectComponentType(messages);
    }, [messages]);

    const currentTab = useMemo<TTab | undefined>(() => {
        return detectTab<TTab>(messages);
    }, [messages]);

    // Check if we should show sidebar (only when there's a componentType that's not null and mode is fullscreen, and inline rendering is disabled)
    const shouldShowSidebar = useMemo(() => {
        return mode === "fullscreen" && componentType !== null && componentType !== undefined && !renderComponentsInline;
    }, [mode, componentType, renderComponentsInline]);

    // Reset sidebar closed state when componentType changes (new component should show sidebar)
    useEffect(() => {
        if (componentType !== null && componentType !== undefined) {
            setIsSidebarClosed(false);
        }
    }, [componentType]);

    const hasMessages = messages.length > 0;

    const firstAssistantIndex = useMemo(() => {
        return messages.findIndex((m) => m.role === "assistant");
    }, [messages]);


    // Cleanup typewriter on unmount
    useEffect(() => {
        return () => {
            if (typewriterIntervalRef.current) {
                clearTimeout(typewriterIntervalRef.current);
                typewriterIntervalRef.current = null;
            }
            if (chainOfThoughtTypewriterRef.current) {
                clearTimeout(chainOfThoughtTypewriterRef.current);
                chainOfThoughtTypewriterRef.current = null;
            }
        };
    }, []);

    const handleMinimize = () => {
        onMinimize?.(true);
    };

    const handleRestore = () => {
        onMinimize?.(false);
    };

    const handleSendMessage = async (overrideText?: string) => {
        const textToSend = (overrideText ?? chatMessage).trim();
        if (!textToSend) return;

        // Add user message
        const userMessage: Message<TTab, TSuggestion> = { role: "user", content: textToSend };
        setMessages((prev) => [...prev, userMessage]);
        const currentMessage = textToSend;
        setChatMessage("");

        // Show chain of thought reasoning if applicable
        const chainOfThought = getPromptChainOfThought(textToSend);
        if (chainOfThought) {
            setChainOfThoughtData(chainOfThought);
            setChainOfThoughtOpen(true); // Open when starting
            setVisibleStepsCount(1); // Show first step immediately
            setShowReasoning(true);

            // Start typewriter effect for steps (starting from step 1, since step 0 is already visible)
            let currentStep = 1;
            const showNextStep = () => {
                if (currentStep < chainOfThought.steps.length) {
                    setVisibleStepsCount(currentStep + 1);
                    currentStep++;
                    // Delay between steps
                    const delay = 600; // milliseconds between steps
                    chainOfThoughtTypewriterRef.current = setTimeout(showNextStep, delay);
                } else {
                    // All steps rendered, collapse after a short delay
                    setTimeout(() => {
                        setChainOfThoughtOpen(false);
                    }, 800);
                }
            };
            // Start showing next steps after a short delay to ensure first step is visible
            chainOfThoughtTypewriterRef.current = setTimeout(showNextStep, 600);
        }

        // If onSendMessage callback is provided, use it
        if (onSendMessage) {
            setIsTyping(true);

            // Create a placeholder assistant message that will be updated incrementally
            const assistantMessageId = Date.now().toString();
            const initialAssistantMessage: Message<TTab, TSuggestion> = {
                role: "assistant",
                content: "",
                componentType: null
            };
            setMessages((prev) => [...prev, initialAssistantMessage]);

            // Typewriter effect function - smoothly types one character at a time
            const startTypewriter = () => {
                if (isTypewritingRef.current) return;

                isTypewritingRef.current = true;
                const TYPEWRITER_SPEED = 3; // milliseconds per character for faster typing

                const processTypewriter = () => {
                    // Always process exactly one character at a time, no matter how fast chunks arrive
                    if (displayedTextRef.current.length < targetTextRef.current.length) {
                        // Add exactly one character
                        const nextChar = targetTextRef.current[displayedTextRef.current.length];
                        displayedTextRef.current += nextChar;

                        // Update UI immediately with current displayed text
                        // Use flushSync to force React to render synchronously for smooth typewriter effect
                        flushSync(() => {
                            setMessages((prev) => {
                                if (prev.length === 0) return prev;

                                const lastIndex = prev.length - 1;
                                const lastMessage = prev[lastIndex];

                                if (lastMessage && lastMessage.role === "assistant") {
                                    // Create completely new array with new message object
                                    return [
                                        ...prev.slice(0, lastIndex),
                                        {
                                            ...lastMessage,
                                            content: displayedTextRef.current
                                        }
                                    ];
                                }
                                return prev;
                            });
                        });

                        // Schedule next character immediately - don't wait if we're behind
                        typewriterIntervalRef.current = setTimeout(processTypewriter, TYPEWRITER_SPEED);
                    } else {
                        // Caught up - check again soon in case new chunks arrive
                        typewriterIntervalRef.current = setTimeout(processTypewriter, 10);
                    }
                };

                // Start immediately
                processTypewriter();
            };

            // Streaming callback to update the target text and trigger typewriter
            const onStreamChunk = (chunk: string, fullText: string) => {
                // Update target text as it streams in - this is the source of truth
                targetTextRef.current = fullText;

                // Always ensure typewriter is running when we have text
                // This ensures smooth character-by-character display even with fast chunks
                if (!isTypewritingRef.current && fullText.length > 0) {
                    // Start typewriter immediately
                    startTypewriter();
                } else if (isTypewritingRef.current && fullText.length > displayedTextRef.current.length) {
                    // If typewriter is running but paused, restart it to process new text
                    // The typewriter will continue from where it left off
                }
                // If typewriter is already running, it will continue processing one character at a time
            };

            // Reset typewriter state
            displayedTextRef.current = "";
            targetTextRef.current = "";
            isTypewritingRef.current = false;
            if (typewriterIntervalRef.current) {
                clearTimeout(typewriterIntervalRef.current);
                typewriterIntervalRef.current = null;
            }

            try {
                const aiResponse = await onSendMessage(currentMessage, onStreamChunk);

                // Ensure typewriter starts if it hasn't already (safety check)
                if (!isTypewritingRef.current && targetTextRef.current.length > 0) {
                    startTypewriter();
                }

                // Wait for typewriter to finish if it's still running
                const waitForTypewriter = () => {
                    return new Promise<void>((resolve) => {
                        const checkComplete = () => {
                            if (!isTypewritingRef.current || displayedTextRef.current.length >= targetTextRef.current.length) {
                                resolve();
                            } else {
                                setTimeout(checkComplete, 50);
                            }
                        };
                        checkComplete();
                    });
                };

                await waitForTypewriter();

                // Update the last message with final content, component type and pills
                // Note: content should already be set by typewriter, but we ensure it matches the final response
                setMessages((prev) => {
                    const newMessages = [...prev];
                    const lastMessage = newMessages[newMessages.length - 1];
                    if (lastMessage && lastMessage.role === "assistant") {
                        const priorMessages = newMessages.slice(0, -1);
                        const isFirstAssistant = shouldShowPillsOnThisAssistantMessage(priorMessages);

                        // Only update content if typewriter didn't finish (shouldn't happen, but safety check)
                        if (displayedTextRef.current.length < aiResponse.content.length) {
                            lastMessage.content = displayedTextRef.current;
                        } else {
                            lastMessage.content = aiResponse.content;
                        }
                        lastMessage.tab = aiResponse.tab;
                        lastMessage.pillOptions = aiResponse.pillOptions;

                        // If this is the first assistant message with pill options,
                        // keep chat in fullscreen mode (no component yet).
                        if (aiResponse.pillOptions && isFirstAssistant) {
                            lastMessage.componentType = null;
                        } else {
                            lastMessage.componentType = aiResponse.componentType;
                        }

                        // Handle suggestions from AI response or context
                        if (aiResponse.suggestions) {
                            lastMessage.suggestions = aiResponse.suggestions;
                        } else if (
                            isFirstAssistant &&
                            shouldAttachCompetitorSuggestions(currentMessage, aiResponse.componentType)
                        ) {
                            lastMessage.suggestions = getSuggestionsForContext();
                        } else {
                            lastMessage.suggestions = undefined;
                        }
                    }
                    return newMessages;
                });
            } catch (error) {
                console.error("Error getting AI response:", error);
                setMessages((prev) => {
                    const newMessages = [...prev];
                    const lastMessage = newMessages[newMessages.length - 1];
                    if (lastMessage && lastMessage.role === "assistant") {
                        lastMessage.content = "Sorry, I encountered an error. Please try again.";
                        lastMessage.componentType = null;
                    }
                    return newMessages;
                });
            } finally {
                // Clean up typewriter
                if (typewriterIntervalRef.current) {
                    clearTimeout(typewriterIntervalRef.current);
                    typewriterIntervalRef.current = null;
                }
                isTypewritingRef.current = false;
                setIsTyping(false);
            }
        } else {
            // Fallback: simple placeholder response
            setIsTyping(true);
            setTimeout(() => {
                setMessages((prev) => [
                    ...prev,
                    {
                        role: "assistant",
                        content: "I'm here to help! Real AI integration is coming soon. For now, use the competitor pills above to select your competitors.",
                        componentType: null
                    }
                ]);
                setIsTyping(false);
            }, 500);
        }
    };

    const handlePromptClick = async (prompt: string) => {
        setChatMessage(prompt);

        // Show chain of thought reasoning
        const chainOfThought = getPromptChainOfThought(prompt);
        if (chainOfThought) {
            setChainOfThoughtData(chainOfThought);
            setChainOfThoughtOpen(true); // Open when starting
            setVisibleStepsCount(1); // Show first step immediately
            setShowReasoning(true);

            // Start typewriter effect for steps (starting from step 1, since step 0 is already visible)
            let currentStep = 1;
            const showNextStep = () => {
                if (currentStep < chainOfThought.steps.length) {
                    setVisibleStepsCount(currentStep + 1);
                    currentStep++;
                    // Delay between steps
                    const delay = 600; // milliseconds between steps
                    chainOfThoughtTypewriterRef.current = setTimeout(showNextStep, delay);
                } else {
                    // All steps rendered, collapse after a short delay
                    setTimeout(() => {
                        setChainOfThoughtOpen(false);
                    }, 800);
                }
            };
            // Start showing next steps after a short delay to ensure first step is visible
            chainOfThoughtTypewriterRef.current = setTimeout(showNextStep, 600);
        } else {
            const reasoning = getPromptReasoning(prompt);
            setReasoningText(reasoning);
            setShowReasoning(true);
        }
        setIsTyping(true);

        // Auto-send the prompt after a short delay
        setTimeout(async () => {
            const userMessage: Message<TTab, TSuggestion> = { role: "user", content: prompt };
            setMessages((prev) => [...prev, userMessage]);
            setChatMessage("");

            if (onSendMessage) {

                // Create a placeholder assistant message that will be updated incrementally
                const initialAssistantMessage: Message<TTab, TSuggestion> = {
                    role: "assistant",
                    content: "",
                    componentType: null
                };
                setMessages((prev) => [...prev, initialAssistantMessage]);

                // Reset typewriter state
                displayedTextRef.current = "";
                targetTextRef.current = "";
                isTypewritingRef.current = false;
                if (typewriterIntervalRef.current) {
                    clearTimeout(typewriterIntervalRef.current);
                    typewriterIntervalRef.current = null;
                }

                // Typewriter effect function - smoothly types one character at a time
                const startTypewriter = () => {
                    if (isTypewritingRef.current) return;

                    isTypewritingRef.current = true;
                    const TYPEWRITER_SPEED = 3; // milliseconds per character for faster typing

                    const processTypewriter = () => {
                        // Always process exactly one character at a time, no matter how fast chunks arrive
                        if (displayedTextRef.current.length < targetTextRef.current.length) {
                            // Add exactly one character
                            const nextChar = targetTextRef.current[displayedTextRef.current.length];
                            displayedTextRef.current += nextChar;

                            // Update UI immediately with current displayed text
                            // Use flushSync to force React to render synchronously for smooth typewriter effect
                            flushSync(() => {
                                setMessages((prev) => {
                                    if (prev.length === 0) return prev;

                                    const lastIndex = prev.length - 1;
                                    const lastMessage = prev[lastIndex];

                                    if (lastMessage && lastMessage.role === "assistant") {
                                        // Create completely new array with new message object
                                        return [
                                            ...prev.slice(0, lastIndex),
                                            {
                                                ...lastMessage,
                                                content: displayedTextRef.current
                                            }
                                        ];
                                    }
                                    return prev;
                                });
                            });

                            // Schedule next character immediately - don't wait if we're behind
                            typewriterIntervalRef.current = setTimeout(processTypewriter, TYPEWRITER_SPEED);
                        } else {
                            // Caught up - check again soon in case new chunks arrive
                            typewriterIntervalRef.current = setTimeout(processTypewriter, 10);
                        }
                    };

                    processTypewriter();
                };

                // Streaming callback to update the target text and trigger typewriter
                const onStreamChunk = (chunk: string, fullText: string) => {
                    // Update target text as it streams in - this is the source of truth
                    targetTextRef.current = fullText;

                    // Always ensure typewriter is running when we have text
                    // This ensures smooth character-by-character display even with fast chunks
                    if (!isTypewritingRef.current && fullText.length > 0) {
                        startTypewriter();
                    }
                    // If typewriter is already running, it will continue processing one character at a time
                };

                try {
                    const aiResponse = await onSendMessage(prompt, onStreamChunk);

                    // Ensure typewriter starts if it hasn't already (safety check)
                    if (!isTypewritingRef.current && targetTextRef.current.length > 0) {
                        startTypewriter();
                    }

                    // Wait for typewriter to finish if it's still running
                    const waitForTypewriter = () => {
                        return new Promise<void>((resolve) => {
                            const checkComplete = () => {
                                if (!isTypewritingRef.current || displayedTextRef.current.length >= targetTextRef.current.length) {
                                    resolve();
                                } else {
                                    setTimeout(checkComplete, 50);
                                }
                            };
                            checkComplete();
                        });
                    };

                    await waitForTypewriter();

                    // Update the last message with final content, component type and pills
                    // Note: content should already be set by typewriter, but we ensure it matches the final response
                    setMessages((prev) => {
                        const newMessages = [...prev];
                        const lastMessage = newMessages[newMessages.length - 1];
                        if (lastMessage && lastMessage.role === "assistant") {
                            const priorMessages = newMessages.slice(0, -1);
                            const isFirstAssistant = shouldShowPillsOnThisAssistantMessage(priorMessages);

                            // Only update content if typewriter didn't finish (shouldn't happen, but safety check)
                            if (displayedTextRef.current.length < aiResponse.content.length) {
                                lastMessage.content = displayedTextRef.current;
                            } else {
                                lastMessage.content = aiResponse.content;
                            }
                            lastMessage.tab = aiResponse.tab;
                            lastMessage.pillOptions = aiResponse.pillOptions;

                            if (aiResponse.pillOptions && isFirstAssistant) {
                                lastMessage.componentType = null;
                            } else {
                                lastMessage.componentType = aiResponse.componentType;
                            }

                            // Handle suggestions from AI response or context
                            if (aiResponse.suggestions) {
                                lastMessage.suggestions = aiResponse.suggestions;
                            } else if (
                                isFirstAssistant &&
                                shouldAttachCompetitorSuggestions(prompt, aiResponse.componentType)
                            ) {
                                lastMessage.suggestions = getSuggestionsForContext();
                            } else {
                                lastMessage.suggestions = undefined;
                            }
                        }
                        return newMessages;
                    });
                } catch (error) {
                    console.error("Error getting AI response:", error);
                    setMessages((prev) => {
                        const newMessages = [...prev];
                        const lastMessage = newMessages[newMessages.length - 1];
                        if (lastMessage && lastMessage.role === "assistant") {
                            lastMessage.content = "Sorry, I encountered an error. Please try again.";
                            lastMessage.componentType = null;
                        }
                        return newMessages;
                    });
                } finally {
                    // Clean up typewriter
                    if (typewriterIntervalRef.current) {
                        clearTimeout(typewriterIntervalRef.current);
                        typewriterIntervalRef.current = null;
                    }
                    isTypewritingRef.current = false;
                    setIsTyping(false);
                    // Clean up chain of thought typewriter
                    if (chainOfThoughtTypewriterRef.current) {
                        clearTimeout(chainOfThoughtTypewriterRef.current);
                        chainOfThoughtTypewriterRef.current = null;
                    }

                    // Collapse chain of thought or hide reasoning after response is complete
                    // Note: Chain of thought will auto-collapse when typewriter completes
                    if (!chainOfThoughtData) {
                        setTimeout(() => {
                            setShowReasoning(false);
                            setReasoningText("");
                        }, 1000);
                    }
                }
            }
        }, 500); // Increased delay to show reasoning first
    };

    const handleNewChat = () => {
        // Clear messages first
        setMessages([]);
        setChatMessage("");

        // Create new chat
        const newSession = contextCreateNewChat();
        setCurrentChatId(newSession.id);

        // Update refs to track new chat
        prevChatIdRef.current = newSession.id;
        prevMessagesRef.current = [];
        syncPrevChatIdRef.current = newSession.id;
    };

    const handleSelectChat = (chatId: string) => {
        if (chatId === currentChatId) return;

        // Get fresh from storage
        const sessions = getAllChatSessions();
        const session = sessions.find(s => s.id === chatId);
        if (session) {
            selectChat(chatId);
            setMessages(session.messages as Message<TTab, TSuggestion>[]);
            setChatMessage("");
        }
    };


    const filteredSuggestions = useMemo(() => {
        if (!initialSuggestions || initialSuggestions.length === 0) {
            return [];
        }

        if (!searchQuery || searchQuery.trim() === "") {
            // If no search query, show all suggestions
            return initialSuggestions.filter((comp) => comp && comp.handle);
        }

        // Filter by search query
        const query = searchQuery.toLowerCase().trim();
        return initialSuggestions.filter((comp) => {
            if (!comp || !comp.handle) return false;
            const handle = comp.handle.toLowerCase();
            const name = comp.name?.toLowerCase() || "";
            return handle.includes(query) || name.includes(query);
        });
    }, [initialSuggestions, searchQuery]);

    const containerVariants = {
        centered: {
            width: "100%",
            maxWidth: "896px", // max-w-4xl
            height: "auto",
            x: 0,
            y: 0,
        },
        sidebar: {
            width: "384px", // w-96
            height: "100vh",
            x: 0,
            y: 0,
        },
    };

    // Fullscreen mode - render full page layout
    if (mode === "fullscreen") {
        return (
            <div className="flex flex-row min-h-[calc(100vh-56px)] relative">
                <div className={cn(
                    "flex flex-col flex-1",
                    shouldShowSidebar && "items-center"
                )}>

                    {/* Main Content Area - Conditionally shows component or full-screen chat */}
                    <div className={cn(
                        "flex-1 flex flex-col transition-all duration-300 overflow-y-auto w-full",
                        shouldShowSidebar && "max-w-6xl"
                    )}>
                        <AnimatePresence mode="wait">
                            {!hasMessages && showWelcomeScreen ? (
                                <motion.div
                                    key="welcome"
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -20 }}
                                    className={cn(
                                        "flex flex-col items-center justify-center px-6 py-12 min-h-full ",
                                        showFooterInput && (!hasMessages || !shouldShowSidebar) && "pb-40"
                                    )}
                                >
                                    <div className="max-w-xl w-full flex flex-col items-center justify-center">
                                        {/* Sparkle Icon */}
                                        {/* <div className="flex items-center justify-center gap-1 mb-4">
                                            <Star className="w-8 h-8 text-red fill-red" />
                                            <Star className="w-4 h-4 text-red fill-red opacity-60" />
                                            <Star className="w-4 h-4 text-red fill-red opacity-60" />
                                        </div> */}
                                        <Sparkles className="w-12 h-12 text-red" />

                                        {/* Ask Anything Heading */}
                                        <h1 className="text-3xl md:text-4xl font-bold text-red mb-12 text-center">
                                            Ask anything
                                        </h1>

                                        {/* Prompts Grid - 2x2 layout */}
                                        {categories.length > 0 && (() => {
                                            // Flatten all prompts from all categories
                                            const allPrompts = categories.flatMap(category => category.prompts);

                                            return (
                                                <div className="flex flex-wrap justify-center gap-4 w-fit">
                                                    {allPrompts.slice(0, 4).map((prompt, promptIndex) => (
                                                        <button
                                                            key={promptIndex}
                                                            onClick={() => handlePromptClick(prompt)}
                                                            className="text-left px-4 py-2 rounded-3xl bg-secondary-bg hover:bg-secondary-bg transition-colors group border border-neutral-border"
                                                        >
                                                            <div className="flex items-center gap-2">
                                                                <p className="text-sm text-primary-text group-hover:text-primary-text">
                                                                    {prompt}
                                                                </p>
                                                            </div>
                                                        </button>
                                                    ))}
                                                </div>
                                            );
                                        })()}
                                    </div>
                                </motion.div>
                            ) : componentType && renderComponent && !renderComponentsInline ? (
                                <motion.div
                                    key="component-view"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="w-full"
                                >
                                    {renderComponent(componentType, currentTab)}
                                </motion.div>
                            ) : (
                                // Full-screen chat when no componentType (null)
                                <motion.div
                                    key="full-screen-chat"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="flex flex-col h-full"
                                >
                                    {/* Full-screen chat interface */}
                                    <div className={cn(
                                        "flex-1 overflow-y-auto px-6 py-8",
                                        showFooterInput && (!hasMessages || !shouldShowSidebar) && "pb-48"
                                    )}>
                                        <div className={cn(
                                            "mx-auto space-y-3",
                                            shouldShowSidebar ? "max-w-4xl" : "max-w-4xl"
                                        )}>
                                            {messages.map((message, index) => (
                                                <>
                                                    {/* Chain of Thought element shown right before the first assistant response */}
                                                    {message.role === "assistant" &&
                                                        index === firstAssistantIndex &&
                                                        (chainOfThoughtData || reasoningText || showReasoning) && (
                                                            <div className="flex items-start gap-3 justify-start mb-2 ml-12" key={`chain-of-thought-${index}`}>
                                                                <div className="max-w-[75%]">
                                                                    {chainOfThoughtData ? (
                                                                        <ChainOfThought open={chainOfThoughtOpen} onOpenChange={setChainOfThoughtOpen} defaultOpen={true}>
                                                                            <ChainOfThoughtHeader />
                                                                            <ChainOfThoughtContent>
                                                                                {chainOfThoughtData.steps.map((step: { icon: any; label: string; items?: string[]; image?: { src: string; alt: string; caption?: string } }, stepIndex: number) => {
                                                                                    // Only show steps up to visibleStepsCount (typewriter effect)
                                                                                    if (stepIndex >= visibleStepsCount) {
                                                                                        return null;
                                                                                    }

                                                                                    const isLastVisible = stepIndex === visibleStepsCount - 1;
                                                                                    const isActive = isLastVisible && (isTyping || showReasoning);

                                                                                    return (
                                                                                        <ChainOfThoughtStep
                                                                                            key={stepIndex}
                                                                                            icon={step.icon}
                                                                                            label={
                                                                                                <div className="flex items-center gap-2 flex-wrap">
                                                                                                    <span>{step.label}</span>
                                                                                                    {step.items && step.items.length > 0 && (
                                                                                                        <ChainOfThoughtSearchResults>
                                                                                                            {step.items.map((item: string, itemIndex: number) => {
                                                                                                                const faviconUrl = getFaviconUrl(item);
                                                                                                                return (
                                                                                                                    <ChainOfThoughtSearchResult key={itemIndex}>
                                                                                                                        {faviconUrl ? (
                                                                                                                            <img
                                                                                                                                src={faviconUrl}
                                                                                                                                alt=""
                                                                                                                                className="w-3.5 h-3.5 rounded-sm flex-shrink-0"
                                                                                                                                onError={(e) => {
                                                                                                                                    // Hide image on error
                                                                                                                                    e.currentTarget.style.display = "none";
                                                                                                                                }}
                                                                                                                            />
                                                                                                                        ) : null}
                                                                                                                        <span>{item}</span>
                                                                                                                    </ChainOfThoughtSearchResult>
                                                                                                                );
                                                                                                            })}
                                                                                                        </ChainOfThoughtSearchResults>
                                                                                                    )}
                                                                                                </div>
                                                                                            }
                                                                                            status={isActive ? "active" : "complete"}
                                                                                        >
                                                                                            {step.image && (
                                                                                                <ChainOfThoughtImage caption={step.image.caption}>
                                                                                                    <Image
                                                                                                        src={step.image.src}
                                                                                                        alt={step.image.alt}
                                                                                                        width={200}
                                                                                                        height={200}
                                                                                                        className="rounded-lg object-cover h-auto max-w-full mx-auto"
                                                                                                        onError={(e) => {
                                                                                                            e.currentTarget.src = "/placeholder.svg?height=400&width=400";
                                                                                                        }}
                                                                                                    />
                                                                                                </ChainOfThoughtImage>
                                                                                            )}
                                                                                        </ChainOfThoughtStep>
                                                                                    );
                                                                                })}
                                                                            </ChainOfThoughtContent>
                                                                        </ChainOfThought>
                                                                    ) : (
                                                                        <Reasoning isStreaming={isTyping || showReasoning} defaultOpen={true}>
                                                                            <ReasoningTrigger />
                                                                            <ReasoningContent>{reasoningText || "Thinking..."}</ReasoningContent>
                                                                        </Reasoning>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        )}
                                                    <div
                                                        key={index}
                                                        className={cn(
                                                            "flex items-start gap-3",
                                                            message.role === "user" ? "justify-end" : "justify-start"
                                                        )}
                                                    >
                                                        {/* Avatar - Left for assistant, Right for user */}
                                                        {message.role === "assistant" ? (
                                                            <div className="flex-shrink-0 w-8 h-8 rounded-full overflow-hidden bg-subtle-bg border border-neutral-border flex items-center justify-center">
                                                                <Image
                                                                    src="/dopamyn_icon.svg"
                                                                    alt="Dopamyn AI"
                                                                    width={32}
                                                                    height={32}
                                                                    className="w-full h-full object-contain p-1"
                                                                    onError={(e) => {
                                                                        e.currentTarget.src = "/placeholder.svg?height=32&width=32";
                                                                    }}
                                                                />
                                                            </div>
                                                        ) : null}

                                                        <div
                                                            className={cn(
                                                                "rounded-2xl px-4 py-2 shadow-sm",
                                                                message.role === "user"
                                                                    ? "bg-subtle-border text-primary-text max-w-[75%]"
                                                                    : renderComponentsInline && message.componentType
                                                                        ? "bg-secondary-bg text-primary-text border border-neutral-border max-w-[90%]"
                                                                        : "bg-secondary-bg text-primary-text border border-neutral-border max-w-[75%]"
                                                            )}
                                                        >
                                                            {message.role === "user" ? (
                                                                renderMessageWithMentions(message.content)
                                                            ) : (
                                                                <>
                                                                    <MessageResponse className="text-sm leading-relaxed [&_*]:text-primary-text [&_strong]:font-semibold [&_em]:italic [&_code]:bg-secondary-bg [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-xs [&_pre]:bg-neutral-border [&_pre]:p-3 [&_pre]:rounded [&_pre]:overflow-x-auto [&_table]:border-collapse [&_table]:border [&_table]:border-neutral-border [&_th]:border [&_th]:border-neutral-border [&_th]:px-2 [&_th]:py-1 [&_th]:bg-subtle-bg [&_td]:border [&_td]:border-neutral-border [&_td]:px-2 [&_td]:py-1">
                                                                        {message.content}
                                                                    </MessageResponse>
                                                                    {message.suggestions && message.suggestions.length > 0 && (
                                                                        <div className="mt-3 flex flex-wrap gap-2">
                                                                            {message.suggestions.map((c) => {
                                                                                const isSelected = (chatMessage || "").includes(`](${c.id})`);
                                                                                const displayLabel = c.label || c.name || "";
                                                                                return (
                                                                                    <SelectablePill
                                                                                        key={c.id}
                                                                                        label={displayLabel.startsWith("@") ? displayLabel : `@${displayLabel}`}
                                                                                        selected={isSelected}
                                                                                        onClick={() => (isSelected ? removeSuggestionFromInput(c.id) : appendSuggestionToInput(c))}

                                                                                    />
                                                                                );
                                                                            })}
                                                                        </div>
                                                                    )}
                                                                    {message.pillOptions && message.pillOptions.length > 0 && (
                                                                        <div className="mt-3 flex flex-wrap gap-2">
                                                                            {message.pillOptions.map((option) => {
                                                                                // Check if this option was already selected (by checking if a message was sent with this label)
                                                                                const isSelected = messages.some((m, idx) =>
                                                                                    idx > messages.indexOf(message) &&
                                                                                    m.role === "user" &&
                                                                                    m.content.toLowerCase().includes(option.label.toLowerCase())
                                                                                );
                                                                                return (
                                                                                    <SelectablePill
                                                                                        key={option.id}
                                                                                        label={option.label}
                                                                                        selected={isSelected}
                                                                                        onClick={() => {
                                                                                            if (!isSelected) {
                                                                                                // Send immediately (don't rely on state updates)
                                                                                                handleSendMessage(option.label);
                                                                                            }
                                                                                        }}
                                                                                        disabled={isSelected}
                                                                                        className="px-4 py-2"
                                                                                    />
                                                                                );
                                                                            })}
                                                                        </div>
                                                                    )}
                                                                    {/* Inline component preview - inside message bubble */}
                                                                    {renderComponentsInline && message.componentType && renderComponent && (
                                                                        <div className="mt-4 -mx-4 -mb-3 border-t border-neutral-border pt-4">
                                                                            <div className="max-h-[600px] overflow-y-auto">
                                                                                {renderComponent(message.componentType, message.tab)}
                                                                            </div>
                                                                        </div>
                                                                    )}
                                                                </>
                                                            )}
                                                        </div>

                                                        {/* User avatar - Right side */}
                                                        {message.role === "user" ? (
                                                            <div className="flex-shrink-0 w-8 h-8 rounded-full overflow-hidden">
                                                                <Image
                                                                    src={getProfileImage()}
                                                                    alt={getDisplayName()}
                                                                    width={32}
                                                                    height={32}
                                                                    className="w-full h-full object-cover"
                                                                    onError={(e) => {
                                                                        e.currentTarget.src = "/placeholder.svg?height=32&width=32";
                                                                    }}
                                                                />
                                                            </div>
                                                        ) : null}
                                                    </div>
                                                </>
                                            ))}
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Chat Sidebar - Only appears when there's a componentType (not default) */}
                    <AnimatePresence>
                        {shouldShowSidebar && !isSidebarClosed && (
                            <motion.div
                                initial={{ x: "100%" }}
                                animate={{ x: 0 }}
                                exit={{ x: "100%" }}
                                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                                className="fixed right-0 top-[var(--app-sticky-top)] h-screen-minus-header w-[400px] bg-primary-bg border-l border-neutral-border shadow-xl z-40 flex flex-col"
                            >
                                {/* Sidebar Header */}
                                <div className="px-4 py-4 border-b border-neutral-border flex items-center justify-between gap-3">
                                    <div className="flex flex-col">
                                        <h2 className="text-lg font-semibold text-primary-text">
                                            {sidebarTitle || title || "AI Copilot"}
                                        </h2>
                                        {/* {chatSessions.length > 0 && (
                                            <span className="mt-0.5 text-xs text-secondary-text">
                                                Chat sessions
                                            </span>
                                        )} */}
                                    </div>
                                    <button
                                        onClick={() => setIsSidebarClosed(true)}
                                        className="w-8 h-8 rounded-lg flex items-center justify-center text-secondary-text hover:text-primary-text hover:bg-subtle-bg transition-colors flex-shrink-0"
                                        aria-label="Close sidebar"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>

                                    {/* <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <button
                                                className="inline-flex items-center gap-1.5 max-w-[220px] px-3 py-1.5 rounded-md border border-neutral-border bg-subtle-bg hover:bg-secondary-bg text-xs text-primary-text truncate"
                                                type="button"
                                            >
                                                <span className="truncate">
                                                    {chatSessions.find((s) => s.id === currentChatId)?.title || "New Chat"}
                                                </span>
                                                <ChevronDown className="w-3.5 h-3.5 text-secondary-text flex-shrink-0" />
                                            </button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent
                                            align="end"
                                            className="w-64 bg-primary-card border border-neutral-border shadow-lg"
                                        >
                                            <DropdownMenuItem
                                                onClick={() => {
                                                    handleNewChat();
                                                }}
                                                className="cursor-pointer"
                                            >
                                                <Plus className="w-3.5 h-3.5 mr-2" />
                                                <span>New chat</span>
                                            </DropdownMenuItem>
                                            {chatSessions.length > 0 && <DropdownMenuSeparator />}
                                            {chatSessions.map((session) => (
                                                <DropdownMenuItem
                                                    key={session.id}
                                                    onClick={() => handleSelectChat(session.id)}
                                                    className={cn(
                                                        "flex items-center gap-2 cursor-pointer",
                                                        session.id === currentChatId && "bg-secondary-bg text-primary-text"
                                                    )}
                                                >
                                                    <MessageSquare className="w-3.5 h-3.5 text-secondary-text flex-shrink-0" />
                                                    <span className="flex-1 truncate text-xs">
                                                        {session.title}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            contextDeleteChat(session.id);
                                                        }}
                                                        className="p-1 rounded hover:bg-neutral-border text-secondary-text hover:text-red flex-shrink-0"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </DropdownMenuItem>
                                            ))}
                                        </DropdownMenuContent>
                                    </DropdownMenu> */}
                                </div>

                                {/* Messages Area */}
                                <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
                                    {messages.map((message, index) => (
                                        <div
                                            key={index}
                                            className={cn(
                                                "flex items-start gap-2",
                                                message.role === "user" ? "justify-end" : "justify-start"
                                            )}
                                        >
                                            {/* Avatar - Left for assistant */}
                                            {message.role === "assistant" ? (
                                                <div className="flex-shrink-0 w-7 h-7 rounded-full overflow-hidden bg-subtle-bg border border-neutral-border flex items-center justify-center">
                                                    <Image
                                                        src="/dopamyn_icon.svg"
                                                        alt="Dopamyn AI"
                                                        width={28}
                                                        height={28}
                                                        className="w-full h-full object-contain p-0.5"
                                                        onError={(e) => {
                                                            e.currentTarget.src = "/placeholder.svg?height=28&width=28";
                                                        }}
                                                    />
                                                </div>
                                            ) : null}

                                            <div
                                                className={cn(
                                                    "rounded-3xl px-4 py-2",
                                                    message.role === "user"
                                                        ? "bg-subtle-border text-primary-text max-w-[80%]"
                                                        : renderComponentsInline && message.componentType
                                                            ? "bg-secondary-bg text-primary-text max-w-[95%]"
                                                            : "bg-secondary-bg text-primary-text max-w-[80%]"
                                                )}
                                            >
                                                {message.role === "user" ? (
                                                    renderMessageWithMentions(message.content)
                                                ) : (
                                                    <>
                                                        <MessageResponse className="text-sm [&_*]:text-primary-text [&_strong]:font-semibold [&_em]:italic [&_code]:bg-neutral-border [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-xs [&_pre]:bg-neutral-border [&_pre]:p-3 [&_pre]:rounded [&_pre]:overflow-x-auto [&_table]:border-collapse [&_table]:border [&_table]:border-neutral-border [&_th]:border [&_th]:border-neutral-border [&_th]:px-2 [&_th]:py-1 [&_th]:bg-subtle-bg [&_td]:border [&_td]:border-neutral-border [&_td]:px-2 [&_td]:py-1">
                                                            {message.content}
                                                        </MessageResponse>
                                                        {message.suggestions && message.suggestions.length > 0 && (
                                                            <div className="mt-2 flex flex-wrap gap-2">
                                                                {message.suggestions.map((c) => {
                                                                    const isSelected = (chatMessage || "").includes(`](${c.id})`);
                                                                    const displayLabel = c.label || c.name || "";
                                                                    return (
                                                                        <SelectablePill
                                                                            key={c.id}
                                                                            label={displayLabel.startsWith("@") ? displayLabel : `@${displayLabel}`}
                                                                            selected={isSelected}
                                                                            onClick={() => (isSelected ? removeSuggestionFromInput(c.id) : appendSuggestionToInput(c))}
                                                                        // className={cn(
                                                                        //     "text-xs px-3 py-1",
                                                                        //     isSelected && "ring-1 ring-red/30"
                                                                        // )}
                                                                        />
                                                                    );
                                                                })}
                                                            </div>
                                                        )}
                                                        {message.pillOptions && message.pillOptions.length > 0 && (
                                                            <div className="mt-2 flex flex-wrap gap-2">
                                                                {message.pillOptions.map((option) => {
                                                                    const isSelected = message.tab === option.tab;
                                                                    return (
                                                                        <SelectablePill
                                                                            key={option.id}
                                                                            label={option.label}
                                                                            selected={isSelected}
                                                                            onClick={() => {
                                                                                // Send immediately (don't rely on state updates)
                                                                                handleSendMessage(option.label);
                                                                            }}
                                                                        // className="px-4 py-2"
                                                                        />
                                                                    );
                                                                })}
                                                            </div>
                                                        )}
                                                        {/* Inline component preview - inside message bubble */}
                                                        {renderComponentsInline && message.componentType && renderComponent && (
                                                            <div className="mt-3 -mx-4 -mb-2 border-t border-neutral-border pt-3">
                                                                <div className="max-h-[500px] overflow-y-auto">
                                                                    {renderComponent(message.componentType, message.tab)}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </>
                                                )}
                                            </div>

                                            {/* User avatar - Right side */}
                                            {message.role === "user" ? (
                                                <div className="flex-shrink-0 w-7 h-7 rounded-full overflow-hidden border-2 border-red">
                                                    <Image
                                                        src={getProfileImage()}
                                                        alt={getDisplayName()}
                                                        width={28}
                                                        height={28}
                                                        className="w-full h-full object-cover"
                                                        onError={(e) => {
                                                            e.currentTarget.src = "/placeholder.svg?height=28&width=28";
                                                        }}
                                                    />
                                                </div>
                                            ) : null}
                                        </div>
                                    ))}
                                </div>

                                {/* Sidebar Input */}
                                <div className="px-4 py-4 border-t border-neutral-border">
                                    <div className="flex items-center gap-2">
                                        <MentionInput
                                            value={chatMessage}
                                            onChange={setChatMessage}
                                            onKeyDown={(e: React.KeyboardEvent) => {
                                                if (e.key === "Enter" && !e.shiftKey) {
                                                    e.preventDefault();
                                                    handleSendMessage();
                                                }
                                            }}
                                            placeholder="Type your message..."
                                            className="flex-1"
                                            disabled={isTyping}
                                            ref={chatInputRef}
                                        />
                                        <Button
                                            onClick={() => handleSendMessage()}
                                            disabled={!chatMessage.trim() || isTyping}
                                            size="icon"
                                            className="bg-red hover:bg-red"
                                        >
                                            {isTyping ? (
                                                <Loader2 className="w-4 h-4 animate-spin text-white" />
                                            ) : (
                                                <Send className="w-4 h-4 text-white" />
                                            )}
                                        </Button>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Floating reopen button - appears when sidebar is closed but should be visible */}
                    <AnimatePresence>
                        {shouldShowSidebar && isSidebarClosed && (
                            <motion.button
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.8 }}
                                transition={{ type: "spring", damping: 20, stiffness: 300 }}
                                onClick={() => setIsSidebarClosed(false)}
                                className="fixed right-4 top-[68px] w-10 h-10 rounded-lg bg-red hover:bg-red/90 text-white shadow-lg flex items-center justify-center z-40 transition-colors"
                                aria-label="Open sidebar"
                            >
                                <MessageSquare className="w-5 h-5" />
                            </motion.button>
                        )}
                    </AnimatePresence>

                    {/* Chat Input Footer - Visible when no messages OR when full-screen chat (no componentType) */}
                    {showFooterInput && (!hasMessages || !shouldShowSidebar) && (
                        <div className="sticky bottom-0 w-full flex flex-col items-center justify-center px-6 pt-4 z-10">
                            <div className="w-full max-w-4xl">
                                <div className="bg-secondary-bg rounded-lg px-4 py-2">
                                    <div className="flex flex-col gap-1">
                                        {/* Top row: Input Field */}
                                        <div className="w-full">
                                            <MentionInput
                                                value={chatMessage}
                                                onChange={setChatMessage}
                                                onKeyDown={(e: React.KeyboardEvent) => {
                                                    if (e.key === "Enter" && !e.shiftKey) {
                                                        e.preventDefault();
                                                        handleSendMessage();
                                                    }
                                                }}
                                                placeholder={footerInputPlaceholder}
                                                className="w-full"
                                                ref={chatInputRef}
                                            />
                                        </div>

                                        {/* Bottom row: Icons, Model selector, Send button */}
                                        <div className="flex items-center justify-between gap-3">
                                            {/* Left Icons */}
                                            <div className="flex items-center gap-2 flex-shrink-0">
                                                <button className="p-1.5 hover:bg-subtle-bg rounded transition-colors">
                                                    <Plus className="w-4 h-4 text-secondary-text" />
                                                </button>
                                                <button className="p-1.5 hover:bg-subtle-bg rounded transition-colors">
                                                    <Clock className="w-4 h-4 text-secondary-text" />
                                                </button>
                                            </div>

                                            {/* Right side: Model selector and Send button */}
                                            <div className="flex items-center gap-3">
                                                {/* Sonnet 4.5 Dropdown */}
                                                <button className="text-sm font-medium text-secondary-text px-2.5 py-1 rounded-full flex items-center gap-1.5 hover:bg-tertiary-bg transition-colors">
                                                    <span>Sonnet 4.5</span>
                                                    <ChevronDown className="w-4 h-4 text-secondary-text" />
                                                </button>

                                                {/* Send Button */}
                                                <Button
                                                    onClick={() => handleSendMessage()}
                                                    disabled={!chatMessage.trim()}
                                                    className="w-8 h-8 p-0 bg-red hover:bg-red rounded-lg flex-shrink-0 disabled:opacity-50"
                                                >
                                                    <ArrowUp className="w-4 h-4 text-white" />
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div className="text-center p-2 bg-primary-bg min-w-5xl">
                                <p className="text-xs text-secondary-text">Dopamyn is AI and can make mistakes. Please verify. We're only human... wait, we're not! 🤖</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    // If in sidebar mode and minimized, show minimized button
    if (mode === "sidebar" && isMinimized) {
        return (
            <motion.button
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleRestore}
                className={cn(
                    "fixed bottom-6 right-6 w-14 h-14 rounded-full bg-red shadow-lg flex items-center justify-center text-white z-50 hover:shadow-xl transition-shadow",
                    className
                )}
                style={{ background: "rgba(219, 68, 70, 0.9)" }}
            >
                <MessageSquare className="w-6 h-6" />
            </motion.button>
        );
    }

    return (
        <motion.div
            initial={mode === "centered" ? "centered" : "sidebar"}
            animate={mode}
            variants={containerVariants}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
                "flex flex-col bg-primary-bg transition-colors duration-500",
                mode === "sidebar"
                    ? "fixed right-0 top-0 border-l border-neutral-border z-40 shadow-xl overflow-y-auto"
                    : "mx-auto px-4 py-8",
                className
            )}
        >
            <div className={cn("flex flex-col", mode === "sidebar" ? "p-4 h-full" : "max-w-4xl mx-auto w-full")}>
                {/* Header / Title Area */}
                <div className={cn("mb-8", mode === "sidebar" && "mb-4")}>
                    <div className="flex items-center justify-between">
                        <h1
                            className={cn(
                                "font-bold text-primary-text transition-all",
                                mode === "sidebar" ? "text-lg" : "text-3xl mb-8"
                            )}
                        >
                            {mode === "sidebar"
                                ? (sidebarTitle || title || "AI Copilot")
                                : (title || "Who are your competitors")
                            }
                        </h1>

                        {/* Minimize button - only show in sidebar mode */}
                        {mode === "sidebar" && onMinimize && (
                            <button
                                onClick={handleMinimize}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-secondary-text hover:text-primary-text hover:bg-subtle-bg transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        )}
                    </div>

                    {/* AI Reasoning / Thinking Section - ABOVE suggestions */}
                    {(reasoningText || showReasoning) && (
                        <div className="mb-6">
                            <Reasoning isStreaming={isTyping || showReasoning} defaultOpen={true}>
                                <ReasoningTrigger />
                                <ReasoningContent>{reasoningText || "Thinking..."}</ReasoningContent>
                            </Reasoning>
                        </div>
                    )}

                    {/* Copilot's Insights Label */}
                    {showSuggestions && (
                        <div className="flex items-center gap-2 mb-4">
                            <Star className="w-3.5 h-3.5 text-secondary-text" />
                            <span className="text-sm text-secondary-text">
                                {contextLabel || (mode === "sidebar" ? "Context" : "Copilot's insights")}
                            </span>
                        </div>
                    )}

                    {/* Suggestions */}
                    {showSuggestions && (
                        <div className="flex flex-wrap gap-3 items-center">
                            {filteredSuggestions.length === 0 && initialSuggestions.length > 0 && (
                                <p className="text-sm text-secondary-text">No matches found. Try a different search.</p>
                            )}
                            {filteredSuggestions.length === 0 && initialSuggestions.length === 0 && (
                                <p className="text-sm text-secondary-text">No suggestions available.</p>
                            )}
                            {filteredSuggestions.map((suggestion: TSuggestion) => (
                                <SelectablePill
                                    key={suggestion.id}
                                    label={suggestion.label || suggestion.name || ""}
                                    selected={false}
                                />
                            ))}
                        </div>
                    )}
                </div>

                {/* Chat Input Section */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className={cn(
                        "mt-6",
                        mode === "sidebar" ? "border-t border-neutral-border pt-4" : ""
                    )}
                >
                    <div className="flex gap-2">
                        <MentionInput
                            value={chatMessage}
                            onChange={setChatMessage}
                            onKeyDown={(e: React.KeyboardEvent) => {
                                if (e.key === "Enter" && !e.shiftKey) {
                                    e.preventDefault();
                                    handleSendMessage();
                                }
                            }}
                            placeholder={isTyping ? "AI is thinking..." : (mode === "centered" ? "Ask me anything about your competitors..." : "Type your message...")}
                            className="flex-1"
                            disabled={isTyping}
                            ref={chatInputRef}
                        />
                        <Button
                            size="icon"
                            onClick={() => handleSendMessage()}
                            disabled={!chatMessage.trim() || isTyping}
                            className="bg-red hover:bg-red text-white"
                        >
                            {isTyping ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                        </Button>
                    </div>

                    {/* Continue button for centered mode */}
                    {mode === "centered" && onComplete && (
                        <div className="flex items-center justify-end gap-4 mt-6">
                            <button
                                onClick={() => onComplete?.([])}
                                className="text-sm text-secondary-text underline hover:text-primary-text transition-colors"
                            >
                                I want to explore myself
                            </button>
                            <Button
                                onClick={() => onComplete?.([])}
                                size="lg"
                                className="px-8 rounded-lg bg-[#1a1a1a] text-white hover:bg-black/90"
                            >
                                Continue
                            </Button>
                        </div>
                    )}
                </motion.div>
            </div>
        </motion.div>
    );
}
