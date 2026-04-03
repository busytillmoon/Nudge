"use client";

import { Quest } from "@/lib/types";
import { AILogEntry, ActivityFeedEntry } from "../../types";
import { AIAgentLogs } from "./ai-agent-logs";
import { ActivityFeed } from "./activity-feed";
import { QuestsGrid } from "@/features/campaign/components/quests-grid";
import { useUser } from "@/lib/auth/context/user-context";
import { useTwitterDatabaseSync } from "@/hooks/useTwitterDatabaseSync";

interface CampaignsTabProps {
  campaigns: Quest[];
  aiLogs: AILogEntry[];
  activityFeed: ActivityFeedEntry[];
}

export function CampaignsTab({
  campaigns,
  aiLogs,
  activityFeed,
}: CampaignsTabProps) {
  const { user } = useUser();
  const { login, isProcessing } = useTwitterDatabaseSync();

  return (
    <div className="space-y-8">
      {/* Active Campaigns */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-primary-text">
          Active Campaigns
        </h3>
        {campaigns.length > 0 ? (
          <QuestsGrid
            quests={campaigns}
            loading={false}
            user={user}
            isUserEligible={() => true}
            getEligibilityReason={() => null}
            openTaskModal={() => {}}
            hasUnderReviewTask={() => false}
            verifyingQuestId={null}
            login={login}
            isProcessing={isProcessing}
            openingTaskModalQuestId={null}
            hasMore={false}
            onLoadMore={() => {}}
            handleSort={() => {}}
            getSortIcon={() => null}
          />
        ) : (
          <div className="text-center py-12 text-secondary-text">
            <p>No active campaigns</p>
          </div>
        )}
      </div>

      {/* AI Agent Logs */}
      <AIAgentLogs logs={aiLogs} />

      {/* Activity Feed */}
      <ActivityFeed activities={activityFeed} />
    </div>
  );
}
