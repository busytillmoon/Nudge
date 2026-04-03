"use client";

import { useMemo } from "react";
import { useMyPosts } from "../api/index";
import { useTwitterDatabaseSync } from "@/hooks/useTwitterDatabaseSync";
import {
  Loader2,
  BarChart2,
  Heart,
  MessageSquare,
  Repeat2,
  ExternalLink,
  Sparkles,
} from "@/components/icons";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Link from "next/link";
import { format } from "date-fns";
import { createColumnHelper } from "@/features/table/utils";
import { useReactTable } from "@/features/table/hook";
import * as Table from "@/features/table/table";
import { PopupContent } from "@/features/table/cell";
import type { UserTweet } from "../types";
import { formatCompactNumber } from "@/features/competitors/utils";

function formatNumber(num: number): string {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + "M";
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + "K";
  }
  return num.toString();
}

// Column builder
const tweetColumnBuilder = createColumnHelper<UserTweet>();

// Create a function that builds columns with profile data
function createTweetColumns(profileImage: string | null, displayName: string | null, handle: string | null) {
  return tweetColumnBuilder.build([
    tweetColumnBuilder.accessorFn((row) => row.body, {
      id: "content",
      label: "Content",
      enableHiding: false,
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          Content
        </span>
      ),
      cell: (props) => {
        const tweet = props.row.original;

        return (
          <div className="flex items-center gap-2 min-w-0">
            <Avatar className="h-4 w-4 shrink-0 rounded-full bg-muted">
              <AvatarImage src={profileImage || undefined} alt={displayName || undefined} />
              <AvatarFallback className="rounded-full bg-muted text-primary-text text-2xs font-medium">
                {displayName?.charAt(0).toUpperCase() || "U"}
              </AvatarFallback>
            </Avatar>
            {/* Tweet body - truncated with hover tooltip */}
            {tweet.body ? (
              <PopupContent popup={tweet.body}>
                <p className="text-xs text-primary-text leading-snug break-words line-clamp-1 flex-1 min-w-0">
                  {tweet.body.length > 100
                    ? `${tweet.body.slice(0, 100)}...`
                    : tweet.body}
                </p>
              </PopupContent>
            ) : (
              <p className="text-xs text-tertiary-text flex-1 min-w-0">
                No content
              </p>
            )}
          </div>
        );
      },
    }),
    tweetColumnBuilder.accessorFn((row) => row.view_count, {
      id: "impressions",
      label: "Impressions",
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <BarChart2 className="size-[12px]" />
          Impressions
        </span>
      ),
      cell: (props) => {
        const impressions = props.getValue();
        const formatted = String(new Intl.NumberFormat("en").format(impressions));
        return (
          <PopupContent popup={formatted}>
            {formatCompactNumber(impressions)}
          </PopupContent>
        );
      },
    }),
    tweetColumnBuilder.accessorFn((row) => row.like_count, {
      id: "likes",
      label: "Likes",
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <Heart className="size-[12px]" />
          Likes
        </span>
      ),
      cell: (props) => {
        const likes = props.getValue();
        const formatted = String(new Intl.NumberFormat("en").format(likes));
        return (
          <PopupContent popup={formatted}>
            {formatCompactNumber(likes)}
          </PopupContent>
        );
      },
    }),
    tweetColumnBuilder.accessorFn((row) => row.reply_count, {
      id: "replies",
      label: "Replies",
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <MessageSquare className="size-[12px]" />
          Replies
        </span>
      ),
      cell: (props) => {
        const replies = props.getValue();
        const formatted = String(new Intl.NumberFormat("en").format(replies));
        return (
          <PopupContent popup={formatted}>
            {formatCompactNumber(replies)}
          </PopupContent>
        );
      },
    }),
    tweetColumnBuilder.accessorFn((row) => row.retweet_count, {
      id: "reposts",
      label: "Reposts",
      header: () => (
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <Repeat2 className="size-[12px]" />
          Reposts
        </span>
      ),
      cell: (props) => {
        const reposts = props.getValue();
        const formatted = String(new Intl.NumberFormat("en").format(reposts));
        return (
          <PopupContent popup={formatted}>
            {formatCompactNumber(reposts)}
          </PopupContent>
        );
      },
    }),
  ]);
}

export function MyPostsTab() {
  const { data, isLoading, error } = useMyPosts();
  const { getProfileImage, getDisplayName, getTwitterHandle } = useTwitterDatabaseSync();
  const profileImage = getProfileImage();
  const displayName = getDisplayName();
  const handle = getTwitterHandle();

  const tweets = useMemo(() => {
    return data?.tweets || [];
  }, [data]);

  const columns = useMemo(() => {
    const { columns: tweetColumns } = createTweetColumns(profileImage, displayName, handle);
    return tweetColumns;
  }, [profileImage, displayName, handle]);

  const table = useReactTable({
    columns,
    data: tweets,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-secondary-text" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-red text-sm">Failed to load tweets. Please try again.</p>
      </div>
    );
  }

  if (!data || !data.tweets || data.tweets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <p className="text-secondary-text text-sm mb-2">No tweets found</p>
        <p className="text-tertiary-text text-xs">Your recent tweets will appear here</p>
      </div>
    );
  }

  return (
    <Table.Container
      isLoading={false}
      error={undefined}
      className="max-h-[calc(100vh-320px)]"
      defaultColumnTemplate="minmax(300px, 2fr) 120px 100px 100px 100px"
      table={table}
    >
      {tweets.length === 0 && (
        <li className="col-span-full pt-24 flex items-center justify-center text-xs text-tertiary-text">
          No tweets found
        </li>
      )}
    </Table.Container>
  );
}
