"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useUpdateUserWatchlistItems } from "@/features/competitors/api";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Search, X } from "@/components/icons";

interface SearchResult {
  author_handle: string;
  name: string;
  followers_count: number;
  profile_image_url: string;
}

interface AddAccountsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shortId: string;
  existingHandles?: string[];
}

export function AddAccountsDialog({
  open,
  onOpenChange,
  shortId,
  existingHandles = [],
}: AddAccountsDialogProps) {
  const [handle, setHandle] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchAbortRef = useRef<AbortController | null>(null);

  const { mutateAsync: updateItems, isPending } = useUpdateUserWatchlistItems();
  const { toast } = useToast();

  const existingSet = new Set(existingHandles.map((h) => h.toLowerCase()));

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

  useEffect(() => {
    if (!open) {
      cancelPendingSearch();
      setHandle("");
      setSearchResults([]);
      setShowResults(false);
      setSearchLoading(false);
    }
  }, [open, cancelPendingSearch]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setShowResults(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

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
      const res = await fetch(
        `/api/user/search-authors?search_term=${encodeURIComponent(term)}&limit=8&start=0`,
        { signal: controller.signal }
      );
      if (!res.ok) throw new Error("Search failed");
      const data = await res.json();
      if (data.result?.length) {
        setSearchResults(
          data.result.map((a: { author_handle?: string; name?: string; followers_count?: number; profile_image_url?: string }) => ({
            author_handle: a.author_handle || "",
            name: a.name || a.author_handle || "",
            followers_count: a.followers_count || 0,
            profile_image_url: a.profile_image_url || "",
          }))
        );
        setShowResults(true);
      } else {
        setSearchResults([]);
        setShowResults(false);
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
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

  const handleResultClick = async (authorHandle: string) => {
    cancelPendingSearch();
    const clean = authorHandle.trim().replace(/^@/, "").toLowerCase();
    if (!clean || existingSet.has(clean)) {
      if (existingSet.has(clean)) {
        toast({ title: "Already in list", variant: "destructive" });
      }
      setHandle("");
      setSearchResults([]);
      setShowResults(false);
      setSearchLoading(false);
      return;
    }
    try {
      await updateItems({
        short_id: shortId,
        items: [{ author_handle: clean }],
      });
      existingSet.add(clean);
      toast({ title: "Added", description: `@${clean} added to list` });
      setHandle("");
      setSearchResults([]);
      setShowResults(false);
      onOpenChange(false);
    } catch (err) {
      toast({
        title: "Failed to add",
        description: err instanceof Error ? err.message : "Please try again",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !isPending && onOpenChange(o)}>
      <DialogContent
        bgBlur
        className="w-[90vw] max-w-sm border-0 bg-tertiary-bg overflow-visible"
      >
        <DialogHeader>
          <DialogTitle className="text-primary-text">Add Account</DialogTitle>
          <DialogDescription className="text-tertiary-text">
            Search for an account to add to this list.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="relative" ref={searchContainerRef}>
            <div className="relative">
              <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none z-10">
                <Search className="h-4 w-4 text-tertiary-text" />
              </div>
              <input
                type="text"
                autoComplete="off"
                placeholder="Search by name or @handle"
                value={handle}
                onChange={handleInputChange}
                disabled={isPending}
                className="w-full pl-10 pr-10 py-2.5 bg-secondary-bg border border-subtle-border rounded-lg text-primary-text text-sm placeholder:text-tertiary-text focus:outline-none focus:ring-2 focus:ring-red"
              />
                {handle && (
                  <button
                    type="button"
                    onClick={() => {
                      cancelPendingSearch();
                      setHandle("");
                      setSearchResults([]);
                      setShowResults(false);
                      setSearchLoading(false);
                    }}
                    className="absolute inset-y-0 right-3 flex items-center text-tertiary-text hover:text-primary-text"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
            </div>
            {showResults && searchResults.length > 0 && (
              <div className="absolute z-50 w-full mt-2 bg-secondary-bg border border-subtle-border rounded-lg shadow-xl max-h-[220px] overflow-y-auto">
                {searchResults.map((r) => {
                  const clean = r.author_handle.trim().replace(/^@/, "").toLowerCase();
                  const alreadyAdded = existingSet.has(clean);
                  return (
                    <button
                      key={r.author_handle}
                      type="button"
                      onClick={() => !alreadyAdded && handleResultClick(r.author_handle)}
                      disabled={alreadyAdded}
                      className={`w-full px-3 py-2.5 flex items-center gap-3 text-left transition-colors ${
                        alreadyAdded ? "opacity-50 cursor-not-allowed" : "hover:bg-subtle-bg"
                      }`}
                    >
                      {r.profile_image_url ? (
                        <img
                          src={r.profile_image_url}
                          alt={r.name}
                          className="w-8 h-8 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-subtle-bg flex items-center justify-center text-tertiary-text text-xs">
                          {r.name?.charAt(0) || "?"}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium truncate">{r.name}</div>
                        <div className="text-xs text-tertiary-text">
                          @{r.author_handle} · {r.followers_count.toLocaleString()} followers
                          {alreadyAdded && " · In list"}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
            {searchLoading && (
              <div className="absolute z-50 w-full mt-2 bg-secondary-bg border border-subtle-border rounded-lg p-3 flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-tertiary-text" />
                <span className="text-sm text-tertiary-text">Searching...</span>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
