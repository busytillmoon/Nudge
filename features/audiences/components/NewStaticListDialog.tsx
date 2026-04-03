"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Search, X } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useCreateAudience } from "@/features/audiences/api";
import { parseHandlesFromCsvText } from "@/features/common-followers/handle-csv";
import { AccountHandlePill } from "@/features/common-followers/components/AccountHandlePill";
import { getDirectoryProfilesByHandles } from "@/features/directory/api";
import { useToast } from "@/hooks/use-toast";

interface SearchResult {
  author_id?: number;
  author_handle: string;
  name: string;
  followers_count: number;
  profile_image_url: string;
}

interface SelectedAccount {
  author_id?: number;
  author_handle: string;
}

interface NewStaticListDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (shortId?: string) => void;
}

const cleanHandle = (value: string) =>
  (value || "").trim().replace(/^@/, "").toLowerCase();

export function NewStaticListDialog({
  open,
  onOpenChange,
  onSuccess,
}: NewStaticListDialogProps) {
  const [listName, setListName] = useState("");
  const [handle, setHandle] = useState("");
  const [selectedAccounts, setSelectedAccounts] = useState<SelectedAccount[]>(
    []
  );
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchAbortRef = useRef<AbortController | null>(null);
  const submitAbortRef = useRef<AbortController | null>(null);

  const createAudience = useCreateAudience();
  const isPending = createAudience.isPending;
  const isBusy = isPending || isSubmitting;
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

  const cancelPendingSubmit = useCallback(() => {
    if (submitAbortRef.current) {
      submitAbortRef.current.abort();
      submitAbortRef.current = null;
    }
    setIsSubmitting(false);
  }, []);

  const resetState = useCallback(() => {
    cancelPendingSearch();
    cancelPendingSubmit();
    setListName("");
    setHandle("");
    setSelectedAccounts([]);
    setSearchResults([]);
    setShowResults(false);
    setSearchLoading(false);
    setIsSubmitting(false);
    setSubmitError(null);
    if (csvInputRef.current) {
      csvInputRef.current.value = "";
    }
  }, [cancelPendingSearch, cancelPendingSubmit]);

  useEffect(() => {
    if (!open) {
      resetState();
    }
  }, [open, resetState]);

  useEffect(() => {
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
  }, []);

  useEffect(() => {
    return () => {
      cancelPendingSearch();
      cancelPendingSubmit();
    };
  }, [cancelPendingSearch, cancelPendingSubmit]);

  const selectedSet = new Set(
    selectedAccounts.map((acc) => cleanHandle(acc.author_handle))
  );
  const hasDraftData =
    listName.trim().length > 0 ||
    handle.trim().length > 0 ||
    selectedAccounts.length > 0;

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
              author_id?: number;
              author_handle?: string;
              name?: string;
              followers_count?: number;
              profile_image_url?: string;
            }) => ({
              author_id: a.author_id,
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
      if (err instanceof Error && err.name === "AbortError") return;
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

  const addAccount = (account: SelectedAccount) => {
    const cleaned = cleanHandle(account.author_handle);
    if (!cleaned || selectedSet.has(cleaned)) return;
    setSelectedAccounts((prev) => [
      ...prev,
      { author_handle: cleaned, author_id: account.author_id },
    ]);
  };

  const handleResultClick = (result: SearchResult) => {
    addAccount({
      author_handle: result.author_handle,
      author_id: result.author_id,
    });
    setHandle("");
    setSearchResults([]);
    setShowResults(false);
    setSearchLoading(false);
  };

  const removeHandle = (h: string) => {
    const cleaned = cleanHandle(h);
    setSelectedAccounts((prev) =>
      prev.filter((acc) => cleanHandle(acc.author_handle) !== cleaned)
    );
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
      setSelectedAccounts((prev) => {
        const seen = new Set(prev.map((acc) => cleanHandle(acc.author_handle)));
        const next = [...prev];
        for (const csvHandle of handles) {
          const cleaned = cleanHandle(csvHandle);
          if (!cleaned || seen.has(cleaned)) continue;
          seen.add(cleaned);
          next.push({ author_handle: cleaned });
          addedCount += 1;
        }
        return next;
      });

      if (addedCount === 0) {
        toast({
          title: "No new handles added",
          description: "All CSV handles are already selected.",
        });
        return;
      }

      toast({
        title: "CSV imported",
        description:
          invalidRows > 0
            ? `Added ${addedCount} handle${
                addedCount === 1 ? "" : "s"
              } (${invalidRows} invalid row${
                invalidRows === 1 ? "" : "s"
              } skipped).`
            : `Added ${addedCount} handle${addedCount === 1 ? "" : "s"}.`,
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

  const resolveAuthorIds = async (
    signal?: AbortSignal
  ): Promise<SelectedAccount[] | null> => {
    const missing = selectedAccounts
      .filter((acc) => !acc.author_id || acc.author_id <= 0)
      .map((acc) => cleanHandle(acc.author_handle));

    if (missing.length === 0) {
      return selectedAccounts;
    }

    const response = await getDirectoryProfilesByHandles(missing, {
      signal,
      concurrency: 6,
    });
    const byHandle = new Map(
      (response.profiles || []).map((profile) => [
        cleanHandle(profile.author_handle),
        profile.author_id,
      ])
    );

    const resolved = selectedAccounts.map((acc) => {
      const cleaned = cleanHandle(acc.author_handle);
      if (acc.author_id && acc.author_id > 0) {
        return { ...acc, author_handle: cleaned };
      }
      const authorId = byHandle.get(cleaned);
      return authorId ? { author_handle: cleaned, author_id: authorId } : acc;
    });

    const unresolved = resolved.filter(
      (acc) => !acc.author_id || acc.author_id <= 0
    );
    if (unresolved.length > 0) {
      toast({
        title: "Some handles couldn't be resolved",
        description: `Remove ${unresolved.length} invalid handle${
          unresolved.length === 1 ? "" : "s"
        } and try again.`,
        variant: "destructive",
      });
      return null;
    }

    return resolved;
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!listName.trim()) {
      setSubmitError("Please enter a list name.");
      toast({ title: "Enter a list name", variant: "destructive" });
      return;
    }
    if (selectedAccounts.length === 0) {
      setSubmitError("Please add at least one account.");
      toast({ title: "Add at least one account", variant: "destructive" });
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    const controller = new AbortController();
    submitAbortRef.current = controller;
    try {
      const resolvedAccounts = await resolveAuthorIds(controller.signal);
      if (!resolvedAccounts) {
        setSubmitError("Some handles could not be resolved. Remove them and try again.");
        return;
      }

      submitAbortRef.current = null;
      const result = await createAudience.mutateAsync({
        audience_name: listName.trim(),
        type: "static",
        items: resolvedAccounts.map((account) => ({
          author_handle: cleanHandle(account.author_handle),
          author_id: account.author_id as number,
        })),
      });

      toast({
        title: "List created",
        description: `${listName} with ${resolvedAccounts.length} accounts`,
      });

      setIsSubmitting(false);
      onOpenChange(false);
      onSuccess?.(result.audience?.short_id);
      resetState();
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return;
      }
      const errorMessage =
        err instanceof Error ? err.message : "Please try again";
      setSubmitError(errorMessage);
      toast({
        title: "Failed to create list",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      if (submitAbortRef.current === controller) {
        submitAbortRef.current = null;
      }
      setIsSubmitting(false);
    }
  };

  const handleCloseRequest = () => {
    if (isSubmitting) {
      cancelPendingSubmit();
      toast({
        title: "Cancelled",
        description: "Stopped preparing this static list.",
      });
    }
    if (!isPending) {
      onOpenChange(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          handleCloseRequest();
          return;
        }
        onOpenChange(true);
      }}
    >
      <DialogContent
        bgBlur
        className="w-[92vw] max-w-4xl border-0 bg-tertiary-bg overflow-visible"
        onPointerDownOutside={(event) => {
          if (hasDraftData) event.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle className="text-primary-text">Create Static List</DialogTitle>
          <DialogDescription className="text-tertiary-text">
            Add accounts one by one or upload CSV to build a fixed list.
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
              placeholder="e.g. Outreach Prospects"
              className="w-full px-3 py-2.5 bg-secondary-bg border border-subtle-border rounded-lg text-primary-text text-sm placeholder:text-tertiary-text focus:outline-none focus:ring-2 focus:ring-red"
              disabled={isBusy}
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="text-sm font-medium text-primary-text block">
                Accounts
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
                  disabled={isBusy}
                  className="h-7 px-2 text-xs"
                >
                  Upload CSV
                </Button>
              </div>
            </div>
            <p className="mb-2 text-xs text-tertiary-text">
              Use a handle column or put one @handle per line.
            </p>

            {selectedAccounts.length > 0 && (
              <div className="mb-2 rounded-lg border border-subtle-border bg-secondary-bg/40 p-2">
                <div className="max-h-44 overflow-y-auto pr-1">
                  <div className="flex flex-wrap gap-2">
                    {selectedAccounts.map((acc) => (
                      <AccountHandlePill
                        key={cleanHandle(acc.author_handle)}
                        handle={cleanHandle(acc.author_handle)}
                        onRemove={removeHandle}
                      />
                    ))}
                  </div>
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
                  disabled={isBusy}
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
                  {searchResults.map((result) => {
                    const cleaned = cleanHandle(result.author_handle);
                    const alreadyAdded = selectedSet.has(cleaned);

                    return (
                      <button
                        key={result.author_handle}
                        type="button"
                        onClick={() => !alreadyAdded && handleResultClick(result)}
                        disabled={alreadyAdded}
                        className={`w-full px-3 py-2.5 flex items-center gap-3 transition-colors text-left ${
                          alreadyAdded
                            ? "opacity-50 cursor-not-allowed"
                            : "hover:bg-subtle-bg"
                        }`}
                      >
                        {result.profile_image_url ? (
                          <img
                            src={result.profile_image_url}
                            alt={result.name}
                            className="w-8 h-8 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-subtle-bg flex items-center justify-center text-tertiary-text text-xs">
                            {result.name?.charAt(0) || "?"}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium truncate">
                            {result.name}
                          </div>
                          <div className="text-xs text-tertiary-text">
                            @{cleaned} ·{" "}
                            {result.followers_count.toLocaleString()} followers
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

          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={handleCloseRequest}
              disabled={isPending}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isBusy || !listName.trim() || selectedAccounts.length === 0}
              className="flex-1"
            >
              {isBusy ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {isPending ? "Creating..." : "Preparing..."}
                </>
              ) : (
                "Create List"
              )}
            </Button>
          </div>
          {submitError && (
            <p className="text-xs text-red">{submitError}</p>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}
