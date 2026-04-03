"use client";

import { FollowerAnalyticsCard } from "@/components/FollowersAnalyticsCard";
import { getClerkToken } from "@/lib/auth/clerk-token";
import { useUser } from "@/lib/auth/context/user-context";
import { FollowerProfiles } from "@/features/followers-analytics/components/profiles-tab";
import { FollowersCampaigns } from "@/features/followers-analytics/components/campaigns-tab";
import { ProfileReport } from "@/features/followers-analytics/components/profile-report";
import { ProfileAnalyticsTab } from "@/features/followers-analytics/components/profile-analytics-tab";
import { useDominantColor } from "@/hooks/useDominantColor";
import { cn } from "@/lib/utils";
import { getBestProfileImageUrl } from "@/lib/profile-image";
import {
  ArrowUpRight,
  CheckCircle2,
  Eye,
  Globe,
  Loader2,
  RadioTower,
  Rocket,
  Search,
  TrendingUp,
  User,
  UsersRound,
  X,
} from "@/components/icons";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

// Debounce function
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

interface SearchUser {
  author_handle: string;
  name: string;
  followers: number;
  profile_image_url: string;
}

export function FollowersAnalyticsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useUser();
  console.log("User:", user);
  const [BoostFollowersData, setBoostFollowersData] = useState<any>(null);
  const [jobStatus, setJobStatus] = useState<{
    jobId: number | null;
    status: string;
    message: string;
    lastUpdatedAt: string | null;
  } | null>(null);
  const [isSubmittingJob, setIsSubmittingJob] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [searchedHandle, setSearchedHandle] = useState<string>("");
  const [isSearching, setIsSearching] = useState(false);
  const [viewingUser, setViewingUser] = useState<any>(null); // Profile of the user being viewed (for admin)

  // Search functionality state (similar to AddTaskModal)
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchUser[]>([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [selectedResultIndex, setSelectedResultIndex] = useState<number>(-1);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Segmentation filter state
  const [selectedSegment, setSelectedSegment] = useState<string>("geography");

  // Potential Users filter state - multi-select
  const [selectedPotentialFilters, setSelectedPotentialFilters] = useState<
    string[]
  >(["all_traders"]);
  const [potentialUsersData, setPotentialUsersData] = useState<{
    all_traders?: {
      count: number;
      percentage: number;
      status: "healthy" | "poor" | "needs_attention";
    };
    yappers?: {
      count: number;
      percentage: number;
      status: "healthy" | "poor" | "needs_attention";
    };
    perps?: {
      count: number;
      percentage: number;
      status: "healthy" | "poor" | "needs_attention";
    };
    degens?: {
      count: number;
      percentage: number;
      status: "healthy" | "poor" | "needs_attention";
    };
  } | null>(null);

  // Toggle potential filter selection
  const togglePotentialFilter = (filterId: string) => {
    setSelectedPotentialFilters((prev) => {
      if (prev.includes(filterId)) {
        // Don't allow deselecting if it's the only one selected
        if (prev.length === 1) return prev;
        return prev.filter((id) => id !== filterId);
      } else {
        return [...prev, filterId];
      }
    });
  };

  // Calculate combined percentage for selected filters
  const getCombinedPotentialPercentage = (totalCount: number): number => {
    if (!potentialUsersData || totalCount === 0) return 0;

    let combinedCount = 0;
    selectedPotentialFilters.forEach((filterId) => {
      const data =
        potentialUsersData[filterId as keyof typeof potentialUsersData];
      if (data) {
        combinedCount += data.count || 0;
      }
    });

    return totalCount > 0 ? (combinedCount / totalCount) * 100 : 0;
  };

  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const hasInitializedRef = useRef<string | false>(false);
  const currentSearchTermRef = useRef<string>(""); // Track current search term to prevent duplicates
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastUrlHandleRef = useRef<string | null>(null); // Track last handle processed from URL

  // Check if user is admin (using same pattern as QuestTabsContainer)
  // Handle different possible formats: boolean true, string "true", number 1
  const adminValue = user?.is_admin as any; // Backend might return different types
  const isAdmin = Boolean(
    adminValue === true ||
    adminValue === "true" ||
    adminValue === 1 ||
    adminValue === "1"
  );

  // Determine which user's profile to show (viewing user for admin, logged-in user otherwise)
  const displayUser =
    isAdmin && searchedHandle && viewingUser ? viewingUser : user;

  const { dominantColor } = useDominantColor(
    displayUser?.profile_image_url,
    !!displayUser?.profile_image_url
  );

  // Debug logging (remove in production)
  useEffect(() => {
    if (user) {
      console.log("User admin check:", {
        is_admin: user.is_admin,
        type: typeof user.is_admin,
        isAdmin: isAdmin,
        x_handle: user.x_handle,
      });
    }
  }, [user, isAdmin]);

  // Get the handle to use for API calls (searched handle for admins, user's handle otherwise)
  const getActiveHandle = (overrideHandle?: string): string | undefined => {
    // If override handle is provided, use it (for immediate updates)
    if (overrideHandle) {
      return overrideHandle.trim();
    }
    // Otherwise use searched handle for admins, or user's handle
    if (isAdmin && searchedHandle.trim()) {
      return searchedHandle.trim();
    }
    return user?.x_handle;
  };

  // Check if job is older than 7 days (based on created_at)
  const isJobOlderThan7Days = (createdAt: string | null): boolean => {
    if (!createdAt) return false;
    const jobDate = new Date(createdAt);
    const now = new Date();
    const daysDiff =
      (now.getTime() - jobDate.getTime()) / (1000 * 60 * 60 * 24);
    return daysDiff > 7;
  };

  const submitAnalysisJob = async (
    overrideHandle?: string
  ): Promise<boolean> => {
    try {
      const token = await getClerkToken();
      const user_handle = getActiveHandle(overrideHandle);
      if (!token || !user_handle) return false;

      setIsSubmittingJob(true);
      const response = await fetch(
        `/api/user/analytics/followers/${user_handle}/analyze`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json().catch(() => null);

      if (data?.result?.job_id) {
        setJobStatus({
          jobId: data.result.job_id,
          status: data.result.status || "pending",
          message: data.result.message || "Analysis job created",
          lastUpdatedAt:
            data.result.completed_at || data.result.created_at || null,
        });

        // Start polling if job is pending or processing
        if (
          data.result.status === "pending" ||
          data.result.status === "processing"
        ) {
          startJobPolling(data.result.job_id);
        }
        return true;
      } else {
        console.error("Error submitting job:", data);
        return false;
      }
    } catch (error) {
      console.error("Error submitting analysis job:", error);
      return false;
    } finally {
      setIsSubmittingJob(false);
    }
  };

  const checkJobStatus = async (jobId: number) => {
    try {
      const token = await getClerkToken();
      const user_handle = getActiveHandle();
      if (!token || !user_handle) return;

      const response = await fetch(
        `/api/user/analytics/followers/${user_handle}/job/${jobId}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        if (data?.result) {
          const status = data.result.status;
          setJobStatus({
            jobId,
            status,
            message: data.result.message || `Job status: ${status}`,
            lastUpdatedAt:
              data.result.completed_at || data.result.created_at || null,
          });

          // If job is completed, refresh the data and stop polling
          if (status === "completed") {
            stopJobPolling();
            // Wait a bit for backend to update, then refresh summary once
            // Use the current searched handle to ensure we fetch the right data
            const currentHandle = getActiveHandle();
            setTimeout(() => {
              fetchFollowersSummary(false, currentHandle);
            }, 2000);
          } else if (status === "failed") {
            stopJobPolling();
          }
          // Continue polling if pending or processing
        }
      }
    } catch (error) {
      console.error("Error checking job status:", error);
    }
  };

  const startJobPolling = (jobId: number) => {
    // Clear any existing polling
    stopJobPolling();

    // Poll every 20 seconds as per requirements
    pollingIntervalRef.current = setInterval(() => {
      checkJobStatus(jobId);
    }, 20000);

    // Also check immediately
    checkJobStatus(jobId);
  };

  const stopJobPolling = () => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
  };

  // Calculate potential users data and status
  const calculatePotentialUsersData = useCallback((followersData: any) => {
    if (!followersData) return null;

    const totalFollowers = followersData.followers?.total || 0;
    const tradersCount = followersData.traders?.total || 0;

    // Calculate percentages (mock calculations - replace with actual API data when available)
    const allTradersPercentage =
      totalFollowers > 0 ? (tradersCount / totalFollowers) * 100 : 0;

    // Mock data for other categories (replace with actual API data)
    const yappersCount = Math.floor(tradersCount * 0.3); // 30% of traders
    const perpsCount = Math.floor(tradersCount * 0.15); // 15% of traders
    const degensCount = Math.floor(tradersCount * 0.25); // 25% of traders

    // Determine status based on percentage thresholds
    const getStatus = (
      percentage: number
    ): "healthy" | "poor" | "needs_attention" => {
      if (percentage >= 20) return "healthy";
      if (percentage >= 10) return "needs_attention";
      return "poor";
    };

    return {
      all_traders: {
        count: tradersCount,
        percentage: allTradersPercentage,
        status: getStatus(allTradersPercentage),
      },
      yappers: {
        count: yappersCount,
        percentage:
          totalFollowers > 0 ? (yappersCount / totalFollowers) * 100 : 0,
        status: getStatus(
          totalFollowers > 0 ? (yappersCount / totalFollowers) * 100 : 0
        ),
      },
      perps: {
        count: perpsCount,
        percentage:
          totalFollowers > 0 ? (perpsCount / totalFollowers) * 100 : 0,
        status: getStatus(
          totalFollowers > 0 ? (perpsCount / totalFollowers) * 100 : 0
        ),
      },
      degens: {
        count: degensCount,
        percentage:
          totalFollowers > 0 ? (degensCount / totalFollowers) * 100 : 0,
        status: getStatus(
          totalFollowers > 0 ? (degensCount / totalFollowers) * 100 : 0
        ),
      },
    };
  }, []);

  // Transform the new API response to match the expected format
  const transformApiResponse = (apiData: any) => {
    console.log("transformApiResponse input:", apiData);

    // Handle both old format (apiData.result) and new format (apiData.data)
    const data = apiData?.data || apiData?.result;

    if (!data) {
      console.log("No data found in API response");
      return null;
    }

    // Extract top countries from regional_distribution
    // categoryType: 'total', 'smart', 'kol', 'verified', 'trader'
    const extractTopCountries = (category: any, categoryType: string) => {
      if (!category?.regional_distribution) return null;

      const countryTotals: Record<string, number> = {};

      // Iterate through all regions
      Object.values(category.regional_distribution).forEach((region: any) => {
        if (region?.countries) {
          // Add each country's count for this specific category
          Object.entries(region.countries).forEach(
            ([countryName, countryData]: [string, any]) => {
              const value = countryData?.[categoryType];
              if (value && value > 0) {
                countryTotals[countryName] = value;
              }
            }
          );
        }
      });

      // Return null if no countries found
      if (Object.keys(countryTotals).length === 0) return null;

      return countryTotals;
    };

    const transformCategory = (category: any, categoryType: string) => {
      if (!category) return null;

      // Extract actual country data from regional_distribution for this specific category
      const countryData = extractTopCountries(category, categoryType);

      // Calculate the actual total from country data if available
      let actualTotal = category.total || 0;
      if (countryData && Object.keys(countryData).length > 0) {
        const calculatedTotal = Object.values(countryData).reduce(
          (sum: number, count: any) => sum + count,
          0
        );
        // Use calculated total if it's greater than the API's total (API bug workaround)
        if (calculatedTotal > actualTotal) {
          console.log(
            `${categoryType}: API total (${actualTotal}) < calculated total (${calculatedTotal}). Using calculated.`
          );
          actualTotal = calculatedTotal;
        }
      }

      // Use top_countries from API response if available (these are the top regions)
      // Format: { "Europe": 765, "East Asia & Pacific": 692, "North America": 438 }
      const topRegions = category.top_countries || null;

      return {
        total: actualTotal,
        // category_ranking: category.category_ranking || "N/A",
        category_ranking: "N/A",
        geographical_breakdown: countryData,
        top_regions: topRegions, // Add top regions from API
      };
    };

    const transformed = {
      followers: transformCategory(data.followers, "total"),
      smarts: transformCategory(data.smarts, "smart"),
      verified: transformCategory(data.verified, "verified"),
      kols: transformCategory(data.kols, "kol"),
      traders: transformCategory(data.traders, "trader"),
    };

    console.log("transformApiResponse output:", transformed);
    return transformed;
  };

  const fetchFollowersSummary = async (
    shouldCheckJob: boolean = true,
    overrideHandle?: string
  ) => {
    try {
      const token = await getClerkToken();
      const user_handle = getActiveHandle(overrideHandle);
      if (!token) {
        throw new Error("No authentication token found");
      }
      if (!user_handle) return;

      console.log("Fetching summary for handle:", user_handle);

      const response = await fetch(
        `/api/user/analytics/followers/${user_handle}/summary`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        console.log("Followers Summary Data (raw):", data);

        // Transform the new API response format
        const transformedData = transformApiResponse(data);
        console.log("Followers Summary Data (transformed):", transformedData);

        if (transformedData) {
          setBoostFollowersData(transformedData);
          setApiError(null); // Clear any previous errors
          // Calculate potential users data
          const potentialData = calculatePotentialUsersData(transformedData);
          setPotentialUsersData(potentialData);
        } else {
          setApiError("Failed to parse API response. Please try again.");
        }
      } else {
        const errorData = await response.json().catch(() => ({}));
        const errorMessage =
          errorData.error || `API returned status ${response.status}`;
        setApiError(errorMessage);
        console.error("API error:", errorMessage);
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error occurred";
      setApiError(errorMessage);
      console.error("Error fetching followers summary:", error);
    }
  };

  // Check for existing job and determine if we need to create a new one
  const checkAndHandleJob = async (overrideHandle?: string) => {
    try {
      const token = await getClerkToken();
      const user_handle = getActiveHandle(overrideHandle);
      if (!token || !user_handle) return;

      console.log("Checking job for handle:", user_handle);

      // First, try to submit a job - the backend will return existing job if one exists
      const response = await fetch(
        `/api/user/analytics/followers/${user_handle}/analyze`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json().catch(() => null);

      if (data?.result?.job_id) {
        const jobStatusValue = data.result.status;
        const createdAt = data.result.created_at;
        const completedAt = data.result.completed_at;

        // Backend handles 7-day check, but if it returns a completed job older than 7 days,
        // we should create a new one. However, backend should prevent this, so we trust its response.
        // If backend returns a job, use it (backend already checked if it's valid)
        setJobStatus({
          jobId: data.result.job_id,
          status: jobStatusValue || "pending",
          message: data.result.message || "Job exists",
          lastUpdatedAt: completedAt || createdAt || null,
        });

        // Start polling if job is pending or processing
        if (jobStatusValue === "pending" || jobStatusValue === "processing") {
          startJobPolling(data.result.job_id);
        }
      } else {
        // No job exists or backend didn't return one, create a new one
        await submitAnalysisJob(overrideHandle);
      }
    } catch (error) {
      console.error("Error checking job:", error);
    }
  };

  // Initialize: Fetch summary and check job status
  const initializePage = async (overrideHandle?: string) => {
    // Use a key based on the handle to prevent duplicate calls for the same handle
    const currentHandle = getActiveHandle(overrideHandle);
    const initKey = `${currentHandle || "default"}`;

    // Check if we're already initializing for this handle
    if (hasInitializedRef.current === initKey) return;
    hasInitializedRef.current = initKey;

    setIsInitialLoad(true);

    // Fetch summary and check job in parallel with the correct handle
    await Promise.all([
      fetchFollowersSummary(false, overrideHandle),
      checkAndHandleJob(overrideHandle),
    ]);

    setIsInitialLoad(false);
  };

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      stopJobPolling();
    };
  }, []);

  const fetchFollowersCompetitor = async () => {
    try {
      const token = await getClerkToken();
      const user_handle = getActiveHandle();
      if (!token) {
        throw new Error("No authentication token found");
      }
      if (!user_handle) return;

      const response = await fetch(
        `/api/user/analytics/followers/${user_handle}/competitor`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        console.log("Followers Summary Data:", data.result);
        if (data?.result) {
          setBoostFollowersData(data.result);
        }
      }
    } catch (error) {
      console.error("Error fetching user rank:", error);
    }
  };

  const fetchFollowersCampaigns = async () => {
    try {
      const token = await getClerkToken();
      const user_handle = getActiveHandle();
      if (!token) {
        throw new Error("No authentication token found");
      }
      if (!user_handle) return;

      const response = await fetch(
        `/api/user/analytics/followers/${user_handle}/campaigns`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        console.log("Followers Summary Data:", data);
        if (data?.result?.data) {
          setBoostFollowersData(data.result.data);
        }
      }
    } catch (error) {
      console.error("Error fetching user rank:", error);
    }
  };

  const fetchFollowersList = async () => {
    try {
      const token = await getClerkToken();
      const user_handle = getActiveHandle();
      if (!token) {
        throw new Error("No authentication token found");
      }
      if (!user_handle) return;

      const response = await fetch(
        `/api/user/analytics/followers/${user_handle}/list`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        console.log("Followers Summary Data:", data);
        if (data?.result?.data) {
          setBoostFollowersData(data.result.data);
        }
      }
    } catch (error) {
      console.error("Error fetching user rank:", error);
    }
  };

  const [currentSection, setCurrentSection] = useState("profile-score");

  const handleTabClick = (section: string) => {
    setCurrentSection(section);
    if (section === "profile-score") {
      // DopeScoreTab fetches its own data
    } else if (section === "followers-profile") {
      console.log("Follower's profile tab clicked");
      fetchFollowersList();
    } else if (section === "followers-campaigns") {
      console.log("Followers campaigns tab clicked");
      fetchFollowersCampaigns();
    } else if (section === "timeline") {
      console.log("Timeline tab clicked");
    } else if (section === "ai-strategies") {
      console.log("AI strategies tab clicked");
    }
  };

  // Search authors function (similar to AddTaskModal)
  const searchAuthors = async (term: string) => {
    const trimmedTerm = term.trim();
    if (!trimmedTerm) {
      setSearchResults([]);
      setShowSearchResults(false);
      currentSearchTermRef.current = "";
      return;
    }

    // Prevent duplicate searches for the same term
    if (currentSearchTermRef.current === trimmedTerm) {
      return;
    }

    currentSearchTermRef.current = trimmedTerm;
    setSearchLoading(true);
    try {
      const response = await fetch(
        `/api/user/search-authors?search_term=${encodeURIComponent(
          trimmedTerm
        )}&category=KOL&limit=10&start=0`
      );

      if (!response.ok) {
        throw new Error(`Search failed: ${response.status}`);
      }

      const data = await response.json();

      // Only update if this is still the current search term
      if (currentSearchTermRef.current === trimmedTerm) {
        if (data.result && data.result.length > 0) {
          const authors = data.result.map((author: any) => ({
            author_handle: author.author_handle || "",
            name: author.name || "",
            followers: author.followers_count || 0,
            profile_image_url: author.profile_image_url || "",
          }));
          setSearchResults(authors);
          setShowSearchResults(true);
        } else {
          setSearchResults([]);
          setShowSearchResults(false);
        }
      }
    } catch (err) {
      console.error("Error searching authors:", err);
      // Only update if this is still the current search term
      if (currentSearchTermRef.current === trimmedTerm) {
        setSearchResults([]);
        setShowSearchResults(false);
      }
    } finally {
      // Only clear loading if this is still the current search term
      if (currentSearchTermRef.current === trimmedTerm) {
        setSearchLoading(false);
      }
    }
  };

  // Handle search input change with proper debounce cancellation
  const handleSearchInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/^@/, ""); // Remove @ if user types it
    setSearchTerm(value);

    // Clear searched handle when user starts typing
    if (searchedHandle) {
      setSearchedHandle("");
    }

    // Clear any pending debounced search
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
      debounceTimeoutRef.current = null;
    }

    // Clear results if input is empty
    if (!value.trim()) {
      setSearchResults([]);
      setShowSearchResults(false);
      currentSearchTermRef.current = "";
      return;
    }

    // Auto-search logic:
    // - For 1-2 characters: NO auto-search (user must click button)
    // - For 3+ characters: auto-search with 300ms debounce
    if (value.trim().length >= 3) {
      // Clear previous timeout and set new one
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
      debounceTimeoutRef.current = setTimeout(() => {
        searchAuthors(value);
        debounceTimeoutRef.current = null;
      }, 300);
    } else {
      // For 1-2 characters, clear results and don't auto-search
      // User can click search button to search immediately
      setSearchResults([]);
      setShowSearchResults(false);
      currentSearchTermRef.current = "";
    }
  };

  // Fetch viewing user's profile data
  const fetchViewingUserProfile = useCallback(
    async (handle: string) => {
      try {
        const token = await getClerkToken();

        // Fetch both user profile and author details in parallel
        const [profileResponse, authorResponse] = await Promise.allSettled([
          fetch(
            `/api/user/get-user-profile?handle=${encodeURIComponent(handle)}`
          ),
          fetch(`/api/user/author-handle-details`, {
            method: "POST",
            headers: {
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
              Accept: "application/json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              author_handle: [handle],
              start: 0,
              limit: 10,
            }),
          }),
        ]);

        let profileData = null;
        let authorData = null;

        if (
          profileResponse.status === "fulfilled" &&
          profileResponse.value.ok
        ) {
          const data = await profileResponse.value.json();
          profileData = data?.result;
        }

        if (authorResponse.status === "fulfilled" && authorResponse.value.ok) {
          const data = await authorResponse.value.json();
          authorData = Array.isArray(data?.result) ? data.result[0] : data?.result;
        }

        if (profileData) {
          // Extract profile image from activity_data.profile_image
          const profileImageUrl =
            profileData.activity_data?.profile_image ||
            authorData?.profile_image_url ||
            null;

          // Get latest metrics from chart_data (last entry)
          const latestChartData =
            profileData.chart_data && profileData.chart_data.length > 0
              ? profileData.chart_data[profileData.chart_data.length - 1]
              : null;

          // Map the API response to our user format
          const mappedUser = {
            x_handle: profileData.activity_data?.handle || handle,
            name:
              authorData?.name || profileData.activity_data?.handle || handle,
            profile_image_url: profileImageUrl,
            followers: latestChartData ? latestChartData[2] : null, // Index 2 is followers
            smart_followers: latestChartData ? latestChartData[3] : null, // Index 3 is smart_followers
            engagement_score: latestChartData ? latestChartData[4] : null, // Index 4 is engagement/mindshare
            cred_score: profileData.cred_score || 0,
          };

          setViewingUser(mappedUser);
          return;
        }

        // If profile fetch fails, try to get basic info from search results
        const searchResult = searchResults.find(
          (r) => r.author_handle.toLowerCase() === handle.toLowerCase()
        );
        if (searchResult) {
          setViewingUser({
            x_handle: searchResult.author_handle,
            name: searchResult.name,
            profile_image_url: searchResult.profile_image_url,
            followers: searchResult.followers,
            smart_followers: null,
            engagement_score: null,
          });
        }
      } catch (error) {
        console.error("Error fetching viewing user profile:", error);
        // Fallback to search results if available
        const searchResult = searchResults.find(
          (r) => r.author_handle.toLowerCase() === handle.toLowerCase()
        );
        if (searchResult) {
          setViewingUser({
            x_handle: searchResult.author_handle,
            name: searchResult.name,
            profile_image_url: searchResult.profile_image_url,
            followers: searchResult.followers,
            smart_followers: null,
            engagement_score: null,
          });
        }
      }
    },
    [searchResults]
  );

  // Handle result selection
  const handleResultClick = async (handle: string) => {
    const trimmedHandle = handle.trim();

    // Stop any existing polling
    stopJobPolling();

    // Reset job status
    setJobStatus(null);

    // Clear search UI
    setSearchTerm("");
    setShowSearchResults(false);
    setSelectedResultIndex(-1);

    // Set the searched handle
    setSearchedHandle(trimmedHandle);
    lastUrlHandleRef.current = trimmedHandle;

    // Fetch viewing user's profile
    await fetchViewingUserProfile(trimmedHandle);

    // Update URL with handle parameter
    const params = new URLSearchParams(searchParams.toString());
    params.set("handle", trimmedHandle);
    router.push(`/data-room/follower-analytics?${params.toString()}`, { scroll: false });

    // Reset initialization flag and fetch new data with the new handle
    hasInitializedRef.current = false;
    // Pass the handle directly to ensure it's used immediately
    await initializePage(trimmedHandle);
  };

  // Clear search
  const clearSearch = async () => {
    setSearchTerm("");
    setSearchResults([]);
    setShowSearchResults(false);
    setSearchedHandle("");
    setViewingUser(null);
    setSelectedResultIndex(-1);
    currentSearchTermRef.current = "";
    setSearchLoading(false);
    lastUrlHandleRef.current = null;

    // Stop any existing polling
    stopJobPolling();

    // Reset job status
    setJobStatus(null);

    // Remove handle parameter from URL
    const params = new URLSearchParams(searchParams.toString());
    params.delete("handle");
    const newUrl = params.toString()
      ? `/data-room/follower-analytics?${params.toString()}`
      : "/data-room/follower-analytics";
    router.push(newUrl, { scroll: false });

    // Reset to user's own analytics
    hasInitializedRef.current = false;
    await initializePage();
  };

  // Keyboard navigation for search results
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showSearchResults || searchResults.length === 0) return;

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
          const selectedUser = searchResults[selectedResultIndex];
          handleResultClick(selectedUser.author_handle);
        }
        break;
      case "Escape":
        setShowSearchResults(false);
        setSelectedResultIndex(-1);
        break;
    }
  };

  // Handle clicking outside search results
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setShowSearchResults(false);
        setSelectedResultIndex(-1);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Reset selected index when results change
  useEffect(() => {
    setSelectedResultIndex(-1);
  }, [searchResults]);

  useEffect(() => {
    // Reset initialization flag when user changes
    hasInitializedRef.current = false;
    initializePage();
  }, [user]);

  // Handle URL parameter for handle - wait for user to load first
  useEffect(() => {
    // Don't process anything until user is loaded
    if (!user) {
      return;
    }

    const handleFromUrl = searchParams.get("handle");
    const trimmedHandleFromUrl = handleFromUrl ? handleFromUrl.trim() : null;

    // If user is loaded but not admin, remove handle from URL
    if (!isAdmin) {
      if (trimmedHandleFromUrl) {
        const params = new URLSearchParams(searchParams.toString());
        params.delete("handle");
        const newUrl = params.toString()
          ? `/data-room/follower-analytics?${params.toString()}`
          : "/data-room/follower-analytics";
        router.replace(newUrl, { scroll: false });
      }
      lastUrlHandleRef.current = null;
      return;
    }

    // User is admin - process the handle parameter
    // Skip if we've already processed this handle from URL
    if (lastUrlHandleRef.current === trimmedHandleFromUrl) {
      return;
    }

    // If handle is in URL and different from last processed
    if (
      trimmedHandleFromUrl &&
      trimmedHandleFromUrl !== lastUrlHandleRef.current
    ) {
      // Stop any existing polling
      stopJobPolling();

      // Reset job status
      setJobStatus(null);

      // Clear search UI but keep the handle
      setSearchTerm("");
      setShowSearchResults(false);
      setSelectedResultIndex(-1);

      // Set the searched handle
      setSearchedHandle(trimmedHandleFromUrl);
      lastUrlHandleRef.current = trimmedHandleFromUrl;

      // Fetch viewing user's profile
      fetchViewingUserProfile(trimmedHandleFromUrl);

      // Reset initialization flag and fetch new data with the handle from URL
      hasInitializedRef.current = false;
      initializePage(trimmedHandleFromUrl);
    } else if (!trimmedHandleFromUrl && lastUrlHandleRef.current !== null) {
      // If URL has no handle but we previously had one, clear it
      setSearchedHandle("");
      setViewingUser(null);
      lastUrlHandleRef.current = null;
      hasInitializedRef.current = false;
      initializePage();
    }
  }, [searchParams, user, isAdmin]);

  // Cleanup debounce timeout on unmount
  useEffect(() => {
    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
        debounceTimeoutRef.current = null;
      }
    };
  }, []);

  const [searchText, setSearchText] = useState<string>("");
  const displayUserProfileImage = getBestProfileImageUrl(displayUser?.profile_image_url);

  return (
    <div className=" bg-primary-bg max-w-6xl mx-auto sm:px-4 lg:px-4 py-4">
      <div>
        {/* Profile Header with Search */}
        {displayUser && (
          <div className="rounded-lg p-4 mb-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              {/* Profile Picture and Name Row - Left side */}
              <div className="flex items-center gap-4 flex-shrink-0">
                {/* Profile Picture with Glow Effect */}
                <div className="relative flex-shrink-0">
                  <div className="relative w-24 h-24">
                    {/* Profile image container with border using dominant color */}
                    <div
                      className="relative w-24 h-24 rounded-full overflow-hidden border-2"
                      style={{
                        borderColor:
                          dominantColor && dominantColor !== "#000000"
                            ? `${dominantColor}80`
                            : "rgba(255, 128, 128, 0.5)",
                        background:
                          dominantColor && dominantColor !== "#000000"
                            ? `${dominantColor}20`
                            : "rgba(255, 255, 255, 0.1)",
                      }}
                    >
                      {displayUserProfileImage ? (
                        <img
                          src={displayUserProfileImage}
                          alt={displayUser.name || displayUser.x_handle}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-primary-bg flex items-center justify-center">
                          <svg
                            className="w-12 h-12 text-primary-text"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
                              clipRule="evenodd"
                            />
                          </svg>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* User Information - Name and Handle */}
                <div className="flex flex-col min-w-0">
                  <div className="flex flex-col gap-0.5">
                    <h2 className="text-xl md:text-2xl font-bold text-primary-text truncate">
                      {displayUser.name || displayUser.x_handle}
                    </h2>
                    <div className="flex items-center gap-3 flex-wrap">
                      <UsersRound
                        className="text-secondary-text fill-secondary-text"
                        width={14}
                        height={14}
                      />
                      <span className="text-secondary-text">
                        {displayUser.followers?.toLocaleString() || 0}
                      </span>
                      <Eye className="text-secondary-text" width={14} height={14} />
                      <span className="text-secondary-text">
                        {displayUser.smart_followers?.toLocaleString() || 0}
                      </span>
                      <RadioTower className="text-secondary-text" width={14} height={14} />
                      <span className="text-secondary-text">
                        {displayUser.engagement_score
                          ? displayUser.engagement_score.toFixed(1)
                          : "N/A"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Admin Search Bar - Right side, beside profile */}
              {isAdmin && (
                <div
                  className="relative flex-shrink-0"
                  ref={searchContainerRef}
                >
                  <div className="relative flex items-center gap-2">
                    <div className="relative flex-1 min-w-[200px] max-w-xs">
                      <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none z-10">
                        <Search className="h-4 w-4 text-tertiary-text" />
                      </div>
                      <input
                        type="text"
                        autoComplete="off"
                        value={
                          searchedHandle ? `@${searchedHandle}` : searchTerm
                        }
                        onChange={handleSearchInput}
                        onKeyDown={handleSearchKeyDown}
                        onFocus={() => {
                          if (
                            searchTerm &&
                            searchTerm.trim().length >= 1 &&
                            searchResults.length > 0
                          ) {
                            setShowSearchResults(true);
                          }
                        }}
                        placeholder="Search Twitter handle (admin only)..."
                        className="w-full pl-12 pr-10 py-2.5 bg-surface-secondary-bg border border-subtle-border rounded-lg text-primary-text text-sm placeholder:text-tertiary-text focus:outline-none focus:ring-2 focus:ring-red focus:border-red transition-all"
                      />
                      {(searchedHandle || searchTerm) && (
                        <button
                          onClick={clearSearch}
                          className="absolute inset-y-0 right-3 flex items-center text-tertiary-text hover:text-primary-text transition-colors z-10"
                          type="button"
                          aria-label="Clear search"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    {/* Search button with theme-aware text color - always visible */}
                    <button
                      onClick={() => {
                        if (searchTerm && searchTerm.trim().length >= 1) {
                          // Cancel any pending debounced search
                          if (debounceTimeoutRef.current) {
                            clearTimeout(debounceTimeoutRef.current);
                            debounceTimeoutRef.current = null;
                          }
                          // Trigger immediate search
                          searchAuthors(searchTerm);
                        }
                      }}
                      disabled={
                        !searchTerm ||
                        searchTerm.trim().length < 1 ||
                        searchLoading
                      }
                      className="px-4 py-2.5 bg-red text-inverse-text rounded-lg text-sm font-medium hover:bg-dark-red disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2 flex-shrink-0"
                      type="button"
                      aria-label="Search"
                    >
                      {searchLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Search className="h-4 w-4" />
                      )}
                      <span>Search</span>
                    </button>
                  </div>

                  {/* Search Results Dropdown */}
                  {showSearchResults && searchResults.length > 0 && (
                    <div className="absolute z-50 w-full max-w-xs mt-2 bg-secondary-bg border border-subtle-border rounded-lg shadow-xl max-h-[320px] overflow-y-auto animate-in fade-in-0 slide-in-from-top-2 duration-200">
                      {searchResults.map((user, index) => (
                        <button
                          key={user.author_handle}
                          onClick={() => handleResultClick(user.author_handle)}
                          className={`w-full px-3 py-2.5 flex items-center gap-3 transition-all duration-150 border-b border-subtle-border last:border-0 focus:outline-none ${selectedResultIndex === index
                            ? "bg-red border-l-2 border-l-red"
                            : "hover:bg-tertiary-bg"
                            }`}
                          type="button"
                        >
                          <img
                            src={user.profile_image_url}
                            alt={user.name}
                            className="w-9 h-9 rounded-full object-cover flex-shrink-0"
                            onError={(e) => {
                              e.currentTarget.src =
                                "/placeholder.svg?height=40&width=40";
                            }}
                          />
                          <div className="flex-1 text-left min-w-0">
                            <div className="text-sm font-medium text-primary-text truncate">
                              {user.name}
                            </div>
                            <div className="text-xs text-tertiary-text truncate">
                              @{user.author_handle}
                            </div>
                            <div className="text-xs text-tertiary-text mt-0.5">
                              {(user.followers || 0).toLocaleString()} followers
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
                    <div className="absolute z-50 w-full max-w-xs mt-2 bg-secondary-bg border border-subtle-border rounded-lg shadow-xl p-3 animate-in fade-in-0 slide-in-from-top-2 duration-200">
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
                      <div className="absolute z-50 w-full max-w-xs mt-2 bg-secondary-bg border border-subtle-border rounded-lg shadow-xl p-3 animate-in fade-in-0 slide-in-from-top-2 duration-200">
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

                  {/* Show currently viewing */}
                  {searchedHandle && (
                    <div className="mt-2 text-sm text-secondary-text">
                      Viewing:{" "}
                      <span className="font-semibold text-primary-text">
                        @{searchedHandle}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab Navigation - Sticky */}
        <div className="sticky top-[var(--app-sticky-top)] border-b border-subtle-border mb-8 bg-primary-bg z-10 pt-4">
          <div className="flex justify-start items-center">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => handleTabClick("profile-score")}
                className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${currentSection === "profile-score"
                  ? "border-red text-primary-text"
                  : "border-transparent text-tertiary-text hover:text-tertiary-text hover:border-subtle-border"
                  }`}
              >
                Profile Analytics
              </button>
              <button
                onClick={() => handleTabClick("boost-followers")}
                className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${currentSection === "boost-followers"
                  ? "border-red text-primary-text"
                  : "border-transparent text-tertiary-text hover:text-tertiary-text hover:border-subtle-border"
                  }`}
              >
                Boost Followers
              </button>
              <button
                onClick={() => handleTabClick("followers-profile")}
                className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${currentSection === "followers-profile"
                  ? "border-red text-primary-text"
                  : "border-transparent text-tertiary-text hover:text-tertiary-text hover:border-subtle-border"
                  }`}
              >
                Follower's profile
              </button>
              <button
                onClick={() => handleTabClick("followers-campaigns")}
                className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${currentSection === "followers-campaigns"
                  ? "border-red text-primary-text"
                  : "border-transparent text-tertiary-text hover:text-tertiary-text hover:border-subtle-border"
                  }`}
              >
                Followers campaigns
              </button>
              <button
                onClick={() => handleTabClick("timeline")}
                className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${currentSection === "timeline"
                  ? "border-red text-primary-text"
                  : "border-transparent text-tertiary-text hover:text-tertiary-text hover:border-subtle-border"
                  }`}
              >
                Timeline
              </button>
              <button
                onClick={() => handleTabClick("ai-strategies")}
                className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${currentSection === "ai-strategies"
                  ? "border-red text-primary-text"
                  : "border-transparent text-tertiary-text hover:text-tertiary-text hover:border-subtle-border"
                  }`}
              >
                AI strategies
              </button>
              <button
                onClick={() => handleTabClick("profile-report")}
                className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${currentSection === "profile-report"
                  ? "border-red text-primary-text"
                  : "border-transparent text-tertiary-text hover:text-tertiary-text hover:border-subtle-border"
                  }`}
              >
                Profile Report
              </button>
            </nav>

            {/* TODO: can remove if we don't need to show the filter */}
            {currentSection === "followers-profile" ? (
              <div className="ml-auto"></div>
            ) : currentSection === "followers-campaigns" ? (
              <div className="ml-auto">
              </div>
            ) : null}

            {/* Compact Status Indicator - Top Right */}
            {jobStatus && (
              <div
                className={cn(
                  "flex items-center gap-2 text-sm text-secondary-text",
                  ["followers-profile", "followers-campaigns"].includes(
                    currentSection
                  )
                    ? "ml-2"
                    : "ml-auto"
                )}
              >
                {(jobStatus.status === "pending" ||
                  jobStatus.status === "processing") && (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-secondary-text" />
                      <span className="text-xs">
                        {jobStatus.status === "processing"
                          ? "Analyzing..."
                          : "Queued"}
                      </span>
                    </>
                  )}
                {jobStatus.status === "completed" &&
                  jobStatus.lastUpdatedAt && (
                    <span className="text-xs">
                      Last updated:{" "}
                      {new Date(jobStatus.lastUpdatedAt).toLocaleString()}
                    </span>
                  )}
              </div>
            )}
          </div>
        </div>
      </div>
      <div>
        {/* Section Content */}
        {currentSection === "profile-score" && (
          <div className="p-4 sm:p-0">
            <ProfileAnalyticsTab activeHandle={getActiveHandle()} />
          </div>
        )}
        {currentSection === "boost-followers" && (
          <div className="p-4 sm:p-0">
            {/* Segmentation Filters - Inside Boost Followers tab */}
            <div className="mb-6">
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium whitespace-nowrap text-secondary-text">
                  Segment by:
                </span>
                {/* Segmented Control Container - Single container with all options */}
                <div className="flex items-center rounded-lg overflow-hidden bg-tertiary-bg">
                  {[
                    { id: "geography", label: "Geography", icon: Globe },
                    {
                      id: "potential_users",
                      label: "Potential users",
                      icon: User,
                    },
                    { id: "avg_views", label: "Avg views", icon: Eye },
                    {
                      id: "engagement",
                      label: "Engagement",
                      icon: ArrowUpRight,
                    },
                    { id: "competitive", label: "Competitive", icon: Rocket },
                    {
                      id: "follower_count",
                      label: "Follower count",
                      icon: UsersRound,
                    },
                  ].map((filter, index) => {
                    const Icon = filter.icon;
                    const isSelected = selectedSegment === filter.id;
                    return (
                      <button
                        key={filter.id}
                        onClick={() => setSelectedSegment(filter.id)}
                        className={`flex items-center gap-2 px-4 py-2 text-sm font-medium transition-all flex-shrink-0 ${isSelected
                          ? "rounded-md border bg-red/10 border-red text-red"
                          : ""
                          }`}
                      >
                        <Icon
                          className={cn("w-4 h-4", isSelected ? "text-red" : "")}
                        />
                        <span
                          className={isSelected ? "" : "text-tertiary-text"}
                        >
                          {filter.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Potential Users Filter Pills - Show when potential_users segment is selected */}
            {selectedSegment === "potential_users" && (
              <div className="mb-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-medium whitespace-nowrap text-secondary-text">
                    Filter by:
                  </span>
                  {[
                    { id: "all_traders", label: "All Traders" },
                    { id: "yappers", label: "Yappers" },
                    { id: "perps", label: "Perps" },
                    { id: "degens", label: "Degens" },
                  ].map((filter) => {
                    const isSelected = selectedPotentialFilters.includes(
                      filter.id
                    );
                    return (
                      <button
                        key={filter.id}
                        onClick={() => togglePotentialFilter(filter.id)}
                        className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${isSelected
                          ? "bg-red text-inverse-text"
                          : "bg-tertiary-bg text-secondary-text hover:bg-subtle-border"
                          }`}
                      >
                        {filter.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {BoostFollowersData && BoostFollowersData.followers ? (
              <div className="space-y-8">
                {/* 1. Total Followers Card */}
                <FollowerAnalyticsCard
                  title="TOTAL FOLLOWERS"
                  total={BoostFollowersData.followers?.total || 0}
                  categoryRanking={
                    BoostFollowersData.followers?.category_ranking || "N/A"
                  }
                  geographicalBreakdown={
                    BoostFollowersData.followers?.geographical_breakdown || null
                  }
                  topRegions={BoostFollowersData.followers?.top_regions || null}
                  icon={<UsersRound className="w-4 h-4 text-tertiary-text" />}
                  campaignType="regional"
                  potentialUsersPercentage={
                    selectedSegment === "potential_users"
                      ? getCombinedPotentialPercentage(
                        BoostFollowersData.followers.total || 0
                      )
                      : undefined
                  }
                />

                {/* 2. Key Opinion Leaders (KOLS) Card */}
                {BoostFollowersData.kols && (
                  <FollowerAnalyticsCard
                    title="KEY OPINION LEADERS"
                    total={BoostFollowersData.kols?.total || 0}
                    // categoryRanking={BoostFollowersData.kols?.category_ranking || "N/A"}
                    categoryRanking={"N/A"}
                    geographicalBreakdown={
                      BoostFollowersData.kols?.geographical_breakdown || null
                    }
                    topRegions={BoostFollowersData.kols?.top_regions || null}
                    icon={<Eye className="w-4 h-4 text-tertiary-text" />}
                    campaignType="kol"
                    potentialUsersPercentage={
                      selectedSegment === "potential_users"
                        ? getCombinedPotentialPercentage(
                          BoostFollowersData.kols?.total || 0
                        )
                        : undefined
                    }
                  />
                )}

                {/* 3. Smart Followers Card */}
                {BoostFollowersData.smarts && (
                  <FollowerAnalyticsCard
                    title="SMART FOLLOWERS"
                    total={BoostFollowersData.smarts?.total || 0}
                    categoryRanking={
                      BoostFollowersData.smarts?.category_ranking || "N/A"
                    }
                    geographicalBreakdown={
                      BoostFollowersData.smarts?.geographical_breakdown || null
                    }
                    topRegions={BoostFollowersData.smarts?.top_regions || null}
                    icon={<RadioTower className="w-4 h-4 text-tertiary-text" />}
                    campaignType="smart"
                    potentialUsersPercentage={
                      selectedSegment === "potential_users"
                        ? getCombinedPotentialPercentage(
                          BoostFollowersData.smarts?.total || 0
                        )
                        : undefined
                    }
                  />
                )}

                {/* 4. Verified Followers Card */}
                {BoostFollowersData.verified && (
                  <FollowerAnalyticsCard
                    title="VERIFIED FOLLOWERS"
                    total={BoostFollowersData.verified.total || 0}
                    categoryRanking={
                      BoostFollowersData.verified.category_ranking
                    }
                    geographicalBreakdown={
                      BoostFollowersData.verified.geographical_breakdown
                    }
                    topRegions={
                      BoostFollowersData.verified?.top_regions || null
                    }
                    icon={
                      <CheckCircle2 className="w-4 h-4 text-tertiary-text" />
                    }
                    campaignType="verified_followers"
                    potentialUsersPercentage={
                      selectedSegment === "potential_users"
                        ? getCombinedPotentialPercentage(
                          BoostFollowersData.verified.total || 0
                        )
                        : undefined
                    }
                  />
                )}

                {/* 5. Traders Card */}
                {BoostFollowersData.traders && (
                  <FollowerAnalyticsCard
                    title="TRADERS"
                    total={BoostFollowersData.traders?.total ?? "N/A"}
                    categoryRanking={
                      BoostFollowersData.traders?.category_ranking ||
                      "Data not available"
                    }
                    geographicalBreakdown={
                      BoostFollowersData.traders?.geographical_breakdown || null
                    }
                    topRegions={BoostFollowersData.traders?.top_regions || null}
                    icon={<TrendingUp className="w-4 h-4 text-tertiary-text" />}
                    campaignType="trader"
                    potentialUsersPercentage={
                      selectedSegment === "potential_users" &&
                        typeof BoostFollowersData.traders?.total === "number"
                        ? getCombinedPotentialPercentage(
                          BoostFollowersData.traders.total
                        )
                        : undefined
                    }
                  />
                )}
              </div>
            ) : apiError ? (
              <div className="p-8 text-center">
                <div className="bg-red/10 border border-red/20 rounded-lg p-4 max-w-md mx-auto">
                  <p className="text-red font-semibold mb-2">
                    Error Loading Data
                  </p>
                  <p className="text-red/80 text-sm mb-4">{apiError}</p>
                  <button
                    onClick={() => {
                      setApiError(null);
                      fetchFollowersSummary(false);
                    }}
                    className="px-4 py-2 bg-red text-inverse-text rounded-lg text-sm hover:bg-dark-red transition-colors"
                  >
                    Try Again
                  </button>
                </div>
              </div>
            ) : !isInitialLoad ? (
              <div className="p-8 text-center">
                <p className="text-secondary-text mb-2">
                  No followers data available yet.
                </p>
                <p className="text-tertiary-text text-sm">
                  Analysis may still be in progress. Please wait...
                </p>
              </div>
            ) : (
              <div className="p-8 text-center">
                <p className="text-secondary-text">Loading followers data...</p>
              </div>
            )}
          </div>
        )}
        {currentSection === "followers-profile" && (
          <FollowerProfiles searchText={searchText} />
        )}
        {currentSection === "followers-campaigns" && <FollowersCampaigns />}
        {currentSection === "timeline" && (
          <div>
            {/* Timeline Content */}
            <h1 className="text-primary-text">Timeline Section</h1>
          </div>
        )}
        {currentSection === "ai-strategies" && (
          <div>
            {/* AI Strategies Content */}
            <h1 className="text-primary-text">AI Strategies Section</h1>
          </div>
        )}
        {currentSection === "profile-report" && (
          <div className="p-4 sm:p-0">
            <ProfileReport data={BoostFollowersData} />
          </div>
        )}
      </div>
    </div>
  );
}
