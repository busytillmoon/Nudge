"use client";

import { Card } from "@/components/ui/card";
import { TopTweet } from "../../types";
import { formatNumber } from "@/lib/utils";
import { Heart, Repeat2, Eye, ExternalLink } from "@/components/icons";
import Image from "next/image";
import Link from "next/link";

interface TopTweetsListProps {
  tweets: TopTweet[];
}

export function TopTweetsList({ tweets }: TopTweetsListProps) {
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-primary-text">Top Tweets</h3>
      <div className="grid gap-4">
        {tweets.map((tweet, index) => (
          <Card
            key={tweet.tweet_id}
            className="bg-secondary-bg border-neutral-border hover:scale-[1.02] hover:shadow-lg transition-all duration-200 animate-scale-in"
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <div className="p-4 space-y-3">
              {/* Author Info */}
              <div className="flex items-center gap-3">
                <div className="relative w-10 h-10 rounded-full overflow-hidden bg-secondary-bg">
                  <Image
                    src={tweet.author_image}
                    alt={tweet.author_name}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-medium text-primary-text">
                    {tweet.author_name}
                  </div>
                  <div className="text-xs text-secondary-text">
                    @{tweet.author_handle}
                  </div>
                </div>
                <Link
                  href={`https://x.com/${tweet.author_handle}/status/${tweet.tweet_id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-tertiary-text hover:text-primary-text transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                </Link>
              </div>

              {/* Tweet Content */}
              <p className="text-sm text-primary-text leading-relaxed">
                {tweet.content}
              </p>

              {/* Engagement Metrics */}
              <div className="flex items-center gap-4 pt-2 border-t border-neutral-border">
                <div className="flex items-center gap-1.5 text-sm text-secondary-text">
                  <Heart className="w-4 h-4" />
                  <span className="font-medium">{formatNumber(tweet.like_count)}</span>
                </div>
                <div className="flex items-center gap-1.5 text-sm text-secondary-text">
                  <Repeat2 className="w-4 h-4" />
                  <span className="font-medium">{formatNumber(tweet.retweet_count)}</span>
                </div>
                <div className="flex items-center gap-1.5 text-sm text-secondary-text">
                  <Eye className="w-4 h-4" />
                  <span className="font-medium">{formatNumber(tweet.view_count)}</span>
                </div>
                <div className="ml-auto text-xs text-tertiary-text">
                  {new Date(tweet.created_at).toLocaleDateString()}
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

