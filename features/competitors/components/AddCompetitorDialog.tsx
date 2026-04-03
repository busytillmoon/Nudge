"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAddCompetitors } from "@/features/competitors/api";
import { useToast } from "@/hooks/use-toast";
import { getClerkToken } from "@/lib/auth/clerk-token";
import { isAuthenticationErrorMessage } from "@/lib/auth-error";
import { Loader2, Search, X } from "@/components/icons";

interface SearchResult {
    author_handle: string;
    name: string;
    followers_count: number;
    profile_image_url: string;
}

interface SearchAuthorApiResult {
    author_handle?: string;
    name?: string;
    followers_count?: number;
    profile_image_url?: string;
}

interface AddCompetitorDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    watchlistShortId?: string | null;
}

function normalizeCompetitorHandle(raw: string): string {
    const trimmed = raw.trim();
    if (!trimmed) return "";

    const withoutDomain = trimmed.replace(
        /^https?:\/\/(www\.)?(x|twitter)\.com\//i,
        ""
    );
    const withoutPath = withoutDomain.split("/")[0] || withoutDomain;
    return withoutPath.replace(/^@+/, "").trim();
}

function extractHandlesFromInput(raw: string): string[] {
    return raw
        .split(/[\n,]+/)
        .map(normalizeCompetitorHandle)
        .filter(Boolean);
}

function dedupeHandles(handles: string[]): string[] {
    const seen = new Set<string>();
    const unique: string[] = [];

    handles.forEach((candidate) => {
        const key = candidate.toLowerCase();
        if (!seen.has(key)) {
            seen.add(key);
            unique.push(candidate);
        }
    });

    return unique;
}

export function AddCompetitorDialog({ open, onOpenChange, watchlistShortId }: AddCompetitorDialogProps) {
    const [handle, setHandle] = useState("");
    const [selectedHandles, setSelectedHandles] = useState<string[]>([]);
    const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
    const [showResults, setShowResults] = useState(false);
    const [searchLoading, setSearchLoading] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(-1);
    const searchContainerRef = useRef<HTMLDivElement>(null);
    const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const searchAbortRef = useRef<AbortController | null>(null);

    const { mutate: addCompetitors, isPending } = useAddCompetitors();
    const { toast } = useToast();

    const cancelPendingSearch = useCallback(() => {
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
            searchTimeoutRef.current = null;
        }

        if (searchAbortRef.current) {
            searchAbortRef.current.abort();
            searchAbortRef.current = null;
        }
    }, []);

    const clearInput = useCallback(() => {
        cancelPendingSearch();
        setHandle("");
        setSearchResults([]);
        setShowResults(false);
        setSearchLoading(false);
        setSelectedIndex(-1);
    }, [cancelPendingSearch]);

    const queueHandles = useCallback((input: string) => {
        const parsedHandles = extractHandlesFromInput(input);
        if (parsedHandles.length === 0) return;

        setSelectedHandles((prev) => {
            const seen = new Set(prev.map((item) => item.toLowerCase()));
            const additions: string[] = [];
            parsedHandles.forEach((item) => {
                const key = item.toLowerCase();
                if (!seen.has(key)) {
                    seen.add(key);
                    additions.push(item);
                }
            });

            return additions.length > 0 ? [...prev, ...additions] : prev;
        });
    }, []);

    // Reset state when dialog closes
    useEffect(() => {
        if (!open) {
            cancelPendingSearch();
            setHandle("");
            setSelectedHandles([]);
            setSearchResults([]);
            setShowResults(false);
            setSearchLoading(false);
            setSelectedIndex(-1);
        }
    }, [open, cancelPendingSearch]);

    // Handle clicking outside search results
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                searchContainerRef.current &&
                !searchContainerRef.current.contains(event.target as Node)
            ) {
                setShowResults(false);
                setSelectedIndex(-1);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Reset selected index when results change
    useEffect(() => {
        setSelectedIndex(-1);
    }, [searchResults]);

    useEffect(() => {
        return () => {
            cancelPendingSearch();
        };
    }, [cancelPendingSearch]);

    const searchAuthors = useCallback(async (term: string) => {
        if (!term.trim() || term.trim().length < 2) {
            setSearchResults([]);
            setShowResults(false);
            setSearchLoading(false);
            return;
        }

        if (searchAbortRef.current) {
            searchAbortRef.current.abort();
        }

        const controller = new AbortController();
        searchAbortRef.current = controller;
        setSearchLoading(true);
        try {
            const token = await getClerkToken();
            const headers: HeadersInit = {
                Accept: "application/json",
            };
            if (token) {
                headers.Authorization = `Bearer ${token}`;
            }

            const response = await fetch(
                `/api/user/search-authors?search_term=${encodeURIComponent(term)}&limit=8&start=0`,
                { signal: controller.signal, headers }
            );

            if (!response.ok) {
                const err = await response.json().catch(() => ({} as { error?: string }));
                throw new Error(err.error || `Search failed: ${response.status}`);
            }

            const data = await response.json();

            if (data.result && data.result.length > 0) {
                const authors = data.result.map((author: SearchAuthorApiResult) => ({
                    author_handle: author.author_handle || "",
                    name: author.name || author.author_handle || "",
                    followers_count: author.followers_count || 0,
                    profile_image_url: author.profile_image_url || "",
                }));
                setSearchResults(authors);
                setShowResults(true);
            } else {
                setSearchResults([]);
                setShowResults(false);
            }
        } catch (err) {
            if (err instanceof Error && err.name === "AbortError") {
                return;
            }
            console.error("Error searching authors:", err);
            setSearchResults([]);
            setShowResults(false);
        } finally {
            if (!controller.signal.aborted) {
                setSearchLoading(false);
            }
        }
    }, []);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setHandle(value);

        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
            searchTimeoutRef.current = null;
        }

        // Multi-add input should not trigger account search.
        if (/[\n,]/.test(value)) {
            if (searchAbortRef.current) {
                searchAbortRef.current.abort();
                searchAbortRef.current = null;
            }
            setSearchResults([]);
            setShowResults(false);
            setSearchLoading(false);
            return;
        }

        if (!value.trim() || value.trim().length < 2) {
            if (searchAbortRef.current) {
                searchAbortRef.current.abort();
                searchAbortRef.current = null;
            }
            setSearchResults([]);
            setShowResults(false);
            setSearchLoading(false);
            return;
        }

        searchTimeoutRef.current = setTimeout(() => {
            void searchAuthors(value);
        }, 350);
    };

    const handleResultClick = (authorHandle: string) => {
        queueHandles(authorHandle);
        clearInput();
    };

    const removeSelectedHandle = (targetHandle: string) => {
        const target = targetHandle.toLowerCase();
        setSelectedHandles((prev) =>
            prev.filter((item) => item.toLowerCase() !== target)
        );
    };

    const handleSubmit = useCallback((e?: React.FormEvent) => {
        e?.preventDefault();

        const handlesToSubmit = dedupeHandles([
            ...selectedHandles,
            ...extractHandlesFromInput(handle),
        ]);

        if (handlesToSubmit.length === 0) {
            toast({
                title: "Invalid input",
                description: "Please add at least one Twitter handle",
                variant: "destructive",
            });
            return;
        }

        addCompetitors(
            {
                competitors: handlesToSubmit,
                short_id: watchlistShortId || undefined,
            },
            {
                onSuccess: () => {
                    const addedCount = handlesToSubmit.length;
                    toast({
                        title: "Success",
                        description:
                            addedCount === 1
                                ? `Added @${handlesToSubmit[0]} to competitors`
                                : `Added ${addedCount} competitors`,
                    });
                    setHandle("");
                    setSelectedHandles([]);
                    setSearchResults([]);
                    setShowResults(false);
                    onOpenChange(false);
                },
                onError: (error: Error) => {
                    toast({
                        title: "Error",
                        description: isAuthenticationErrorMessage(error.message)
                            ? "Account connection required. Please reconnect your 𝕏 account and try again."
                            : error.message || "Failed to add competitors",
                        variant: "destructive",
                    });
                },
            }
        );
    }, [addCompetitors, handle, onOpenChange, selectedHandles, toast, watchlistShortId]);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (!showResults || searchResults.length === 0) {
            if (e.key === "Enter") {
                e.preventDefault();
                if (handle.trim()) {
                    queueHandles(handle);
                    clearInput();
                } else if (selectedHandles.length > 0) {
                    handleSubmit();
                }
            }
            return;
        }

        switch (e.key) {
            case "ArrowDown":
                e.preventDefault();
                setSelectedIndex((prev) =>
                    prev < searchResults.length - 1 ? prev + 1 : 0
                );
                break;
            case "ArrowUp":
                e.preventDefault();
                setSelectedIndex((prev) =>
                    prev > 0 ? prev - 1 : searchResults.length - 1
                );
                break;
            case "Enter":
                e.preventDefault();
                if (selectedIndex >= 0 && selectedIndex < searchResults.length) {
                    handleResultClick(searchResults[selectedIndex].author_handle);
                } else {
                    queueHandles(handle);
                    clearInput();
                }
                break;
            case "Escape":
                setShowResults(false);
                setSelectedIndex(-1);
                break;
        }
    };

    const handleClose = () => {
        if (!isPending) {
            cancelPendingSearch();
            setHandle("");
            setSelectedHandles([]);
            setSearchResults([]);
            setShowResults(false);
            setSearchLoading(false);
            setSelectedIndex(-1);
            onOpenChange(false);
        }
    };

    const handlesToSubmit = dedupeHandles([
        ...selectedHandles,
        ...extractHandlesFromInput(handle),
    ]);
    const submitDisabled = isPending || handlesToSubmit.length === 0;

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent
                bgBlur
                className="w-[90vw] max-w-sm sm:max-w-sm border-0 bg-tertiary-bg overflow-visible"
            >
                <DialogHeader>
                    <DialogTitle className="text-primary-text">Add Competitors</DialogTitle>
                    <DialogDescription className="text-tertiary-text">
                        Search and queue one or more Twitter handles, then add all at once.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="relative" ref={searchContainerRef}>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none z-10">
                                <Search className="h-4 w-4 text-tertiary-text" />
                            </div>
                            <input
                                type="text"
                                autoComplete="off"
                                placeholder="Search by name, @handle, or paste comma-separated handles"
                                value={handle}
                                onChange={handleInputChange}
                                onKeyDown={handleKeyDown}
                                onFocus={() => {
                                    if (searchResults.length > 0) {
                                        setShowResults(true);
                                    }
                                }}
                                disabled={isPending}
                                autoFocus
                                className="w-full pl-10 pr-10 py-2.5 bg-secondary-bg border border-subtle-border rounded-lg text-primary-text text-sm placeholder:text-tertiary-text focus:outline-none focus:ring-2 focus:ring-red focus:border-red transition-all"
                            />
                            {handle && (
                                <button
                                    type="button"
                                    onClick={clearInput}
                                    className="absolute inset-y-0 right-3 flex items-center text-tertiary-text hover:text-primary-text transition-colors z-10"
                                    aria-label="Clear search"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            )}
                        </div>

                        {/* Search Results Dropdown */}
                        {showResults && searchResults.length > 0 && (
                            <div className="absolute z-50 w-full mt-2 bg-secondary-bg border border-subtle-border rounded-lg shadow-xl max-h-[280px] overflow-y-auto">
                                {searchResults.map((result, index) => (
                                    <button
                                        key={result.author_handle}
                                        type="button"
                                        onClick={() => handleResultClick(result.author_handle)}
                                        className={`w-full px-3 py-2.5 flex items-center gap-3 transition-all duration-150 border-b border-subtle-border last:border-0 focus:outline-none ${
                                            selectedIndex === index
                                                ? "bg-red/20 border-l-2 border-l-red"
                                                : "hover:bg-subtle-bg"
                                        }`}
                                    >
                                        {result.profile_image_url ? (
                                            <img
                                                src={result.profile_image_url}
                                                alt={result.name}
                                                className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                                                onError={(e) => {
                                                    e.currentTarget.style.display = "none";
                                                }}
                                            />
                                        ) : (
                                            <div className="w-8 h-8 rounded-full bg-subtle-bg flex items-center justify-center flex-shrink-0">
                                                <span className="text-tertiary-text text-xs">
                                                    {result.name.charAt(0).toUpperCase()}
                                                </span>
                                            </div>
                                        )}
                                        <div className="flex-1 text-left min-w-0">
                                            <div className="text-sm font-medium text-primary-text truncate">
                                                {result.name}
                                            </div>
                                            <div className="text-xs text-tertiary-text truncate">
                                                @{result.author_handle} · {result.followers_count.toLocaleString()} followers
                                            </div>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}

                        {/* Loading state */}
                        {searchLoading && (
                            <div className="absolute z-50 w-full mt-2 bg-secondary-bg border border-subtle-border rounded-lg shadow-xl p-3">
                                <div className="flex items-center justify-center gap-2 text-tertiary-text">
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red"></div>
                                    <span className="text-sm">Searching...</span>
                                </div>
                            </div>
                        )}

                        {/* No results */}
                        {!searchLoading &&
                            handle &&
                            handle.length >= 2 &&
                            !/[\n,]/.test(handle) &&
                            searchResults.length === 0 &&
                            showResults && (
                                <div className="absolute z-50 w-full mt-2 bg-secondary-bg border border-subtle-border rounded-lg shadow-xl p-3">
                                    <div className="text-center text-tertiary-text">
                                        <p className="text-sm">No accounts found</p>
                                        <p className="text-xs mt-1">
                                            You can still add &quot;{handle}&quot; manually
                                        </p>
                                    </div>
                                </div>
                            )}
                    </div>

                    {selectedHandles.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                            {selectedHandles.map((selectedHandle) => (
                                <span
                                    key={selectedHandle.toLowerCase()}
                                    className="inline-flex items-center gap-1 rounded-full bg-subtle-bg px-2.5 py-1 text-xs text-primary-text"
                                >
                                    @{selectedHandle}
                                    <button
                                        type="button"
                                        className="text-tertiary-text hover:text-primary-text"
                                        onClick={() => removeSelectedHandle(selectedHandle)}
                                        aria-label={`Remove @${selectedHandle}`}
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            ))}
                        </div>
                    )}

                    <div className="flex gap-3">
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={handleClose}
                            disabled={isPending}
                            className="flex-1"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={submitDisabled}
                            className="flex-1"
                        >
                            {isPending ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Adding...
                                </>
                            ) : (
                                handlesToSubmit.length <= 1
                                    ? "Add Competitor"
                                    : `Add ${handlesToSubmit.length} Competitors`
                            )}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
