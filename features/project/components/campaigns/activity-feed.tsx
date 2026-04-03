"use client";

import { Card } from "@/components/ui/card";
import { ActivityFeedEntry } from "../../types";
import { MessageSquare, Trophy, TrendingUp, Calendar } from "@/components/icons";
import { formatDistanceToNow } from "date-fns";
import Image from "next/image";

interface ActivityFeedProps {
  activities: ActivityFeedEntry[];
}

const activityIcons = {
  post: MessageSquare,
  reward: Trophy,
  milestone: TrendingUp,
  campaign: Calendar,
};

const activityColors = {
  post: "text-blue",
  reward: "text-green",
  milestone: "text-yellow",
  campaign: "text-purple-500",
};

export function ActivityFeed({ activities }: ActivityFeedProps) {
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-primary-text">Activity Feed</h3>
      <div className="relative">
        {/* Timeline connector */}
        <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-neutral-border" />

        <div className="space-y-4">
          {activities.map((activity, index) => {
            const Icon = activityIcons[activity.type];
            const iconColor = activityColors[activity.type];

            return (
              <div
                key={activity.id}
                className="relative flex gap-4 animate-scale-in"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                {/* Timeline dot */}
                <div className="relative z-10 flex-shrink-0">
                  <div className={`w-12 h-12 rounded-full ${iconColor} bg-secondary-bg/50 flex items-center justify-center border-2 border-neutral-border`}>
                    <Icon className={`w-5 h-5 ${iconColor}`} />
                  </div>
                </div>

                {/* Activity card */}
                <Card className="flex-1 bg-secondary-bg border-neutral-border hover:scale-[1.01] transition-all duration-200">
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3 flex-1">
                        <div className="relative w-10 h-10 rounded-full overflow-hidden bg-secondary-bg">
                          <Image
                            src={activity.user_image}
                            alt={activity.user_name}
                            fill
                            className="object-cover"
                            unoptimized
                          />
                        </div>
                        <div className="flex-1">
                          <div className="text-sm font-medium text-primary-text">
                            {activity.user_name}
                          </div>
                          <div className="text-xs text-secondary-text">
                            @{activity.user_handle}
                          </div>
                          <div className="text-sm text-primary-text mt-1">
                            {activity.description}
                          </div>
                          {activity.metadata && (
                            <div className="mt-2 space-y-1">
                              {activity.metadata.reward_amount && (
                                <div className="text-xs text-green font-medium">
                                  {activity.metadata.reward_amount}
                                </div>
                              )}
                              {activity.metadata.engagement_count && (
                                <div className="text-xs text-secondary-text">
                                  {activity.metadata.engagement_count.toLocaleString()} engagements
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="text-xs text-tertiary-text whitespace-nowrap">
                        {formatDistanceToNow(new Date(activity.timestamp), {
                          addSuffix: true,
                        })}
                      </div>
                    </div>
                  </div>
                </Card>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

