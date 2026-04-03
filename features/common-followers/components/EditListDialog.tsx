"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  useEditWatchlist,
  useUpdateUserWatchlistItems,
} from "@/features/competitors/api";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Search, X } from "@/components/icons";
import { AccountHandlePill } from "@/features/common-followers/components/AccountHandlePill";
import { parseHandlesFromCsvText } from "@/features/common-followers/handle-csv";

interface SearchResult {
  author_handle: string;
  name: string;
  followers_count: number;
  profile_image_url: string;
}

interface EditListDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shortId: string;
  currentName: string;
  onSuccess?: () => void;
  existingHandles?: string[];
  enableAccountEditor?: boolean;
}

export function EditListDialog({
  open,
  onOpenChange,
  shortId,
  currentName,
  onSuccess,
  existingHandles = [],
  enableAccountEditor = false,
}: EditListDialogProps) {
  const [listName, setListName] = useState(currentName);
  const [handle, setHandle] = useState("");
  const [pendingHandles, setPendingHandles] = useState<string[]>([]);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchAbortRef = useRef<AbortController | null>(null);

  const { mutateAsync: editWatchlist, isPending: isPendingEdit } = useEditWatchlist();
  const { mutateAsync: updateItems, isPending: isPendingAdd } =
    useUpdateUserWatchlistItems();
  const { toast } = useToast();

  const isPending = isPendingEdit || isPendingAdd;

  const existingSet = useMemo(
    () =>
      new Set(
        existingHandles.map((h) => h.trim().replace(/^@/, "").toLowerCase())
      ),
    [existingHandles]
  );
  const existingDisplayHandles = useMemo(() => {
    const seen = new Set<string>();
    const ordered: string[] = [];
    for (const handleValue of existingHandles) {
      const normalized = handleValue.trim().replace(/^@/, "").toLowerCase();
      if (!normalized || seen.has(normalized)) continue;
      seen.add(normalized);
      ordered.push(normalized);
    }
    return ordered;
  }, [existingHandles]);

  const pendingSet = useMemo(() => new Set(pendingHandles), [pendingHandles]);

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
    if (open) {
      setListName(currentName);
      setHandle("");
      setPendingHandles([]);
      setSearchResults([]);
      setShowResults(false);
      setSearchLoading(false);
      return;
    }

    cancelPendingSearch();
    setHandle("");
    setPendingHandles([]);
    setSearchResults([]);
    setShowResults(false);
    setSearchLoading(false);
  }, [open, currentName, cancelPendingSearch]);

  useEffect(() => {
    if (!enableAccountEditor) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setShowResults(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [enableAccountEditor]);

  useEffect(() => {
    return () => {
      cancelPendingSearch();
    };
  }, [cancelPendingSearch]);

  const searchAuthors = useCallback(
    async (term: string) => {
      if (!enableAccountEditor) return;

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
          `/api/user/search-authors?search_term=${encodeURIComponent(
            term
          )}&limit=8&start=0`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error("Search failed");

        const data = await res.json();
        if (data.result?.length) {
          setSearchResults(
            data.result.map(
              (a: {
                author_handle?: string;
                name?: string;
                followers_count?: number;
                profile_image_url?: string;
              }) => ({
                author_handle: a.author_handle || "",
                name: a.name || a.author_handle || "",
                followers_count: a.followers_count || 0,
                profile_image_url: a.profile_image_url || "",
              })
            )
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
    },
    [enableAccountEditor]
  );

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

  const handleResultClick = (authorHandle: string) => {
    const clean = authorHandle.trim().replace(/^@/, "").toLowerCase();
    if (!clean) return;

    if (existingSet.has(clean)) {
      toast({ title: "Already in list", variant: "destructive" });
      return;
    }

    if (pendingSet.has(clean)) {
      toast({ title: "Already queued", variant: "destructive" });
      return;
    }

    setPendingHandles((prev) => [...prev, clean]);
    setHandle("");
    setSearchResults([]);
    setShowResults(false);
    setSearchLoading(false);
  };

  const removePendingHandle = (h: string) => {
    setPendingHandles((prev) => prev.filter((x) => x !== h));
  };

  const handleCsvUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const { handles, invalidRows } = parseHandlesFromCsvText(text);

      if (handles.length === 0) {
        toast({
          title: "No valid handles found",
          description: "Upload a CSV with a handle column or one handle per row.",
          variant: "destructive",
        });
        return;
      }

      let addedCount = 0;
      setPendingHandles((prev) => {
        const queued = new Set(prev);
        const next = [...prev];

        for (const csvHandle of handles) {
          if (existingSet.has(csvHandle) || queued.has(csvHandle)) {
            continue;
          }
          queued.add(csvHandle);
          next.push(csvHandle);
          addedCount += 1;
        }

        return next;
      });

      if (addedCount === 0) {
        toast({
          title: "No new handles added",
          description: "All CSV handles are already in this list or queued.",
        });
        return;
      }

      toast({
        title: "CSV imported",
        description:
          invalidRows > 0
            ? `Queued ${addedCount} handle${addedCount === 1 ? "" : "s"} (${invalidRows} invalid row${invalidRows === 1 ? "" : "s"} skipped).`
            : `Queued ${addedCount} handle${addedCount === 1 ? "" : "s"}.`,
      });
    } catch {
      toast({
        title: "Failed to read CSV",
        description: "Please try a valid CSV file.",
        variant: "destructive",
      });
    } finally {
      if (csvInputRef.current) {
        csvInputRef.current.value = "";
      }
    }
  };

  const nameChanged = listName.trim() && listName.trim() !== currentName;
  const hasPendingChanges = Boolean(nameChanged) || pendingHandles.length > 0;

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();

    if (!listName.trim()) {
      toast({ title: "Enter a list name", variant: "destructive" });
      return;
    }

    if (!hasPendingChanges) {
      onOpenChange(false);
      return;
    }

    const nextName = listName.trim();
    const handlesToAdd = pendingHandles.filter((h) => !existingSet.has(h));

    try {
      if (nextName !== currentName) {
        await editWatchlist({ short_id: shortId, watchlist_name: nextName });
      }

      if (handlesToAdd.length > 0) {
        await updateItems({
          short_id: shortId,
          items: handlesToAdd.map((h) => ({ author_handle: h })),
        });
      }

      const descriptionParts: string[] = [];
      if (nextName !== currentName) {
        descriptionParts.push(`Renamed to ${nextName}`);
      }
      if (handlesToAdd.length > 0) {
        descriptionParts.push(`Added ${handlesToAdd.length} account${handlesToAdd.length === 1 ? "" : "s"}`);
      }

      toast({
        title: "List updated",
        description: descriptionParts.join(". "),
      });
      onOpenChange(false);
      onSuccess?.();
    } catch (err) {
      toast({
        title: "Failed to update list",
        description: err instanceof Error ? err.message : "Please try again",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !isPending && onOpenChange(o)}>
      <DialogContent
        bgBlur
        className="w-[90vw] max-w-lg border-0 bg-tertiary-bg overflow-visible"
      >
        <DialogHeader>
          <DialogTitle className="text-primary-text">Edit list</DialogTitle>
          <DialogDescription className="text-tertiary-text">
            {enableAccountEditor
              ? "Update the list name and add more accounts."
              : "Change the name of this Common Followers list."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium text-primary-text block mb-1.5">
              List name
            </label>
            <input
              type="text"
              value={listName}
              onChange={(e) => setListName(e.target.value)}
              placeholder="e.g. Crypto Influencers"
              className="w-full px-3 py-2.5 bg-secondary-bg border border-subtle-border rounded-lg text-primary-text text-sm placeholder:text-tertiary-text focus:outline-none focus:ring-2 focus:ring-red"
              disabled={isPending}
            />
          </div>

          {enableAccountEditor && (
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label className="text-sm font-medium text-primary-text block">
                  Add accounts
                </label>
                <div className="flex items-center gap-2">
                  <input
                    ref={csvInputRef}
                    type="file"
                    accept=".csv,text/csv"
                    className="hidden"
                    onChange={handleCsvUpload}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => csvInputRef.current?.click()}
                    disabled={isPending}
                    className="h-7 px-2 text-xs"
                  >
                    Upload CSV
                  </Button>
                </div>
              </div>
              <p className="mb-2 text-xs text-tertiary-text">
                Use a handle column or put one @handle per line.
              </p>

              {existingDisplayHandles.length > 0 && (
                <div className="mb-2">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs text-tertiary-text">Current accounts</span>
                    <span className="text-xs text-tertiary-text">
                      {existingDisplayHandles.length}
                    </span>
                  </div>
                  <div className="max-h-20 overflow-y-auto rounded-lg border border-subtle-border bg-secondary-bg p-2">
                    <div className="flex flex-wrap gap-2">
                      {existingDisplayHandles.map((h) => (
                        <AccountHandlePill
                          key={`existing-${h}`}
                          handle={h}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {pendingHandles.length > 0 && (
                <div className="mb-2">
                  <div className="mb-1.5 text-xs text-tertiary-text">New accounts to add</div>
                  <div className="flex flex-wrap gap-2">
                    {pendingHandles.map((h) => (
                      <AccountHandlePill
                        key={h}
                        handle={h}
                        onRemove={removePendingHandle}
                      />
                    ))}
                  </div>
                </div>
              )}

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
                      const alreadyAdded = existingSet.has(clean) || pendingSet.has(clean);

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
          )}

          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isPending || !listName.trim() || !hasPendingChanges}
              className="flex-1"
            >
              {isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
