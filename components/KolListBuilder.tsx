"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/hooks/use-toast";
import {
  Search,
  X,
  FileUp,
  UploadCloud,
  Globe,
  Users,
  Download,
  Bookmark,
  SlidersHorizontal,
  Loader2,
  Trash2,
} from "@/components/icons";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAudiencesList, getAudienceMembersLite } from "@/features/audiences/api";
import { getDirectoryProfilesByHandles } from "@/features/directory/api";
import type { AudienceSummary } from "@/features/audiences/types";

// List Types
interface PredefinedList {
  id: string;
  name: string;
  description: string;
  count: number;
  region: string;
  icon: React.ReactNode;
}

const PREDEFINED_LISTS: PredefinedList[] = [
  {
    id: "korean",
    name: "Top Korean KOLs",
    description: "Curated list of influential Korean creators and influencers",
    count: 50,
    region: "Korea",
    icon: <Globe className="w-4 h-4" />,
  },
];

/** Enrich KOLs with profile_image_url and name from directory API when missing */
async function enrichKolsWithProfiles<T extends { handle: string }>(
  kols: T[]
): Promise<(T & { profile_image_url?: string; name?: string })[]> {
  if (kols.length === 0) return [];
  const handles = kols.map((k) => k.handle.replace(/^@+/, "").trim()).filter(Boolean);
  if (handles.length === 0) return [...kols];
  try {
    const res = await getDirectoryProfilesByHandles(handles);
    const profileMap = new Map<string, { profile_image_url?: string; name?: string }>();
    for (const p of res.profiles ?? []) {
      const h = (p.author_handle ?? "").replace(/^@+/, "").trim().toLowerCase();
      if (h) {
        profileMap.set(h, {
          profile_image_url: p.profile_image_url ?? undefined,
          name: p.twitter_name ?? undefined,
        });
      }
    }
    return kols.map((k) => {
      const key = k.handle.replace(/^@+/, "").trim().toLowerCase();
      const extra = profileMap.get(key) ?? {};
      return { ...k, ...extra };
    });
  } catch {
    return [...kols];
  }
}

const deleteLater: string | string[] = [];

const COMING_SOON_LISTS: PredefinedList[] = [
  {
    id: "japanese",
    name: "Top Japanese KOLs",
    description:
      "Curated list of influential Japanese creators and influencers",
    count: 45,
    region: "Japan",
    icon: <Globe className="w-4 h-4" />,
  },
  {
    id: "chinese",
    name: "Top Chinese KOLs",
    description: "Curated list of influential Chinese creators and influencers",
    count: 60,
    region: "China",
    icon: <Globe className="w-4 h-4" />,
  },
];

// Custom hook for debounced search with throttle
function useDebouncedSearch<T>(
  searchFunction: (term: string) => Promise<T[]>,
  delay: number = 500,
  throttleDelay: number = 1000
) {
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<T[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastSearchTimeRef = useRef<number>(0);
  const isThrottledRef = useRef<boolean>(false);

  const debouncedSearch = useCallback(
    async (term: string) => {
      if (!term.trim() || term.trim().length < 3) {
        setSearchResults([]);
        return;
      }

      // Check throttle
      const now = Date.now();
      if (now - lastSearchTimeRef.current < throttleDelay) {
        isThrottledRef.current = true;
        return;
      }

      // Clear previous timeout
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      // Set new timeout for debouncing
      timeoutRef.current = setTimeout(async () => {
        if (isThrottledRef.current) {
          isThrottledRef.current = false;
          return;
        }

        setIsSearching(true);
        lastSearchTimeRef.current = Date.now();

        try {
          const results = await searchFunction(term);
          setSearchResults(results);
        } catch (error) {
          console.error("Search error:", error);
          setSearchResults([]);
        } finally {
          setIsSearching(false);
        }
      }, delay);
    },
    [searchFunction, delay, throttleDelay]
  );

  // Effect to trigger search when searchTerm changes
  useEffect(() => {
    if (searchTerm.trim().length >= 3) {
      debouncedSearch(searchTerm);
    }
  }, [searchTerm, debouncedSearch]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return {
    searchTerm,
    setSearchTerm,
    searchResults,
    setSearchResults,
    isSearching,
    debouncedSearch,
  };
}

const getHandle = (kol: unknown) => {
  if (!kol || typeof kol !== "object") {
    throw new Error(
      `invariant: expected kol must be an object, got ${typeof kol}`
    );
  }

  if (typeof kol === "string") {
    return kol;
  }

  if (!("handle" in kol) || typeof kol.handle !== "string") {
    throw new Error(
      `invariant: expected kol.handle as string, got ${typeof (kol as any)
        ?.handle}`
    );
  }

  return kol.handle;
};

interface KOL {
  author_handle: string;
  name: string;
  score: number;
  followers: number;
  smart_followers: number;
  avg_views: number;
  profile_image_url: string;
}

interface SelectedKOL {
  handle: string;
  amount: number;
  profile_image_url?: string;
  name?: string;
}

type EligibilityKOL =
  | string
  | {
    handle: string;
    profile_image_url?: string;
    name?: string;
  };

interface KolListBuilderProps {
  isUpdateAction?: boolean;
  hasCampaignStarted?: boolean;
  mode: "rewards" | "eligibility";
  existingList?: SelectedKOL[] | EligibilityKOL[];
  onApply: (kols: SelectedKOL[] | EligibilityKOL[]) => void;
  onClose: () => void;
}

export default function KolListBuilder({
  isUpdateAction,
  hasCampaignStarted,
  mode,
  existingList = [],
  onApply,
  onClose,
}: KolListBuilderProps) {
  const [view, setView] = useState<"search" | "predefined" | "your-lists" | "csv">("search");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedKols, setSelectedKols] = useState<SelectedKOL[] | any[]>(
    () => {
      // Initialize with existing list if provided
      if (mode === "rewards" && Array.isArray(existingList)) {
        return existingList as SelectedKOL[];
      } else if (mode === "eligibility" && Array.isArray(existingList)) {
        // Convert string array to object array for eligibility (backward compatible)
        return existingList.map((item: any) =>
          typeof item === "string"
            ? { handle: item, profile_image_url: undefined, name: undefined }
            : item
        );
      }
      return [];
    }
  );
  const [kolAmount, setKolAmount] = useState<{ [key: string]: number }>(() => {
    // Initialize amounts for rewards mode
    if (mode === "rewards" && Array.isArray(existingList)) {
      const amounts: { [key: string]: number } = {};
      (existingList as SelectedKOL[]).forEach((kol) => {
        amounts[kol.handle] = kol.amount;
      });
      return amounts;
    }
    return {};
  });

  // Bulk operations states
  const [selectedHandles, setSelectedHandles] = useState<Set<string>>(
    new Set()
  );
  const [bulkAmount, setBulkAmount] = useState<string>("");

  const isUpdateActionAndStarted = isUpdateAction && hasCampaignStarted;
  const hasRewarded = (handle: string) => deleteLater.includes(handle);

  // KOL search function
  const searchKols = useCallback(async (searchTerm: string): Promise<KOL[]> => {
    if (!searchTerm.trim() || searchTerm.trim().length < 3) {
      return [];
    }

    try {
      const response = await fetch(
        `/api/user/search-authors?search_term=${searchTerm}&category=KOL&limit=10&start=0`
      );
      const data = await response.json();

      if (data.result && data.result.length > 0) {
        const authors = data.result.map((author: any) => ({
          author_handle: author.author_handle,
          name: author.name,
          score: author.engagement_score || 0,
          followers: author.followers_count || 0,
          smart_followers: author.smart_followers_count || 0,
          avg_views: Math.round(
            author.crypto_tweets_views_all / (author.crypto_tweets_all || 1)
          ),
          profile_image_url: author.profile_image_url,
        }));
        return authors;
      } else {
        return [];
      }
    } catch (err) {
      console.error("Error searching KOLs:", err);
      return [];
    }
  }, []);

  // Use the custom debounced search hook
  const {
    searchTerm,
    setSearchTerm,
    searchResults,
    setSearchResults,
    isSearching,
    debouncedSearch,
  } = useDebouncedSearch(searchKols, 500, 1000);

  // Effect to clear results when search term is empty
  useEffect(() => {
    if (searchTerm.trim().length === 0) {
      setSearchResults([]);
    }
  }, [searchTerm, setSearchResults]);

  // Add KOL to selected list
  const addKolToList = (kol: KOL) => {
    const handle = kol.author_handle;

    let updatedList: SelectedKOL[] | string[];

    if (mode === "rewards") {
      const selectedKolsRewards = selectedKols as SelectedKOL[];
      if (!selectedKolsRewards.find((k) => k.handle === handle)) {
        const newKol: SelectedKOL = {
          handle,
          amount: 0, // Always start with 0 amount
          profile_image_url: kol.profile_image_url || undefined,
          name: kol.name || undefined,
        };
        updatedList = [...selectedKolsRewards, newKol];
        setSelectedKols(updatedList);
        setKolAmount({ ...kolAmount, [handle]: 0 }); // Set default amount to 0

        // Don't auto-apply - let user continue adding more KOLs
      }
    } else if (mode === "eligibility") {
      // For eligibility, store as objects with profile_image_url for display
      const selectedKolsEligibility = selectedKols as any[];
      if (
        !selectedKolsEligibility.find(
          (k) => (typeof k === "string" ? k : k.handle) === handle
        )
      ) {
        const newKol = {
          handle,
          profile_image_url: kol.profile_image_url || undefined,
          name: kol.name || undefined,
        };
        updatedList = [...selectedKolsEligibility, newKol];
        setSelectedKols(updatedList);

        // Don't auto-apply - let user continue adding more KOLs
      }
    }

    // Reset search after adding
    setSearchTerm("");
    setSearchResults([]);

    // Show success toast
    toast({
      title: "KOL Added",
      description: `@${handle} has been added to your list.`,
    });
  };

  // Remove KOL from selected list
  const removeKolFromList = (handle: string) => {
    let updatedList: SelectedKOL[] | any[];

    if (mode === "rewards") {
      const selectedKolsRewards = selectedKols as SelectedKOL[];
      updatedList = selectedKolsRewards.filter((k) => k.handle !== handle);
      setSelectedKols(updatedList);
      const newAmounts = { ...kolAmount };
      delete newAmounts[handle];
      setKolAmount(newAmounts);

      // Don't auto-apply - let user continue editing
    } else if (mode === "eligibility") {
      const selectedKolsEligibility = selectedKols as any[];
      updatedList = selectedKolsEligibility.filter((item) => {
        const itemHandle = typeof item === "string" ? item : item.handle;
        return itemHandle !== handle;
      });
      setSelectedKols(updatedList);

      // Don't auto-apply - let user continue editing
    }
  };

  // Update KOL amount
  const updateKolAmount = (handle: string, value: string) => {
    if (mode === "rewards") {
      // Allow empty string for better UX
      const amount = value === "" ? 0 : parseFloat(value) || 0;
      setKolAmount({ ...kolAmount, [handle]: amount });
      const selectedKolsRewards = selectedKols as SelectedKOL[];
      const updatedList = selectedKolsRewards.map((k) =>
        k.handle === handle ? { ...k, amount } : k
      );
      setSelectedKols(updatedList);

      // Don't auto-apply - let user continue editing amounts
    }
  };

  // Bulk operations
  const handleSelectAll = () => {
    const filteredKols = isUpdateActionAndStarted
      ? selectedKols.filter((kol) => !hasRewarded(getHandle(kol)))
      : selectedKols;

    if (
      selectedHandles.size === filteredKols.length &&
      filteredKols.length > 0
    ) {
      setSelectedHandles(new Set());
    } else {
      const allHandles = filteredKols.map((kol) => getHandle(kol));
      setSelectedHandles(new Set(allHandles));
    }
  };

  const handleToggleSelection = (handle: string) => {
    const newSelection = new Set(selectedHandles);
    if (newSelection.has(handle)) {
      newSelection.delete(handle);
    } else {
      newSelection.add(handle);
    }
    setSelectedHandles(newSelection);
  };

  const handleBulkDelete = () => {
    if (mode === "rewards") {
      const selectedKolsRewards = selectedKols as SelectedKOL[];
      const updatedList = selectedKolsRewards.filter(
        (k) => !selectedHandles.has(k.handle)
      );
      setSelectedKols(updatedList);
      setSelectedHandles(new Set());

      toast({
        title: "KOLs Removed",
        description: `Successfully removed ${selectedHandles.size} KOL(s)`,
      });
    } else if (mode === "eligibility") {
      const selectedKolsEligibility = selectedKols as any[];
      const updatedList = selectedKolsEligibility.filter((item) => {
        const itemHandle = typeof item === "string" ? item : item.handle;
        return !selectedHandles.has(itemHandle);
      });
      setSelectedKols(updatedList);
      setSelectedHandles(new Set());

      toast({
        title: "KOLs Removed",
        description: `Successfully removed ${selectedHandles.size} KOL(s)`,
      });
    }
  };

  const handleBulkUpdateAmount = () => {
    if (mode !== "rewards") return;

    const amount = parseFloat(bulkAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid amount greater than 0",
        variant: "destructive",
      });
      return;
    }

    const selectedKolsRewards = selectedKols as SelectedKOL[];
    const updatedList = selectedKolsRewards.map((k) => {
      if (selectedHandles.has(k.handle)) {
        return { ...k, amount };
      }
      return k;
    });

    // Update local amount state
    const newAmounts = { ...kolAmount };
    selectedHandles.forEach((handle) => {
      newAmounts[handle] = amount;
    });
    setKolAmount(newAmounts);

    setSelectedKols(updatedList);
    setBulkAmount("");

    toast({
      title: "Amounts Updated",
      description: `Successfully updated ${selectedHandles.size} KOL(s) to $${amount} each`,
    });
  };

  // Extract username from X/Twitter handle which may be:
  // - a plain handle: "Anu_patel84"
  // - with leading @: "@Anu_patel84"
  // - a full X/Twitter URL: "https://x.com/Anu_patel84" or "https://twitter.com/Anu_patel84"
  // Returns just the username (e.g. "Anu_patel84"), or empty string if nothing valid.
  const extractHandleFromInput = (raw: string): string => {
    let value = (raw || "").trim();
    if (!value) return "";

    // Strip leading @ if present
    value = value.replace(/^@+/, "");
    console.log("Value", value);
    // If it's a URL, extract the username from the path
    if (/^https?:\/\//i.test(value)) {
      try {
        const url = new URL(value);
        // Check if it's an x.com or twitter.com URL
        if (
          url.hostname === "x.com" ||
          url.hostname === "twitter.com" ||
          url.hostname === "www.x.com" ||
          url.hostname === "www.twitter.com"
        ) {
          // Path like "/Anu_patel84" → take first non-empty segment
          const segments = url.pathname.split("/").filter(Boolean);
          if (segments.length > 0) {
            value = segments[0];
          }
        }
      } catch {
        // If URL parsing fails, fall back to the original string
      }
    }

    return value;
  };

  // Process parsed KOLs and add to list
  const processAndAddKols = (
    kols: {
      handle: string;
      amount: number;
      profile_image_url?: string;
      name?: string;
    }[],
    sourceName: string
  ) => {
    if (mode === "rewards") {
      const currentList = selectedKols as SelectedKOL[];
      const existingHandles = new Set(currentList.map((k) => k.handle));

      const newKols = kols
        .filter((k) => !existingHandles.has(k.handle))
        .map((k) => ({
          handle: k.handle,
          amount: k.amount > 0 ? k.amount : 0,
          profile_image_url: k.profile_image_url ?? undefined,
          name: k.name ?? undefined,
        }));

      if (newKols.length === 0) {
        toast({
          title: "No New KOLs",
          description: "All KOLs in the list are already added.",
        });
        return;
      }

      const updatedList = [...currentList, ...newKols];

      // Update amount cache
      const newAmounts = { ...kolAmount };
      newKols.forEach((k) => {
        newAmounts[k.handle] = k.amount;
      });
      setKolAmount(newAmounts);

      setSelectedKols(updatedList);

      toast({
        title: "KOLs Added",
        description: `Added ${newKols.length} new KOLs from ${sourceName}`,
      });
    } else {
      // For eligibility mode, store as objects with profile_image_url
      const currentList = selectedKols as any[];
      const existingHandles = new Set(
        currentList.map((item) =>
          typeof item === "string" ? item : item.handle
        )
      );

      const newKols = kols
        .filter((k) => !existingHandles.has(k.handle))
        .map((k) => ({
          handle: k.handle,
          profile_image_url: k.profile_image_url || undefined,
          name: k.name || undefined,
        }));

      if (newKols.length === 0) {
        toast({
          title: "No New KOLs",
          description: "All KOLs in the list are already added.",
        });
        return;
      }

      const updatedList = [...currentList, ...newKols];
      setSelectedKols(updatedList);

      toast({
        title: "KOLs Added",
        description: `Added ${newKols.length} new KOLs from ${sourceName}`,
      });
    }
    // Switch back to search view after successful add
    setView("search");
  };

  const handleCsvFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target?.result as string;
      if (!text) return;

      const lines = text.split(/\r?\n/).filter((line) => line.trim() !== "");
      if (lines.length < 2) {
        toast({
          title: "Invalid CSV",
          description: "CSV must have a header and at least one data row.",
          variant: "destructive",
        });
        return;
      }

      const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
      const handleIndex = headers.indexOf("handle");
      const amountIndex = headers.indexOf("amount");

      if (handleIndex === -1) {
        toast({
          title: "Invalid CSV Format",
          description: 'CSV must include a "handle" column.',
          variant: "destructive",
        });
        return;
      }

      const rawKols = lines
        .slice(1)
        .map((line) => {
          const values = line.split(",");
          const raw = values[handleIndex]?.trim() || "";
          const handle = extractHandleFromInput(raw);

          let amount = 0;
          if (amountIndex !== -1) {
            const amountValue = values[amountIndex]?.trim();
            amount = parseFloat(amountValue) || 0;
          }
          return { handle, amount };
        })
        .filter((k) => k.handle && k.handle.length > 0);

      const kols = await enrichKolsWithProfiles(rawKols);
      processAndAddKols(kols, "CSV Upload");
    };
    reader.readAsText(file);

    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const { data: audiencesData, isLoading: audiencesLoading } = useAudiencesList({});
  const audiences = audiencesData?.audiences ?? [];
  const [loadingListId, setLoadingListId] = useState<string | null>(null);

  const handleYourListSelect = async (audience: AudienceSummary) => {
    setLoadingListId(audience.short_id);
    try {
      // Use members-lite to fetch the full resolved audience membership for campaign selection.
      // This works for both static and dynamic lists and avoids the rate-limited 30-item members API.
      const liteMembers = await getAudienceMembersLite({
        shortId: audience.short_id,
      });

      const kolList = liteMembers.flatMap((member) => {
        const normalizedHandle = (member?.handle || "")
          .replace(/^@+/, "")
          .trim();
        if (!normalizedHandle) return [];

        const profileImageUrl =
          typeof member?.profile_image_url === "string" &&
          member.profile_image_url.trim()
            ? member.profile_image_url.trim()
            : undefined;

        return [
          {
            handle: normalizedHandle,
            amount: 0,
            ...(profileImageUrl ? { profile_image_url: profileImageUrl } : {}),
          },
        ];
      });

      processAndAddKols(kolList, audience.audience_name);
    } catch (error) {
      console.error("Error loading list:", error);
      toast({
        title: "Error",
        description: "Failed to load the selected list.",
        variant: "destructive",
      });
    } finally {
      setLoadingListId(null);
    }
  };

  const handlePredefinedListSelect = async (
    listId: string,
    listName: string
  ) => {
    try {
      let csvFileName = "korean_kol_list.csv"; // Default
      if (listId === "korean") csvFileName = "korean_kol_list.csv";
      // Add others when available

      const response = await fetch(`/files/${csvFileName}`);
      const csvData = await response.text();

      const lines = csvData.split(/\r?\n/).filter((line) => line.trim() !== "");
      // Assume predefined lists follow standard format with handle column
      const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
      const handleIndex = headers.indexOf("handle");
      const amountIndex = headers.indexOf("amount");

      if (handleIndex === -1) throw new Error("Invalid list format");

      const rawKols = lines
        .slice(1)
        .map((line) => {
          const values = line.split(",");
          const raw = values[handleIndex]?.trim() || "";
          const handle = extractHandleFromInput(raw);
          let amount = 0;
          if (amountIndex !== -1) {
            amount = parseFloat(values[amountIndex]?.trim()) || 0;
          }
          return { handle, amount };
        })
        .filter((k) => k.handle);

      const kols = await enrichKolsWithProfiles(rawKols);
      processAndAddKols(kols, listName);
    } catch (error) {
      console.error(error);
      toast({
        title: "Error",
        description: "Failed to load the selected list.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-col lg:flex-row gap-4 flex-1 items-start overflow-hidden  pb-0">
        {/* Left Column: Add KOLs */}
        <div className="lg:w-1/2 space-y-4">
          {/* View Tabs */}
          <div className="flex items-center bg-secondary-bg rounded-lg border border-subtle-border">
            <button
              onClick={() => setView("search")}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-md transition-all ${view === "search"
                ? "bg-red text-inverse-text shadow-sm"
                : "text-tertiary-text hover:text-primary-text hover:bg-tertiary-bg"
                }`}
            >
              <Search className="w-4 h-4" />
              Search & Add
            </button>

            {!isUpdateAction || (isUpdateAction && !hasCampaignStarted) ? (
              <>
                <button
                  onClick={() => setView("predefined")}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-md transition-all ${view === "predefined"
                    ? "bg-red text-inverse-text shadow-sm"
                    : "text-tertiary-text hover:text-primary-text hover:bg-tertiary-bg"
                    }`}
                >
                  <Globe className="w-4 h-4" />
                  Predefined Lists
                </button>
                <button
                  onClick={() => setView("your-lists")}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-md transition-all ${view === "your-lists"
                    ? "bg-red text-inverse-text shadow-sm"
                    : "text-tertiary-text hover:text-primary-text hover:bg-tertiary-bg"
                    }`}
                >
                  <Bookmark className="w-4 h-4" />
                  Your Lists
                </button>
              </>
            ) : null}

            <button
              onClick={() => setView("csv")}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-md transition-all ${view === "csv"
                ? "bg-red text-inverse-text shadow-sm"
                : "text-tertiary-text hover:text-primary-text hover:bg-tertiary-bg"
                }`}
            >
              <UploadCloud className="w-4 h-4" />
              Upload CSV
            </button>
          </div>

          {/* View Content */}
          {view === "search" && (
            <div className="space-y-6 pt-2 min-h-[400px]">
              <div className="relative">
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search className="h-5 w-5 text-gray-400" />
                  </div>
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const sanitized = extractHandleFromInput(raw);
                      setSearchTerm(sanitized);
                    }}
                    placeholder="Search KOL by Twitter handle (letters, numbers, _ only, min. 3 characters)..."
                    className="block w-full pl-10 pr-10 py-2 bg-secondary-bg border border-subtle-border rounded-lg text-primary-text placeholder-tertiary-text focus:outline-none focus:ring-2 focus:ring-red focus:border-transparent"
                  />
                  {searchTerm && !isSearching && (
                    <button
                      onClick={() => {
                        setSearchTerm("");
                        setSearchResults([]);
                      }}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center hover:opacity-75 transition-opacity"
                    >
                      <X className="h-5 w-5 text-tertiary-text" />
                    </button>
                  )}
                  {isSearching && (
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-red"></div>
                    </div>
                  )}
                </div>
              </div>

              {/* Search Results */}
              {searchResults.length > 0 && (
                <div className="space-y-3 max-h-80 overflow-y-auto border border-subtle-border rounded-lg p-2">
                  <div className="text-sm text-tertiary-text px-2 py-1 border-b border-subtle-border">
                    {searchResults.length} KOL
                    {searchResults.length !== 1 ? "s" : ""} found
                  </div>
                  {searchResults.map((kol) => (
                    <div
                      key={kol.author_handle}
                      className="flex items-center justify-between p-4 bg-secondary-bg rounded-lg border border-subtle-border hover:border-neutral-border transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={kol.profile_image_url}
                          alt={kol.name}
                          className="w-10 h-10 rounded-full"
                          onError={(e) => {
                            e.currentTarget.src =
                              "/placeholder.svg?height=40&width=40";
                          }}
                        />
                        <div>
                          <div className="text-sm font-medium text-primary-text">
                            {kol.name}
                          </div>
                          <div className="text-xs text-tertiary-text">
                            @{kol.author_handle}
                          </div>
                          <div className="text-xs text-disabled-text">
                            {(kol.followers || 0).toLocaleString()} followers
                          </div>
                        </div>
                      </div>
                      <Button
                        
                        onClick={() => addKolToList(kol)}
                        disabled={false}
                        className="bg-red hover:bg-red/90 text-inverse-text font-medium px-4"
                      >
                        Add
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {view === "predefined" && (
            <div className="space-y-6 min-h-[400px]">
              <div className="grid gap-4">
                <h4 className="text-xs font-medium text-tertiary-text uppercase tracking-wider px-1">
                  Available Lists
                </h4>
                {PREDEFINED_LISTS.map((list) => (
                  <div
                    key={list.id}
                    className="p-4 rounded-lg cursor-pointer bg-secondary-bg hover:bg-tertiary-bg border border-subtle-border hover:border-red transition-all group"
                    onClick={() =>
                      handlePredefinedListSelect(list.id, list.name)
                    }
                  >
                    <div className="flex items-start gap-4">
                      <div className="p-3 rounded-lg bg-tertiary-bg text-primary-text group-hover:bg-red group-hover:text-inverse-text transition-colors">
                        {list.icon}
                      </div>
                      <div className="flex-1">
                        <h3 className="text-sm font-bold text-primary-text mb-1">
                          {list.name}
                        </h3>
                        <p className="text-xs text-secondary-text mb-2">
                          {list.description}
                        </p>
                        <div className="flex items-center gap-2 text-xs text-tertiary-text">
                          <span className="bg-tertiary-bg px-2 py-0.5 rounded">
                            {list.region}
                          </span>
                          <span>•</span>
                          <span>{list.count} KOLs</span>
                        </div>
                      </div>
                      <Button
                        
                        className="opacity-0 group-hover:opacity-100 transition-opacity bg-red text-inverse-text"
                      >
                        Import
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="grid gap-4">
                <h4 className="text-xs font-medium text-tertiary-text uppercase tracking-wider px-1">
                  Coming Soon
                </h4>
                {COMING_SOON_LISTS.map((list) => (
                  <div
                    key={list.id}
                    className="p-4 rounded-lg bg-tertiary-bg border border-subtle-border opacity-60 cursor-not-allowed"
                  >
                    <div className="flex items-start gap-4">
                      <div className="p-3 rounded-lg bg-tertiary-bg text-tertiary-text">
                        {list.icon}
                      </div>
                      <div className="flex-1">
                        <h3 className="text-sm font-bold text-tertiary-text mb-1">
                          {list.name}
                        </h3>
                        <p className="text-xs text-tertiary-text">
                          {list.description}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {view === "your-lists" && (
            <div className="space-y-6 min-h-[400px]">
              <div className="grid gap-4 h-[380px] overflow-y-auto">
                <h4 className="text-xs font-medium text-tertiary-text uppercase tracking-wider px-1">
                  Your Saved Lists
                </h4>
                {audiencesLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 animate-spin text-tertiary-text" />
                  </div>
                ) : audiences.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <Bookmark className="w-12 h-12 text-tertiary-text mb-3" />
                    <p className="text-sm text-secondary-text">
                      No lists yet. Create lists in Saved by You to use them here.
                    </p>
                  </div>
                ) : (
                  audiences.map((audience) => {
                    const isLoading = loadingListId === audience.short_id;
                    const Icon =
                      audience.type === "dynamic"
                        ? SlidersHorizontal
                        : Bookmark;
                    return (
                      <div
                        key={audience.short_id}
                        className="p-4 rounded-lg cursor-pointer bg-secondary-bg hover:bg-tertiary-bg border border-subtle-border hover:border-red transition-all group"
                        onClick={() =>
                          !isLoading && handleYourListSelect(audience)
                        }
                      >
                        <div className="flex items-start gap-4">
                          <div
                            className={`p-3 rounded-lg text-primary-text transition-colors ${audience.type === "dynamic"
                              ? "bg-blue-500/20 group-hover:bg-red group-hover:text-inverse-text"
                              : "bg-red/20 group-hover:bg-red group-hover:text-inverse-text"
                              }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="flex-1">
                            <h3 className="text-sm font-bold text-primary-text mb-1">
                              {audience.audience_name}
                            </h3>
                            <p className="text-xs text-secondary-text mb-2">
                              {audience.type === "dynamic"
                                ? "Dynamic list"
                                : "Custom list"}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-tertiary-text">
                              <span>
                                {audience.items_count.toLocaleString()} accounts
                              </span>
                            </div>
                          </div>
                          <Button
                            
                            disabled={isLoading}
                            className="opacity-0 group-hover:opacity-100 transition-opacity bg-red text-inverse-text"
                          >
                            {isLoading ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              "Import"
                            )}
                          </Button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {view === "csv" && (
            <div className="space-y-6 min-h-[400px] flex items-center justify-center">
              <div className="bg-secondary-card border border-subtle-border rounded-lg p-6 text-center w-full max-w-md">
                <div className="w-12 h-12 rounded-full bg-tertiary-bg flex items-center justify-center mx-auto mb-4">
                  <FileUp className="w-6 h-6 text-primary-text" />
                </div>
                <h3 className="text-lg font-medium text-primary-text mb-2">
                  Upload CSV File
                </h3>
                <p className="text-sm text-secondary-text mb-6 max-w-sm mx-auto">
                  Upload a CSV file with your KOL list.{" "}
                  {mode === "rewards"
                    ? "Includes handle and amount columns."
                    : "Includes only the handle column."}
                </p>

                <div className="flex flex-col gap-4 max-w-xs mx-auto">
                  <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    accept=".csv"
                    onChange={handleCsvFileChange}
                  />
                  <Button
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full bg-red hover:bg-red/90 text-inverse-text h-10"
                  >
                    <UploadCloud className="w-4 h-4 mr-2" />
                    Select CSV File
                  </Button>

                  <a
                    href={
                      mode === "rewards"
                        ? "/files/kol-template-custom-distribution.csv"
                        : "/files/kol-template-equal-distribution.csv"
                    }
                    download
                    className="flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-primary-text hover:underline"
                  >
                    <Download className="w-3 h-3" />
                    Download Template
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Arrow Indicator (Desktop only) */}
        <div className="hidden lg:flex items-center justify-center self-center">
          <div className="flex flex-col items-center gap-2 text-tertiary-text">
            <svg
              className="w-8 h-8"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 7l5 5m0 0l-5 5m5-5H6"
              />
            </svg>
            {/* <span className="text-xs font-medium">Add to list</span> */}
          </div>
        </div>

        {/* Right Column: Selected KOLs List (Always Visible) */}
        <div className="lg:w-1/2 flex flex-col">
          {selectedKols.length > 0 ? (
            <div
              className="flex flex-col bg-primary-bg rounded-lg border border-subtle-border overflow-hidden"
              style={{ maxHeight: "calc(100vh - 300px)" }}
            >
              <div className="flex items-center justify-between p-4 border-b border-subtle-border bg-secondary-card">
                <h3 className="text-sm md:text-lg font-semibold">
                  {mode === "rewards"
                    ? "Selected KOLs for Rewards"
                    : "Selected KOLs for Eligibility"}
                </h3>
                <span className="text-sm text-tertiary-text bg-tertiary-bg px-3 py-1 rounded-full">
                  {selectedKols.length} selected
                </span>
              </div>

              {/* Bulk Actions Bar - Always visible but disabled when nothing selected */}
              <div
                className={`p-2 border-b flex items-center gap-2 flex-wrap transition-all ${selectedHandles.size > 0
                  ? "bg-red/10 border-red/30"
                  : "bg-secondary-card border-subtle-border"
                  }`}
              >
                <span className="text-xs text-tertiary-text font-medium">
                  {selectedHandles.size > 0
                    ? `${selectedHandles.size} selected`
                    : "Select KOLs for bulk actions"}
                </span>
                {mode === "rewards" && (
                  <div className="flex items-center gap-2 flex-1">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={bulkAmount}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (value === "" || /^\.?\d*\.?\d*$/.test(value)) {
                          setBulkAmount(value);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleBulkUpdateAmount();
                        }
                      }}
                      placeholder="Amount"
                      disabled={selectedHandles.size === 0}
                      className="w-20 px-2 py-1 bg-tertiary-bg border border-subtle-border rounded text-center text-xs focus:border-red focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                    />
                    <Button
                      type="button"
                      
                      onClick={handleBulkUpdateAmount}
                      disabled={selectedHandles.size === 0}
                      className="bg-red hover:bg-red/90 text-inverse-text text-xs h-6 px-2"
                    >
                      Update
                    </Button>
                  </div>
                )}
                <Button
                  type="button"
                  
                  variant="destructive"
                  onClick={handleBulkDelete}
                  disabled={selectedHandles.size === 0}
                  className="text-xs h-6 px-2"
                >
                  Delete
                </Button>
                {selectedHandles.size > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedHandles(new Set())}
                    className="text-xs text-tertiary-text hover:text-primary-text"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Scrollable Table */}
              <div className="flex-1 overflow-y-auto">
                <Table>
                  <TableHeader className="sticky top-0 bg-tertiary-bg z-10">
                    <TableRow className="[&>th]:h-9 [&>th]:py-2 [&>th]:px-2.5 [&>th]:text-xs">
                      <TableHead className="w-10">
                        <input
                          type="checkbox"
                          checked={(() => {
                            const filteredKols = isUpdateActionAndStarted
                              ? selectedKols.filter(
                                (kol) => !hasRewarded(getHandle(kol))
                              )
                              : selectedKols;

                            return (
                              selectedHandles.size === filteredKols.length &&
                              selectedHandles.size > 0
                            );
                          })()}
                          onChange={handleSelectAll}
                          className="w-3.5 h-3.5 rounded border-subtle-border bg-tertiary-bg checked:bg-red focus:ring-red"
                        />
                      </TableHead>
                      <TableHead>Handle</TableHead>
                      {mode === "rewards" && (
                        <TableHead>Amount (USDC)</TableHead>
                      )}
                      <TableHead>Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedKols.map((kol) => {
                      // Handle both rewards mode (SelectedKOL) and eligibility mode (object with handle)
                      const handle =
                        mode === "rewards"
                          ? (kol as SelectedKOL).handle
                          : typeof kol === "string"
                            ? kol
                            : kol.handle;
                      const displayHandle = (handle || "")
                        .replace(/^@+/, "")
                        .trim();

                      // Get profile image URL for both modes
                      const profileImageUrl =
                        mode === "rewards"
                          ? (kol as SelectedKOL).profile_image_url
                          : typeof kol === "string"
                            ? null
                            : kol.profile_image_url;

                      const hasProfileImage =
                        profileImageUrl && profileImageUrl.trim() !== "";

                      return (
                        <TableRow
                          key={handle}
                          className={`[&>td]:py-2 [&>td]:px-2.5 [&>td]:align-middle ${
                            selectedHandles.has(handle) ? "bg-red-bg" : ""
                          }`}
                        >
                          <TableCell>
                            <input
                              type="checkbox"
                              disabled={hasRewarded(handle)}
                              checked={
                                isUpdateActionAndStarted && hasRewarded(handle)
                                  ? false
                                  : selectedHandles.has(handle)
                              }
                              onChange={() => handleToggleSelection(handle)}
                              className="w-3.5 h-3.5 rounded border-subtle-border bg-tertiary-bg checked:bg-red focus:ring-red"
                            />
                          </TableCell>

                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              {hasProfileImage ? (
                                <img
                                  src={profileImageUrl!}
                                  alt={displayHandle || handle}
                                  className="w-6 h-6 rounded-full object-cover shrink-0"
                                  onError={(e) => {
                                    e.currentTarget.src =
                                      "/placeholder.svg?height=24&width=24";
                                  }}
                                />
                              ) : (
                                <div className="w-6 h-6 rounded-full bg-tertiary-bg flex items-center justify-center text-2xs text-tertiary-text font-medium shrink-0">
                                  {displayHandle
                                    ? displayHandle.charAt(0).toUpperCase()
                                    : "@"}
                                </div>
                              )}
                              <span className="text-xs">
                                {displayHandle ? `@${displayHandle}` : handle || ""}
                              </span>
                            </div>
                          </TableCell>

                          {mode === "rewards" && (
                            <TableCell>
                              <div className="flex items-center gap-1.5">
                                <div className="relative">
                                  <Input
                                    type="text"
                                    inputMode="decimal"
                                    value={
                                      kolAmount[handle] === 0 ||
                                        kolAmount[handle] === undefined
                                        ? ""
                                        : String(kolAmount[handle])
                                    }
                                    onChange={(e) => {
                                      const value = e.target.value;
                                      // Allow empty string, numbers, decimal points, and leading decimal (e.g., ".5")
                                      if (
                                        value === "" ||
                                        /^\.?\d*\.?\d*$/.test(value)
                                      ) {
                                        updateKolAmount(handle, value);
                                      }
                                    }}
                                    onKeyDown={(e) => {
                                      // Prevent Enter from submitting the form
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        e.currentTarget.blur();
                                      }
                                    }}
                                    className={`w-24 h-6 text-xs text-center py-0 ${(kol as SelectedKOL).amount <= 0
                                      ? "border-red focus-error"
                                      : ""
                                      }`}
                                    placeholder="0.00"
                                    disabled={hasRewarded(handle)}
                                  />
                                  {(kol as SelectedKOL).amount <= 0 && (
                                    <div className="absolute -bottom-3 left-0 text-2xs text-red">
                                      Amount required
                                    </div>
                                  )}
                                </div>
                                <span className="text-2xs text-tertiary-text">
                                  USDC
                                </span>
                              </div>
                            </TableCell>
                          )}

                          <TableCell>
                            {hasRewarded(handle) ? (
                              <span className="text-2xs text-yellow-500">
                                ⚠️ Rewarded{" "}
                              </span>
                            ) : (
                              <div
                                className="text-red cursor-pointer"
                                onClick={() => removeKolFromList(handle)}
                              >
                                <Trash2 className="w-3 h-3" />
                              </div>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full min-h-[400px] bg-secondary-bg/30 rounded-lg border-2 border-dashed border-subtle-border p-8">
              <Users className="w-16 h-16 text-tertiary-text mb-4" />
              <h3 className="text-lg font-semibold text-primary-text mb-2">
                No KOLs Selected Yet
              </h3>
              <p className="text-sm text-tertiary-text text-center max-w-sm">
                {mode === "rewards"
                  ? "Search and add KOLs from the left to assign custom reward amounts."
                  : "Search and add KOLs from the left to create your eligibility list."}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Footer - Always visible at bottom of modal */}
      <div className="border-t border-subtle-border bg-secondary-card px-6 py-3">
        <div className="flex justify-between items-center gap-4">
          <div className="flex items-center gap-4">
            <div className="text-sm text-tertiary-text">
              <span className="font-medium text-primary-text">
                {selectedKols.length}
              </span>{" "}
              KOL{selectedKols.length !== 1 ? "s" : ""}
            </div>
            {mode === "rewards" && selectedKols.length > 0 && (
              <>
                <div className="h-4 w-px bg-subtle-border" />
                <div className="text-sm font-semibold text-red">
                  $
                  {(selectedKols as SelectedKOL[])
                    .reduce((sum, kol) => sum + kol.amount, 0)
                    .toFixed(2)}{" "}
                  USDC
                </div>
                {(selectedKols as SelectedKOL[]).some(
                  (kol) => kol.amount <= 0
                ) && (
                    <>
                      <div className="h-4 w-px bg-subtle-border" />
                      <div className="text-xs text-red bg-red-bg px-2 py-1 rounded border border-red">
                        ⚠️ Some KOLs have $0
                      </div>
                    </>
                  )}
              </>
            )}
          </div>
          <Button
            type="button"
            onClick={() => {
              // Apply changes before closing
              onApply(selectedKols);
              onClose();
            }}
            className="bg-red hover:bg-red/90 text-inverse-text font-medium px-4 h-8 text-sm"
          >
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}
