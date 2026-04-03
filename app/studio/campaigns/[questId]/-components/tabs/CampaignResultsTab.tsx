"use client";

import { useReactTable } from "@/features/table/hook";
import { createColumnHelper } from "@/features/table/utils";
import * as Table2 from "@/features/table/table";
import { Faceted } from "@/features/table/filter/faceted-filter";
import {
  GlobalFiltersPopover,
  AppliedFilterRow,
} from "@/features/table/filter/filter";
import { getClerkToken } from "@/lib/auth/clerk-token";
import { useToast } from "@/hooks/use-toast";
import { QuestDetails, QuestTask } from "@/lib/types";
import {
  cn,
  formatNumber,
  openXProfile,
} from "@/lib/utils";
import {
  Loader2,
  ExternalLink,
  ChevronRightIcon,
  DotIcon,
  HeartIcon,
  MessageCircleReplyIcon,
  ArrowUpRightIcon,
  ListFilterIcon,
  DollarSign,
} from "@/components/icons";
import Dropdown, { type DropdownOption } from "@/components/dropdown-2";
import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type * as Ttable from "@tanstack/react-table";
import { getSortedRowModel } from "@tanstack/react-table";
import { XIcon } from "@/public/icons/XIcon";
import { ViewIcon } from "@/components/icons/twitter-icons";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { usdChainIcon } from "@/lib/helper";
import { getUserTokensEarned } from "@/features/task/helpers";
import {
  getOverallStatus as getUserOverallStatus,
  StatusAbbrFullform,
  StatusDescription,
  StatusLabel,
} from "@/features/task/components/status";

export interface TaskData {
  task_id: string;
  task_type:
  | "tweet"
  | "follow"
  | "retweet"
  | "quote_tweet"
  | "reply"
  | "reply_or_quote";
  task_status:
  | "completed"
  | "under_review"
  | "underreview"
  | "in_progress"
  | "todo";
  found_tweet_ids: string[];
  found_tweet_ids_details: Array<{
    tweet_id: string;
    body: string | null;
    view_count: number;
    reply_count: number;
    retweet_count: number;
    like_count: number;
    update_time: string | null;
  }>;
  tx_hash: string | null;
  tokens_earned: number | null;
  user_tokens_earned?: number | null;
  created_at: string;
  updated_at: string;
}

export interface ResultData {
  user_x_handle: string;
  name: string | null;
  followers_count: number;
  smart_followers_count: number;
  engagement_score: number;
  profile_image_url: string | null;
  tasks: TaskData[];
}

interface PaginationData {
  total: number;
  start: number;
  limit: number;
  has_more: boolean;
}

interface ApiResponse {
  results: ResultData[];
  pagination: PaginationData;
}

interface CampaignResultsTabProps {
  quest: QuestDetails;
  questId: string;
  onResultsUpdate: (results: ResultData[]) => void;
}

function xgetUserOverallStatus(user: ResultData) {
  const completedTasks = user.tasks.filter(
    (task) => task.task_status === "completed",
  );
  const underReviewTasks = user.tasks.filter(
    (task) =>
      task.task_status === "under_review" || task.task_status === "underreview",
  );
  const todoTasks = user.tasks.filter((task) => task.task_status === "todo");

  if (completedTasks.length === user.tasks.length) {
    return "completed";
  } else if (underReviewTasks.length > 0) {
    return "under_review";
  } else if (todoTasks.length > 0) {
    return "in_progress";
  }
  return "todo";
}

const getTaskStatusForType = (user: ResultData, taskType: string) => {
  const task = user.tasks.find((t) => t.task_type === taskType);
  return task ? task.task_status : null;
};

const xgetUserTokensEarned = (user: ResultData) => {
  return user.tasks.reduce((max, task) => {
    const earned = task.user_tokens_earned || task.tokens_earned || 0;
    return earned > max ? earned : max;
  }, 0);
};

function TaskStatus({
  status, opts = {},
}: {
  status: string | null;
  opts?: { withLabel?: boolean; };
}) {
  if (!status) {
    return <StatusLabel variant={opts.withLabel ? "label" : "icon"} />;
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <StatusLabel
            variant={opts.withLabel ? "label" : "icon"}
            taskStatus={status as TaskData["task_status"]} />
        </TooltipTrigger>

        <TooltipContent>
          <StatusAbbrFullform taskStatus={status as TaskData["task_status"]} />
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

const StatusHeader = ({ label }: { label: string }) => {
  return (
    <span className="w-full flex justify-center capitalize min-w-0 truncate">
      {label}
    </span>
  );
};

const ImageWithFallback = ({
  className,
  src,
  name,
}: {
  className?: string;
  src?: string;
  name?: string;
}) => {
  return (
    <div
      className={cn(
        "size-8 rounded-full overflow-hidden border border-primary-border transition-colors",
        className,
      )}
    >
      {src ? (
        <img
          src={src}
          alt={name || "User Avatar"}
          className="h-full w-full object-cover"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.style.display = "none";
          }}
        />
      ) : (
        <div
          className={cn(
            src ? "hidden" : "flex",
            `h-full w-full rounded-full items-center justify-center text-inverse-text text-base font-semibold`,
            "bg-gradient-to-br from-light-primary to-light-primary",
          )}
        >
          {(name?.charAt(0) || "?")?.toUpperCase()}
        </div>
      )}
    </div>
  );
};

const ExpandedRow: React.FC<{
  data: ResultData;
  quest: QuestDetails;
}> = ({ data, quest }) => {
  return (
    <div className="relative z-10 col-span-full py-1.5 border-b border-subtle-bg">
      <div
        className={cn(
          "bg-primary-bg dark:bg-transparent rounded-sm",
          "border-1/2 border-black dark:border-white border-opacity-10 dark:border-opacity-10",
          "divide-y divide-black dark:divide-white divide-opacity-10 dark:divide-opacity-10",
        )}
      >
        {data.tasks
          .flatMap((task) => {
            const questTask = quest.tasks?.find(
              (qt) => qt.task_id === task.task_id,
            );
            const filteredDetails = task.found_tweet_ids_details.filter(
              (detail) => detail?.tweet_id,
            );

            return (
              filteredDetails.length === 0 ? [undefined] : filteredDetails
            ).map((detail) => ({
              id: detail?.tweet_id ?? task.task_id,
              task,
              questTask,
              detail,
            }));
          })
          .map(({ id, task, questTask, detail }) => {
            return (
              <div
                key={id}
                className="flex items-center text-xs leading-[14px] pl-12 px-3 py-2.5 text-tertiary-text truncate whitespace-nowrap"
              >
                <StatusDescription
                  taskType={task.task_type}
                  questTask={questTask}
                />

                {[
                  "tweet",
                  "retweet",
                  "quote_tweet",
                  "reply",
                  "reply_or_quote",
                ].includes(task.task_type) &&
                  detail && (
                    <>
                      &nbsp;
                      <p className="max-w-[25vw] truncate">
                        {detail.body ? (
                          <span>&quot;{detail.body}&quot;</span>
                        ) : (
                          <span className="block rounded-full h-px bg-current w-8" />
                        )}
                      </p>
                      <a
                        className="ml-1 text-blue bg-blue-bg py-0.5 px-2 rounded-full flex items-center gap-1"
                        href={`https://x.com/i/status/${detail.tweet_id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        #{detail.tweet_id?.slice(-8)}
                        <ArrowUpRightIcon className="size-[1.2em]" />
                      </a>
                      <span className="ml-auto" />
                      <div className="grid grid-cols-3 gap-3 w-full max-w-[150px]">
                        <span className="flex items-center gap-1">
                          <HeartIcon className="size-[1em]" />
                          {formatNumber(detail.like_count, 0)}
                        </span>

                        <span className="flex items-center gap-1">
                          <MessageCircleReplyIcon className="size-[1em]" />
                          {formatNumber(detail.retweet_count, 0)}
                        </span>

                        <span className="flex items-center gap-1">
                          <ViewIcon className="size-[1em]" />
                          {formatNumber(detail.view_count, 0)}
                        </span>
                      </div>
                    </>
                  )}

                <div className="pl-3 pt-1">
                  {task.found_tweet_ids_details
                    .filter((detail) => detail.tweet_id)
                    .map(() => null)}
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
};

const createResultColumns = ({
  tasks,
}: {
  tasks: QuestTask[];
  toggleRowExpansion: (rowId: string) => void;
}) => {
  const columnHelper = createColumnHelper<ResultData>();

  return columnHelper.build([
    columnHelper.display({
      id: "rank",
      label: "Rank",
      header: () => (
        <div className="flex-1 flex items-center gap-2">
          <span className="p-1">
            <DotIcon className="size-4" />
          </span>
          <span className="block">Rank</span>
        </div>
      ),
      cell: ({ row }) => {
        return (
          <div className="flex-1 flex items-center gap-3">
            <span className="">
              <ChevronRightIcon className="size-4" />
            </span>

            <span>{String(row.index + 1) + "."}</span>
          </div>
        );
      },
    }),

    columnHelper.accessorFn(() => "", {
      id: "x-account",
      label: "𝕏 Account",
      header: () => "𝕏 Account",
      cell: (props) => {
        const { profile_image_url, user_x_handle, name } = props.row.original;

        return (
          <div className="flex min-w-0 flex-1 items-center relative">
            <ImageWithFallback
              className="mr-2 shrink-0 size-6"
              src={profile_image_url || undefined}
              name={name || undefined}
            />

            <div className="">
              <div className="font-medium transition-colors leading-4 whitespace-nowrap truncate">
                {name || "Unknown"}
              </div>

              <div
                className={cn(
                  "flex group-hover/row:flex items-center gap-2 text-2xs leading-[10px]",
                  "absolute right-0 top-1/2 -translate-y-1/2",
                )}
              >
                <button
                  className="rounded-md bg-tertiary-bg"
                  onClick={() => openXProfile(user_x_handle)}
                >
                  <XIcon className="size-4" />
                </button>
              </div>
            </div>
          </div>
        );
      },
    }),

    columnHelper.accessorFn((row) => row.followers_count, {
      id: "followers",
      label: "Followers",
      sortKey: { asc: "followers", desc: "followers" },
      header: () => "Followers",
      cell: (props) => {
        const followersCount = props.getValue();
        const overallStatus = getUserOverallStatus(props.row.original);

        return (
          <>
            {/* Desktop: Show followers */}
            <span className="hidden md:inline text-primary-text font-medium group-hover:text-primary-text transition-colors">
              {formatNumber(followersCount, 1)}
            </span>
            {/* Mobile: Show overall status */}
            <div className="md:hidden flex justify-center">
              <span
                className={`text-xs font-semibold px-3 py-1 rounded-full ${overallStatus === "completed"
                    ? " text-green border border-green"
                    : overallStatus === "under_review"
                      ? " text-yellow border border-yellow"
                      : overallStatus === "in_progress"
                        ? "text-primary-text border border-primary-border"
                        : "bg-gray-500 text-gray-400 border border-gray-500"
                  }`}
              >
                {overallStatus === "completed"
                  ? "✓"
                  : overallStatus === "under_review"
                    ? "⏳"
                    : overallStatus === "in_progress"
                      ? "🔄"
                      : "📝"}
              </span>
            </div>
          </>
        );
      },
    }),

    columnHelper.accessorFn((row) => row.smart_followers_count, {
      id: "smartFollowers",
      label: "Smart Followers",
      sortKey: { asc: "smart_followers", desc: "smart_followers" },
      header: () => "Smart Followers",
      cell: (props) => {
        const smartFollowersCount = props.getValue();

        return (
          <span className="text-primary-text font-medium group-hover:text-primary-text transition-colors">
            {formatNumber(smartFollowersCount, 1)}
          </span>
        );
      },
    }),

    // columnHelper.accessorFn((row) => row.engagement_score, {
    //   id: "avgViews",
    //   label: "Engagement Score",
    //   sortKey: { asc: "engagement_score", desc: "engagement_score" },
    //   header: () => "Engagement Score",
    //   cell: (props) => {
    //     const engagementScore = props.getValue();

    //     return (
    //       <span className="text-primary-text font-medium group-hover:text-primary-text transition-colors">
    //         {formatNumber(engagementScore, 0)}
    //       </span>
    //     );
    //   },
    // }),

    ...tasks.map((task) =>
      columnHelper.accessorFn(
        (row) =>
          row.tasks.find((rowTask) => rowTask.task_type === task.task_type)
            ?.task_status ?? null,
        {
          id: `${task.task_type}-status`,
          label: `${task.task_type} Status`,
          header: () => <StatusHeader label={task.task_type} />,
          cell: (props) => (
            <div className="flex-1 flex justify-center min-w-0">
              <TaskStatus
                status={props.getValue()}
                opts={{
                  withLabel: true,
                }}
              />
            </div>
          ),
        },
      ),
    ),

    columnHelper.display({
      id: "overall-status",
      label: "Overall Status",
      filterNode: (props) => (
        <Faceted.Content
          {...props}
          items={[
            { id: "all", label: "All", type: "clear" },
            { label: "Completed", value: "completed" },
            { label: "Under Review", value: "under_review" },
            { label: "Todo", value: "todo" },
          ]}
        />
      ),
      filterMapper: ({ filterValue }) => [
        "overall_status",
        filterValue.value[0],
      ],
      header: () => "Overall Status",
      cell: (props) => {
        const overallStatus = getUserOverallStatus(props.row.original);

        return (
          <div className="flex-1 flex justify-center min-w-0">
            <TaskStatus
              status={overallStatus}
              opts={{
                withLabel: true,
              }}
            />
          </div>
        );
      },
    }),

    columnHelper.accessorFn((row) => getUserTokensEarned(row), {
      id: "tokensEarned",
      label: "Tokens Earned",
      sortKey: { asc: "tokens_earned", desc: "tokens_earned" },
      header: () => (
        <span className="flex-1 flex justify-center whitespace-nowrap">
          Tokens Earned
        </span>
      ),
      cell: (props) => {
        const userTokensEarned = props.getValue();

        return (
          <div
            className="flex pl-3 w-28 mx-auto"
          // className={cn(
          //   "font-semibold px-2 py-1 rounded-full text-primary-text bg-primary-bg border border-primary-border mx-auto flex items-center justify-center",
          //   userTokensEarned <= 0 &&
          //     "bg-black dark:bg-white dark:opacity-15 text-disabled-text border-subtle-border"
          // )}
          >
            <span
              className={cn(
                "font-semibold text-primary-text flex items-center gap-1 whitespace-nowrap",
                userTokensEarned <= 0 &&
                "dark:opacity-40 text-disabled-text border-subtle-border",
              )}
            >
              <img src={usdChainIcon("base")} alt="Base" className="size-4" />
              {userTokensEarned > 0
                ? formatNumber(userTokensEarned / 1e6, 2)
                : "0"}{" "}
              USDC
            </span>
            {/* <span
              className={cn(
                "font-semibold px-4 py-1 rounded-full min-w-[120px] text-primary-text bg-primary-bg border border-primary-border",
                userTokensEarned <= 0 &&
                  "bg-black dark:bg-white dark:opacity-15 text-disabled-text border-subtle-border"
              )}
            >
              {userTokensEarned > 0
                ? `💰 ${formatNumber(userTokensEarned / 1e6, 2)}`
                : "💰 0"}
            </span> */}
          </div>
        );
      },
    }),
  ]);
};

export default function CampaignResultsTab({
  quest,
  questId,
  onResultsUpdate,
}: CampaignResultsTabProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [apiCallInProgress, setApiCallInProgress] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [totalKols, setTotalKols] = useState(0);
  const PAGE_SIZE = 10;
  const [resultsData, setResultsData] = useState<ResultData[]>([]);
  const [offset, setOffset] = useState(0);
  const offsetRef = useRef(0);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Keep ref in sync with state
  useEffect(() => {
    offsetRef.current = offset;
  }, [offset]);

  const [sortConfig, setSortConfig] = useState<{
    key: string;
    direction: "asc" | "desc";
  }>({
    key: "tokens_earned",
    direction: "desc",
  });

  const [statusFilter, setStatusFilter] = useState<
    "completed" | "under_review" | "todo" | "all"
  >("all");

  const [paymentFilter, setPaymentFilter] = useState<"all" | "paid" | "unpaid">(
    "all",
  );

  const [stats, setStats] = useState({
    avgFollowers: 0,
    avgSmartFollowers: 0,
    avgViews: 0,
    avgTokensEarned: 0,
  });

  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const toggleRowExpansion = useCallback((userHandle: string) => {
    setExpandedRows((expandedRows) => {
      const newExpanded = new Set(expandedRows);
      if (newExpanded.has(userHandle)) {
        newExpanded.delete(userHandle);
      } else {
        newExpanded.add(userHandle);
      }
      return newExpanded;
    });
  }, []);

  // Function to generate X search URL based on quest data
  const generateXSearchUrl = () => {
    const tasks = quest.tasks || [];
    const mentionTasks = tasks.filter(
      (task) =>
        task.task_type === "tweet" &&
        (task.task_tweet_handle || task.task_tweet_cashtag),
    );

    if (mentionTasks.length === 0) {
      return null;
    }

    // Extract project/campaign identifiers from tasks
    const projectHandles = [
      ...new Set(
        mentionTasks.map((task) => task.task_tweet_handle).filter(Boolean),
      ),
    ];
    const projectNames = [
      ...new Set(
        mentionTasks.map((task) => task.task_tweet_cashtag).filter(Boolean),
      ),
    ];

    // Extract author handles from results
    const authorHandles = [
      ...new Set(resultsData.map((result) => result.user_x_handle)),
    ];

    // Build search query components
    let searchTerms: string[] = [];

    // Add project mentions (with @ and without)
    projectHandles.forEach((handle) => {
      if (handle) {
        searchTerms.push(`@${handle}`);
        searchTerms.push(handle);
      }
    });

    // Add project names/cashtags
    projectNames.forEach((name) => {
      if (name) {
        const cleanName = name.replace("$", "");
        searchTerms.push(`@${cleanName}`);
        searchTerms.push(cleanName);
      }
    });

    // Build the search query
    const projectQuery =
      searchTerms.length > 0 ? `(${searchTerms.join(" OR ")})` : "";
    const authorQuery =
      authorHandles.length > 0
        ? `(${authorHandles.map((handle) => `from:@${handle}`).join(" OR ")})`
        : "";

    if (!projectQuery || !authorQuery) {
      return null;
    }

    const searchQuery = `${projectQuery} ${authorQuery}`;
    const encodedQuery = encodeURIComponent(searchQuery);

    return `https://x.com/search?q=${encodedQuery}&src=typed_query&f=top`;
  };

  useEffect(() => {
    if (resultsData.length > 0) {
      const totalFollowers = resultsData.reduce(
        (sum, result) => sum + result.followers_count,
        0,
      );
      const totalSmartFollowers = resultsData.reduce(
        (sum, result) => sum + result.smart_followers_count,
        0,
      );
      const totalViews = resultsData.reduce(
        (sum, result) => sum + result.engagement_score,
        0,
      );
      const totalTokensEarned = resultsData.reduce((sum, result) => {
        const userTokensEarned = result.tasks.reduce(
          (taskSum, task) =>
            taskSum + (task.user_tokens_earned || task.tokens_earned || 0),
          0,
        );
        return sum + (userTokensEarned / 1e6 || 0);
      }, 0);

      setStats({
        avgFollowers: totalFollowers / resultsData.length,
        avgSmartFollowers: totalSmartFollowers / resultsData.length,
        avgViews: totalViews / resultsData.length,
        avgTokensEarned: totalTokensEarned / resultsData.length,
      });
    }
  }, [resultsData]);

  // Map UI sort keys to API sort keys
  const mapSortKeyToApi = (key: string): string => {
    const mapping: Record<string, string> = {
      followers: "followers",
      smartFollowers: "smart_followers",
      avgViews: "engagement_score",
      tokensEarned: "tokens_earned",
      userHandle: "user_handle",
    };
    return mapping[key] || "tokens_earned";
  };

  const fetchQuestResults = useCallback(
    async (reset: boolean = false) => {
      if (apiCallInProgress) {
        console.log("API call already in progress, skipping");
        return;
      }

      const currentOffset = reset ? 0 : offsetRef.current;
      console.log("Starting fetchQuestResults with offset:", currentOffset);

      try {
        setApiCallInProgress(true);
        if (currentOffset === 0) setLoading(true);
        setError(null);

        const token = await getClerkToken();
        if (!token) {
          throw new Error("No authentication token found");
        }

        // Map task_status filter
        const taskStatus = statusFilter === "all" ? "all" : statusFilter;

        // Map payment_status filter
        const paymentStatus = paymentFilter === "all" ? "all" : paymentFilter;

        // Map sort key and order
        const sortBy = mapSortKeyToApi(sortConfig.key);
        const sortOrder = sortConfig.direction;

        const queryParams = new URLSearchParams({
          start: currentOffset.toString(),
          limit: PAGE_SIZE.toString(),
          task_status: taskStatus,
          payment_status: paymentStatus,
          sort_by: sortBy,
          sort_order: sortOrder,
        });

        const response = await fetch(
          `/api/quests/${questId}/results?${queryParams.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        if (!response.ok) {
          throw new Error(
            `Failed to fetch results data: ${response.statusText}`,
          );
        }

        const responseData: { success: boolean; data: ApiResponse } =
          await response.json();

        if (!responseData?.success || !responseData?.data?.results) {
          throw new Error("Invalid data format received from server");
        }

        // Handle empty results
        if (responseData.data.results.length === 0) {
          setResultsData([]);
          setHasMore(false);
          setTotalKols(0);
          if (reset) {
            setOffset(0);
            offsetRef.current = 0;
          }
          return;
        }

        // Handle results - replace if reset, append if loading more
        if (reset) {
          setResultsData(responseData.data.results);
          const newOffset = PAGE_SIZE;
          setOffset(newOffset);
          offsetRef.current = newOffset;
          onResultsUpdate(responseData.data.results);
        } else {
          // For pagination, we'll use functional updates to avoid dependency on resultsData
          setResultsData((prevResults) => {
            // Deduplicate results based on user_x_handle
            const newResults = responseData.data.results.filter(
              (newResult) =>
                !prevResults.some(
                  (existingResult) =>
                    existingResult.user_x_handle === newResult.user_x_handle,
                ),
            );
            const updatedResults = [...prevResults, ...newResults];
            onResultsUpdate(updatedResults);
            return updatedResults;
          });
          setOffset((prev) => {
            const newOffset = prev + PAGE_SIZE;
            offsetRef.current = newOffset;
            return newOffset;
          });
        }

        setHasMore(responseData.data.pagination.has_more);
        setTotalKols(responseData.data.pagination.total);

        console.log(
          "fetchQuestResults completed successfully. New offset:",
          reset ? PAGE_SIZE : currentOffset + PAGE_SIZE,
          "Has more:",
          responseData.data.pagination.has_more,
        );
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to fetch results data";
        setError(errorMessage);
        toast({
          title: "Error",
          description: errorMessage,
          variant: "destructive",
        });
      } finally {
        setLoading(false);
        setApiCallInProgress(false);
      }
    },
    [
      questId,
      statusFilter,
      paymentFilter,
      sortConfig.key,
      sortConfig.direction,
      onResultsUpdate,
      toast,
    ],
  );

  // Effect to fetch data when filters or sort change
  useEffect(() => {
    // Reset and fetch when filters or sort change
    setOffset(0);
    offsetRef.current = 0;
    setResultsData([]);
    setHasMore(true);
    fetchQuestResults(true);
  }, [
    statusFilter,
    paymentFilter,
    sortConfig.key,
    sortConfig.direction,
    fetchQuestResults,
  ]);

  // Separate effect for intersection observer
  useEffect(() => {
    // Don't set up observer if we're loading, have no more data, or API call is in progress
    if (loading || !hasMore || apiCallInProgress || resultsData.length === 0) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        // Only trigger if the element is intersecting AND we're not already loading
        if (first.isIntersecting && !apiCallInProgress && hasMore) {
          console.log("Intersection observer triggered - loading more results");
          fetchQuestResults(false);
        }
      },
      {
        threshold: 0.1,
        rootMargin: "100px", // Only trigger when within 100px of the element
      },
    );

    const currentRef = loadMoreRef.current;
    if (currentRef) {
      observer.observe(currentRef);
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef);
      }
      observer.disconnect();
    };
  }, [
    loading,
    hasMore,
    apiCallInProgress,
    resultsData.length,
    fetchQuestResults,
  ]);

  const handleRetry = () => {
    setOffset(0);
    offsetRef.current = 0;
    setError(null);
    setLoading(true);
    setApiCallInProgress(false);
    setResultsData([]);
    setHasMore(true);
    fetchQuestResults(true);
  };

  const [columnFilters, setColumnFilters] = useState<Ttable.ColumnFiltersState>([]);
  const { columns: resultsColumns } = useMemo(
    () =>
      createResultColumns({
        tasks: quest.tasks ?? [],
        toggleRowExpansion,
      }),
    [quest.tasks, toggleRowExpansion],
  );

  // Map our custom sortConfig to table sorting state
  const tableSorting: Ttable.SortingState = useMemo(() => {
    if (!sortConfig.key) return [];
    return [
      {
        id: sortConfig.key,
        desc: sortConfig.direction === "desc",
      },
    ];
  }, [sortConfig.key, sortConfig.direction]);

  const table = useReactTable({
    columns: resultsColumns,
    data: resultsData,
    getSortedRowModel: getSortedRowModel(),
    manualSorting: true,
    manualFiltering: true,
    state: {
      sorting: tableSorting,
      columnFilters,
    },
    onColumnFiltersChange: setColumnFilters,
    onSortingChange: (updater) => {
      const newSorting =
        typeof updater === "function" ? updater(tableSorting) : updater;
      const sortState = newSorting[0];
      if (sortState) {
        // Determine direction: if same column, toggle; otherwise default to asc
        let direction: "asc" | "desc" = "asc";
        if (sortConfig.key === sortState.id) {
          // Toggle direction
          direction = sortConfig.direction === "asc" ? "desc" : "asc";
        } else {
          // New column, start with asc
          direction = sortState.desc ? "desc" : "asc";
        }
        setSortConfig({
          key: sortState.id,
          direction,
        });
      } else {
        // If sorting is cleared, reset to default
        setSortConfig({
          key: "tokens_earned",
          direction: "desc",
        });
      }
    },
  });

  // Task status filter options
  const taskStatusOptions: DropdownOption[] = useMemo(
    () => [
      {
        value: "all",
        label: "All",
        selectedLabel: `All (${totalKols || resultsData.length})`,
      },
      {
        value: "completed",
        label: "Completed",
        selectedLabel: `Completed${statusFilter === "completed" ? ` (${totalKols})` : ""
          }`,
      },
      {
        value: "under_review",
        label: "Under Review",
        selectedLabel: `Under Review${statusFilter === "under_review" ? ` (${totalKols})` : ""
          }`,
      },
      {
        value: "todo",
        label: "Todo",
        selectedLabel: `Todo${statusFilter === "todo" ? ` (${totalKols})` : ""
          }`,
      },
    ],
    [totalKols, resultsData.length, statusFilter],
  );

  // Payment status filter options
  const paymentStatusOptions: DropdownOption[] = useMemo(
    () => [
      {
        value: "all",
        label: "All Payments",
        selectedLabel: `All Payments (${totalKols || resultsData.length})`,
      },
      {
        value: "paid",
        label: "Paid",
        selectedLabel: `Paid${paymentFilter === "paid" ? ` (${totalKols})` : ""
          }`,
      },
      {
        value: "unpaid",
        label: "Unpaid",
        selectedLabel: `Unpaid${paymentFilter === "unpaid" ? ` (${totalKols})` : ""
          }`,
      },
    ],
    [totalKols, resultsData.length, paymentFilter],
  );

  /* TODO: Remove after demo */
  if (1) {
    return (
      <div className="table-region-fill flex min-h-0 flex-1 flex-col">
        {/* TODO: Remove after demo */}
        {(false as boolean) && <Table2.ActionBar table={table} />}

        {/* Filter Dropdowns */}
        <div className="mb-6 hidden shrink-0 items-center justify-between gap-2 md:flex">
          <div className="flex items-center gap-2">
            <Dropdown
              value={statusFilter}
              onValueChange={(value) =>
                setStatusFilter(
                  value as "completed" | "under_review" | "todo" | "all",
                )
              }
              options={taskStatusOptions}
              placeholder="Task Status"
              icon={ListFilterIcon}
              className="w-[125px]"
            />
            <Dropdown
              value={paymentFilter}
              onValueChange={(value) =>
                setPaymentFilter(value as "all" | "paid" | "unpaid")
              }
              options={paymentStatusOptions}
              placeholder="Payment Status"
              icon={DollarSign}
              className="w-[125px]"
            />
            <GlobalFiltersPopover table={table as Ttable.Table<unknown>} />
            <AppliedFilterRow table={table as Ttable.Table<unknown>} />
          </div>

          {/* X Search Link Button */}
          {generateXSearchUrl() && (
            <button
              onClick={() => {
                const searchUrl = generateXSearchUrl();
                if (searchUrl) {
                  window.open(searchUrl, "_blank");
                }
              }}
              className="px-3 py-1.5 rounded-md flex items-center gap-2 text-sm font-medium transition-colors bg-blue-bg text-primary-text border border-primary-border hover:bg-blue-bg"
              title="View on 𝕏 (Twitter)"
            >
              <ExternalLink className="w-4 h-4" />
              <span>View on 𝕏</span>
            </button>
          )}
        </div>

        <div className="min-h-0 flex-1">
          <Table2.Container
            table={table}
            spacer={false}
            expandedRows={Array.from(expandedRows)}
            className="table-viewport-scroll h-full"
            headerCellClassName="bg-secondary-bg"
            rowClassName="hover:bg-subtle-bg"
            bodyCellClassName="overflow-hidden"
            onRowClick={(_, row) => {
              toggleRowExpansion(row.id);
            }}
            renderExpandedRow={({ data }) => (
              <ExpandedRow data={data} quest={quest} />
            )}
            defaultColumnTemplate={[
              `auto 2fr 1fr 1fr `,
              " 94px ".repeat(quest.tasks?.length ?? 0),
              ` 94px 1fr`,
            ].join(" ")}
          >
            <li className="col-span-full">
              {loading ? null : hasMore ? (
                <div
                  ref={loadMoreRef}
                  className="flex w-full justify-center py-8"
                >
                  {apiCallInProgress ? (
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-primary-text" />
                      <span className="text-primary-text text-sm">
                        Loading more...
                      </span>
                    </div>
                  ) : (
                    <div className="text-secondary-text text-sm">
                      Scroll to load more results
                    </div>
                  )}
                </div>
              ) : resultsData.length === 0 ? (
                <p className="pt-6 pb-10 text-center text-primary-text text-xs">
                  No results found.
                </p>
              ) : null}
            </li>
          </Table2.Container>
        </div>
      </div>
    );
  }

  if (loading && offset === 0) {
    return (
      <div className="p-4 space-y-6">
        <div className="flex items-center justify-center gap-2 py-8">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-border"></div>
          <p className="text-primary-text opacity-70">
            Loading results data...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4">
        <div className="bg-gradient-to-br from-red-500 to-red-500 rounded-lg p-6 border border-red-500">
          <div className="flex flex-col items-center justify-center text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-red flex items-center justify-center">
              <svg
                className="w-6 h-6 text-red"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-medium text-primary-text mb-2">
                Failed to Load Results Data
              </h3>
              <p className="text-sm text-secondary-text mb-4">{error}</p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  onClick={handleRetry}
                  className="px-4 py-2 rounded-lg bg-accent-brand text-black font-medium hover:bg-accent-brand transition-colors flex items-center gap-2"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                  Try Again
                </button>
                <button
                  onClick={() => window.location.reload()}
                  className="px-4 py-2 rounded-lg bg-secondary-bg text-primary-text font-medium hover:bg-secondary-bg transition-colors"
                >
                  Refresh Page
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
}
