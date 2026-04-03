"use client";

import { Plus } from "@/components/icons";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { PageHeader, PageHeaderIconChip } from "@/components/ui/page-header";
import { CampaignLibraryCard } from "@/features/campaign/components/campaign-library-card";
import { questTemplates } from "@/lib/questTemplates";

export function StrategiesLanding({
  onStartNewQuest,
  onSelectTemplate,
}: {
  onStartNewQuest: () => void;
  onSelectTemplate?: (templateId: string) => void;
}) {
  const isMobile = useIsMobile();

  const formatTaskType = (taskType: string): string => {
    const typeMap: Record<string, string> = {
      follow: "Follow",
      retweet: "Retweet",
      tweet: "Tweet",
      reply: "Reply",
      quote_tweet: "Quote Tweet",
    };
    return (
      typeMap[taskType] ||
      taskType.charAt(0).toUpperCase() + taskType.slice(1).replace(/_/g, " ")
    );
  };

  const calculateDuration = (startDate: string, endDate: string): number => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  return (
    <div>
      <div className="relative z-10">
        <PageHeader
          title={
            <span className="flex items-center gap-2.5">
              <PageHeaderIconChip iconSrc="/icons/dopamyn-sidebar-13.svg" className="bg-muted text-red" />
              Campaign Strategies
            </span>
          }
          titleClassName="text-2xl leading-8 font-normal"
          size="md"
          className="mb-8"
          reserveDescriptionSpace={false}
          action={
            <Button variant="secondary" size="sm" onClick={onStartNewQuest}>
              <span>{isMobile ? "Create" : "Create Campaign"}</span>
              <Plus className="w-4 h-4" />
            </Button>
          }
        />

        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {questTemplates.map((template) => {
              const taskTypes =
                template.data.tasks?.map((t) => t.task_type) || [];
              const formattedTaskTypes = taskTypes.map(formatTaskType);
              const rewardPool = template.data.reward_pool || 0;
              const usersToReward = template.data.total_users_to_reward || 0;
              const blockchain = template.data.blockchain || "";
              const isRaffle = template.data.is_raffle || false;
              const rewardSystem = isRaffle
                ? "Raffle"
                : template.data.reward_system === "custom"
                ? "Targeted"
                : "First Come";

              const minRequirements: string[] = [];
              if (
                template.data.min_followers !== undefined &&
                template.data.min_followers > 0
              ) {
                minRequirements.push(
                  `${template.data.min_followers}+ followers`
                );
              }
              if (
                template.data.min_smart_followers !== undefined &&
                template.data.min_smart_followers > 0
              ) {
                minRequirements.push(
                  `${template.data.min_smart_followers}+ smart followers`
                );
              }
              if (template.data.is_smart_account) {
                minRequirements.push("Smart account");
              }
              if (template.data.is_verified_account) {
                minRequirements.push("Verified");
              }

              const duration =
                template.data.start_date && template.data.end_date
                  ? calculateDuration(
                      template.data.start_date,
                      template.data.end_date
                    )
                  : 0;

              return (
                <CampaignLibraryCard
                  key={template.id}
                  title={template.name}
                  description={template.description}
                  rewardPool={rewardPool}
                  winners={usersToReward}
                  rewardSystem={rewardSystem}
                  topBadgeLabel={
                    duration > 0
                      ? `Duration ${duration} day${duration !== 1 ? "s" : ""}`
                      : "Duration flexible"
                  }
                  taskCount={formattedTaskTypes.length}
                  taskSummary={
                    formattedTaskTypes.length > 0
                      ? formattedTaskTypes.join(" • ")
                      : "No tasks configured yet"
                  }
                  chain={blockchain}
                  requirements={minRequirements}
                  footerLabel={
                    blockchain
                      ? `Built for ${blockchain.charAt(0).toUpperCase()}${blockchain.slice(1)}`
                      : undefined
                  }
                  compactTitleSpacing
                  stackedDetails
                  onClick={() => onSelectTemplate?.(template.id)}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
