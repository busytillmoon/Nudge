"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { QuestTemplate } from "@/lib/questTemplates";
import { Search, X } from "@/components/icons";
import { useCallback, useEffect, useRef, useState } from "react";

// Add debounce function
function debounce<T extends (...args: any[]) => void>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

interface KOL {
  author_handle: string;
  name: string;
  score: number;
  followers: number;
  smart_followers: number;
  avg_views: number;
  profile_image_url: string;
}

interface TemplateEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  template: QuestTemplate;
  onApply: (editedData: {
    projectHandle: string;
    rewardPool: number;
    totalWinners: number;
    rewardSystem: "first_come" | "raffle";
  }) => void;
}

export const TemplateEditModal = ({
  isOpen,
  onClose,
  template,
  onApply,
}: TemplateEditModalProps) => {
  const [projectHandle, setProjectHandle] = useState("");
  const [rewardPool, setRewardPool] = useState(
    template.data.reward_pool || 100
  );
  const [totalWinners, setTotalWinners] = useState(
    template.data.total_users_to_reward || 500
  );
  const [rewardSystem, setRewardSystem] = useState<"first_come" | "raffle">(
    template.data.is_raffle ? "raffle" : "first_come"
  );

  // Search functionality state
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState<KOL[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [selectedResultIndex, setSelectedResultIndex] = useState<number>(-1);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setProjectHandle("");
      setRewardPool(template.data.reward_pool || 100);
      setTotalWinners(template.data.total_users_to_reward || 500);
      setRewardSystem(template.data.is_raffle ? "raffle" : "first_come");
      setSearchTerm("");
      setSearchResults([]);
      setShowResults(false);
      setSelectedResultIndex(-1);
    }
  }, [isOpen, template]);

  // Handle clicking outside search results
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setShowResults(false);
        setSelectedResultIndex(-1);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Reset selected index when results change
  useEffect(() => {
    setSelectedResultIndex(-1);
  }, [searchResults]);

  // Keyboard navigation for search results
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showResults || searchResults.length === 0) return;

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setSelectedResultIndex((prev) =>
          prev < searchResults.length - 1 ? prev + 1 : 0
        );
        break;
      case "ArrowUp":
        e.preventDefault();
        setSelectedResultIndex((prev) =>
          prev > 0 ? prev - 1 : searchResults.length - 1
        );
        break;
      case "Enter":
        e.preventDefault();
        if (
          selectedResultIndex >= 0 &&
          selectedResultIndex < searchResults.length
        ) {
          const selectedKol = searchResults[selectedResultIndex];
          handleResultClick(selectedKol.author_handle);
        }
        break;
      case "Escape":
        setShowResults(false);
        setSelectedResultIndex(-1);
        break;
    }
  };

  const searchAuthors = async (term: string) => {
    if (!term.trim() || term.trim().length < 4) {
      setSearchResults([]);
      setShowResults(false);
      return;
    }

    setSearchLoading(true);
    try {
      const response = await fetch(
        `/api/user/search-authors?search_term=${encodeURIComponent(
          term
        )}&category=KOL&limit=10&start=0`
      );

      if (!response.ok) {
        throw new Error(`Search failed: ${response.status}`);
      }

      const data = await response.json();

      if (data.result && data.result.length > 0) {
        const authors = data.result.map((author: any) => ({
          author_handle: author.author_handle || "",
          name: author.name || "",
          score: author.engagement_score || 0,
          followers: author.followers_count || 0,
          smart_followers: author.smart_followers_count || 0,
          avg_views: (() => {
            const views = Math.round(
              (author.crypto_tweets_views_all || 0) /
                Math.max(author.crypto_tweets_all || 1, 1)
            );
            return isNaN(views) || !isFinite(views) ? 0 : views;
          })(),
          profile_image_url: author.profile_image_url || "",
        }));
        setSearchResults(authors);
        setShowResults(true);
      } else {
        setSearchResults([]);
        setShowResults(false);
      }
    } catch (err) {
      console.error("Error searching authors:", err);
      setSearchResults([]);
      setShowResults(false);
    } finally {
      setSearchLoading(false);
    }
  };

  // Create debounced search function
  const debouncedSearch = useCallback(
    debounce((term: string) => searchAuthors(term), 300),
    []
  );

  // Unified input handler for search
  const handleSearchInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchTerm(value);
    setProjectHandle(value);

    // Clear results if input is too short
    if (!value.trim() || value.trim().length < 4) {
      setSearchResults([]);
      setShowResults(false);
      return;
    }

    // Trigger search
    debouncedSearch(value);
  };

  const handleResultClick = (handle: string) => {
    // Ensure handle starts with @
    const formattedHandle = handle.startsWith("@") ? handle : `@${handle}`;
    setProjectHandle(formattedHandle);
    setSearchTerm("");
    setShowResults(false);
    setSelectedResultIndex(-1);
  };

  const clearSearchField = () => {
    setProjectHandle("");
    setSearchResults([]);
    setShowResults(false);
    setSelectedResultIndex(-1);
    setSearchTerm("");
  };

  const handleSearchFocus = () => {
    // Show results if there's already a search term
    if (searchTerm && searchTerm.length >= 4 && searchResults.length > 0) {
      setShowResults(true);
    }
  };

  const handleSearchBlur = () => {
    // Delay hiding results to allow for clicks on suggestions
    setTimeout(() => {
      if (!searchContainerRef.current?.contains(document.activeElement)) {
        setShowResults(false);
        setSelectedResultIndex(-1);
      }
    }, 150);
  };

  const handleApply = () => {
    // Validate inputs
    if (!projectHandle || projectHandle.trim() === "") {
      return;
    }

    // Ensure handle starts with @
    const formattedHandle = projectHandle.startsWith("@")
      ? projectHandle
      : `@${projectHandle}`;

    if (rewardPool <= 0) {
      return;
    }

    if (totalWinners <= 0) {
      return;
    }

    onApply({
      projectHandle: formattedHandle,
      rewardPool,
      totalWinners,
      rewardSystem,
    });
  };

  const isValid = () => {
    return (
      projectHandle &&
      projectHandle.trim() !== "" &&
      rewardPool > 0 &&
      totalWinners > 0
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-[95vw] bg-primary-bg border border-border rounded-2xl shadow-2xl backdrop-blur-sm max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-primary-text">
            Configure {template.name}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Project Handle Search */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-secondary-text">
              Project Twitter Handle <span className="text-red">*</span>
            </Label>
            <div className="relative" ref={searchContainerRef}>
              <div className="relative">
                <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none z-10">
                  <Search className="h-4 w-4 text-tertiary-text" />
                </div>
                <Input
                  type="text"
                  autoComplete="off"
                  value={projectHandle}
                  onChange={handleSearchInput}
                  onKeyDown={handleSearchKeyDown}
                  onFocus={handleSearchFocus}
                  onBlur={handleSearchBlur}
                  placeholder="Search for a Twitter handle (e.g., @username)"
                  className="w-full pl-12 pr-10 py-2.5 bg-surface-secondary-bg border border-secondary-bg rounded-lg text-primary-text text-sm placeholder:text-tertiary-text focus:outline-none focus:ring-2 focus:ring-red focus:border-red transition-all"
                />
                {projectHandle && (
                  <button
                    onClick={clearSearchField}
                    className="absolute inset-y-0 right-3 flex items-center text-tertiary-text hover:text-primary-text transition-colors z-10"
                    type="button"
                    aria-label="Clear search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Search Results Dropdown */}
              {showResults && searchResults.length > 0 && (
                <div className="absolute z-50 w-full mt-2 bg-primary-card border border-subtle-border rounded-lg shadow-xl max-h-[320px] overflow-y-auto animate-in fade-in-0 slide-in-from-top-2 duration-200">
                  {searchResults.map((kol, index) => (
                    <button
                      key={kol.author_handle}
                      onClick={() => handleResultClick(kol.author_handle)}
                      className={`w-full px-3 py-2.5 flex items-center gap-3 transition-all duration-150 border-b border-subtle-border last:border-0 focus:outline-none ${
                        selectedResultIndex === index
                          ? "bg-red border-l-2 border-l-red"
                          : "hover:bg-secondary-bg"
                      }`}
                      type="button"
                    >
                      <img
                        src={kol.profile_image_url}
                        alt={kol.name}
                        className="w-9 h-9 rounded-full object-cover flex-shrink-0"
                        onError={(e) => {
                          e.currentTarget.src =
                            "/placeholder.svg?height=40&width=40";
                        }}
                      />
                      <div className="flex-1 text-left min-w-0">
                        <div className="text-sm font-medium text-primary-text truncate">
                          {kol.name}
                        </div>
                        <div className="text-xs text-tertiary-text truncate">
                          @{kol.author_handle}
                        </div>
                        <div className="text-xs text-tertiary-text mt-0.5">
                          {(kol.followers || 0).toLocaleString()} followers
                        </div>
                      </div>
                      {selectedResultIndex === index && (
                        <div className="w-2 h-2 rounded-full bg-red flex-shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              )}

              {/* Loading state */}
              {searchLoading && (
                <div className="absolute z-50 w-full mt-2 bg-primary-card border border-subtle-border rounded-lg shadow-xl p-3 animate-in fade-in-0 slide-in-from-top-2 duration-200">
                  <div className="flex items-center justify-center gap-2 text-tertiary-text">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red"></div>
                    <span className="text-sm">Searching...</span>
                  </div>
                </div>
              )}

              {/* No results message */}
              {!searchLoading &&
                searchTerm &&
                searchTerm.length >= 4 &&
                searchResults.length === 0 && (
                  <div className="absolute z-50 w-full mt-2 bg-primary-card border border-subtle-border rounded-lg shadow-xl p-3 animate-in fade-in-0 slide-in-from-top-2 duration-200">
                    <div className="text-center text-tertiary-text">
                      <p className="text-sm">No users found</p>
                      <p className="text-xs mt-1">
                        Try a different search term
                      </p>
                    </div>
                  </div>
                )}

              {searchTerm && searchTerm.length < 4 && (
                <div className="absolute left-0 right-0 mt-1">
                  <p className="text-xs text-red">
                    Please enter at least 4 characters to search
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Reward Pool */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-secondary-text">
              Reward Pool (USDC) <span className="text-red">*</span>
            </Label>
            <Input
              type="number"
              value={rewardPool === 0 ? "" : rewardPool}
              onChange={(e) => {
                const value = e.target.value;
                const numValue = value === "" ? 0 : parseFloat(value) || 0;
                setRewardPool(numValue);
              }}
              min={1}
              step={1}
              placeholder="e.g. 100"
              className="w-full px-3 py-2.5 bg-surface-secondary-bg border border-secondary-bg rounded-lg text-primary-text text-sm placeholder:text-tertiary-text focus:outline-none focus:ring-2 focus:ring-red focus:border-red transition-all"
            />
          </div>

          {/* Total Winners */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-secondary-text">
              Total Winners <span className="text-red">*</span>
            </Label>
            <Input
              type="number"
              value={totalWinners === 0 ? "" : totalWinners}
              onChange={(e) => {
                const value = e.target.value;
                const numValue = value === "" ? 0 : parseInt(value) || 0;
                setTotalWinners(numValue);
              }}
              min={1}
              step={1}
              placeholder="e.g. 500"
              className="w-full px-3 py-2.5 bg-surface-secondary-bg border border-secondary-bg rounded-lg text-primary-text text-sm placeholder:text-tertiary-text focus:outline-none focus:ring-2 focus:ring-red focus:border-red transition-all"
            />
            {rewardPool > 0 && totalWinners > 0 && (
              <p className="text-xs text-tertiary-text">
                ${(rewardPool / totalWinners).toFixed(2)} per winner
              </p>
            )}
          </div>

          {/* Reward System Selection */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-secondary-text">
              Distribution Method <span className="text-red">*</span>
            </Label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRewardSystem("first_come")}
                className={`p-4 rounded-xl border transition-all duration-200 ${
                  rewardSystem === "first_come"
                    ? "bg-red border-red shadow-[0_0_15px_rgba(255,128,128,0.15)]"
                    : "bg-secondary-bg border-secondary-bg hover:border-subtle-border hover:bg-secondary-bg"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-1 w-5 h-5 rounded-full border flex items-center justify-center flex-shrink-0 ${
                      rewardSystem === "first_come"
                        ? "border-inverse-text"
                        : "border-subtle-border"
                    }`}
                  >
                    {rewardSystem === "first_come" && (
                      <div className="w-2.5 h-2.5 rounded-full bg-inverse-text" />
                    )}
                  </div>
                  <div>
                    <h3
                      className={`font-medium text-left ${
                        rewardSystem === "first_come"
                          ? "text-inverse-text"
                          : "text-primary-text"
                      }`}
                    >
                      First Come First Serve
                    </h3>
                    <p
                      className={`text-xs mt-1 text-left ${
                        rewardSystem === "first_come"
                          ? "text-inverse-text"
                          : "text-tertiary-text"
                      }`}
                    >
                      Rewards go to first eligible participants
                    </p>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setRewardSystem("raffle")}
                className={`p-4 rounded-xl border transition-all duration-200 ${
                  rewardSystem === "raffle"
                    ? "bg-red border-red shadow-[0_0_15px_rgba(255,128,128,0.15)]"
                    : "bg-secondary-bg border-secondary-bg hover:border-subtle-border hover:bg-secondary-bg"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-1 w-5 h-5 rounded-full border flex items-center justify-center flex-shrink-0 ${
                      rewardSystem === "raffle"
                        ? "border-inverse-text"
                        : "border-subtle-border"
                    }`}
                  >
                    {rewardSystem === "raffle" && (
                      <div className="w-2.5 h-2.5 rounded-full bg-inverse-text" />
                    )}
                  </div>
                  <div>
                    <h3
                      className={`font-medium text-left ${
                        rewardSystem === "raffle"
                          ? "text-inverse-text"
                          : "text-primary-text"
                      }`}
                    >
                      Raffle
                    </h3>
                    <p
                      className={`text-xs mt-1 text-left ${
                        rewardSystem === "raffle"
                          ? "text-inverse-text"
                          : "text-tertiary-text"
                      }`}
                    >
                      Winners randomly selected after campaign ends
                    </p>
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1 border-secondary-bg text-secondary-text hover:bg-secondary-bg"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleApply}
              disabled={!isValid()}
              className="flex-1 bg-red hover:bg-red text-inverse-text font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Continue
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
