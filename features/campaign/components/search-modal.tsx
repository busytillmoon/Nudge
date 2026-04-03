"use client";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Quest } from "@/lib/types";
import { Search } from "@/components/icons";
import {
  Suspense,
  useCallback,
  useDeferredValue,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import { useIsMobile } from "@/hooks/use-mobile";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useSuspenseQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { useDebounceValue } from "@/hooks/use-debouce";
import { searchQuests } from "../api";
import { AppLoaderIcon } from "@/components/icons/app-loader-icon";

interface QuestSearchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectQuest?: (quest: Quest) => void;
}

export function SearchModal({
  open,
  onOpenChange,
  onSelectQuest,
}: QuestSearchModalProps) {
  const [searchText, setSearchTerm] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const isMobile = useIsMobile();
  const router = useRouter();

  const deferredSearchText = useDeferredValue(useDebounceValue(searchText));
  const isStale = deferredSearchText !== searchText;
  const hasSearched = !!searchText.trim().length;

  // Focus input when modal opens
  useEffect(() => {
    if (open && inputRef.current) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    }
  }, [open]);

  // Reset state when modal closes
  useEffect(() => {
    if (!open) {
      setSearchTerm("");
    }
  }, [open]);

  const handleClear = () => {
    setSearchTerm("");
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  const handleSelectQuest = useCallback(
    (quest: Quest) => {
      onSelectQuest?.(quest);
      onOpenChange(false);
      router.push(`/studio/campaigns/${quest.id}`);
    },
    [onSelectQuest, onOpenChange, router]
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`border-0 bg-secondary-bg backdrop-blur-sm p-0 [&>button]:hidden h-full ${
          isMobile
            ? "max-w-[95vw] max-h-[85vh] min-w-[95vw]"
            : "max-w-[600px] max-h-[80vh] min-w-[600px]"
        }`}
      >
        <DialogTitle className="sr-only">Search Campaigns</DialogTitle>
        <div className="relative w-full h-full bg-secondary-bg rounded-2xl border border-neutral-border shadow-2xl overflow-hidden">
          <div className="p-6">
            {/* Search Input */}
            <div className="relative">
              <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none z-10">
                <Search className="h-5 w-5 text-tertiary-text" />
              </div>
              <input
                ref={inputRef}
                type="text"
                value={searchText}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search any Campaign or Creator"
                className="w-full pl-12 pr-10 py-3 bg-secondary-bg border border-neutral-border rounded-lg text-primary-text text-sm placeholder:text-tertiary-text focus:outline-none transition-all"
              />
              {searchText && (
                <button
                  onClick={handleClear}
                  className="absolute inset-y-0 right-3 flex items-center gap-1 text-tertiary-text hover:text-primary-text transition-colors z-10 px-2 py-1 rounded"
                  type="button"
                  aria-label="Clear search"
                >
                  <span className="text-sm font-medium">Clear</span>
                </button>
              )}
            </div>

            {/* Search Results */}
            <div className="mt-4 max-h-[60vh] overflow-y-auto custom-scrollbar">
              {hasSearched && searchText.trim() ? (
                <Suspense
                  fallback={
                    <div className="flex items-center justify-center py-8">
                      <AppLoaderIcon className="size-6 text-tertiary-text" />
                    </div>
                  }
                >
                  <SearchResult
                    isStale={isStale}
                    searchText={deferredSearchText}
                    onQuestSelect={(quest) => handleSelectQuest(quest)}
                  />
                </Suspense>
              ) : (
                <div className="text-center py-8">
                  <p className="text-tertiary-text">
                    Start typing to search campaigns
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SearchResult({
  className,
  isStale = false,
  onQuestSelect,
  searchText,
}: {
  className?: string;
  isStale?: boolean;
  searchText: string;
  onQuestSelect: (quest: Quest) => void;
}) {
  const [isPending, startTransition] = useTransition();
  const { data: searchResults, isFetching } = useSuspenseQuery<Quest[]>({
    queryKey: ["campaign", "list", searchText.trim()],
    queryFn: async () => {
      if (searchText.trim() === "") {
        return [];
      }

      const result = await searchQuests(searchText.trim(), 0, 10);
      return result.quests;
    },
  });

  if (searchResults.length === 0) {
    return (
      <div className="flex flex-col items-center gap-1 py-8 h-full">
        <p className="text-secondary-text">No campaigns found</p>
        <p className="text-tertiary-text text-sm">
          {isStale ? (
            <AppLoaderIcon className="size-6" />
          ) : (
            "Try a different search term"
          )}
        </p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "space-y-0 divide-y divide-neutral-border",
        isStale && "animate-pulse",
        className
      )}
    >
      {searchResults.map((quest) => {
        const firstTask = quest.tasks?.at(0);
        const profileImageUrl = firstTask?.profile_image_url;
        const handle =
          firstTask?.task_follow_handle ||
          firstTask?.target_author_handle ||
          quest.creator_x_handle;

        const displayName = quest.title || handle || "Untitled Quest";

        return (
          <div
            key={quest.id}
            onClick={() => onQuestSelect(quest)}
            className="flex items-center gap-3 p-3  border-b border-neutral-border  bg-secondary-bg hover:bg-secondary-bg cursor-pointer transition-all"
          >
            <Avatar className="w-10 h-10 ounded-full">
              <AvatarImage src={profileImageUrl} alt={handle || "Creator"} />
              <AvatarFallback>
                {handle.at(0)?.toUpperCase() ?? "?"}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 min-w-0">
              <div className="text-primary-text font-medium truncate">
                {displayName}
              </div>
              {handle && (
                <div className="text-tertiary-text text-sm truncate">
                  {handle}
                </div>
              )}
            </div>
            {quest.total_claimed != null &&
              quest.total_users_to_reward != null && (
                <div className="text-tertiary-text text-xs whitespace-nowrap">
                  {quest.total_claimed.toLocaleString()} /{" "}
                  {quest.total_users_to_reward.toLocaleString()}
                </div>
              )}
          </div>
        );
      })}
    </div>
  );
}
