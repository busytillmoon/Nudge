"use client";

import { useState, useEffect } from "react";
import { Plus, Trash2 } from "@/components/icons";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { PageHeader, PageHeaderIconChip } from "@/components/ui/page-header";
import { CampaignLibraryCard } from "@/features/campaign/components/campaign-library-card";
import {
  getDraftsSortedByDate,
  formatTimeAgo,
  deleteDraft,
  clearAllDrafts,
  QuestDraft,
} from "@/lib/draftManager";

export function DraftsLanding({
  onStartNewQuest,
  onSelectDraft,
  onDeleteDraft,
}: {
  onStartNewQuest: () => void;
  onSelectDraft?: (draftId: string) => void;
  onDeleteDraft?: (draftId: string) => void;
}) {
  const isMobile = useIsMobile();
  const [drafts, setDrafts] = useState<QuestDraft[]>([]);
  const [selectedDraftId, setSelectedDraftId] = useState<string | null>(null);
  const [showDeleteAllDialog, setShowDeleteAllDialog] = useState(false);

  useEffect(() => {
    const loadDrafts = () => {
      const sortedDrafts = getDraftsSortedByDate();
      setDrafts(sortedDrafts);
      setSelectedDraftId((currentSelectedDraftId) =>
        currentSelectedDraftId || sortedDrafts[0]?.draftId || null
      );
    };

    loadDrafts();

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "questDrafts") {
        loadDrafts();
      }
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  const handleDeleteDraft = (draftId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteDraft(draftId);
    setDrafts(getDraftsSortedByDate());
    if (selectedDraftId === draftId) {
      const remainingDrafts = getDraftsSortedByDate();
      setSelectedDraftId(remainingDrafts[0]?.draftId || null);
    }
    onDeleteDraft?.(draftId);
  };

  const handleDeleteAllDrafts = () => {
    clearAllDrafts();
    setDrafts([]);
    setSelectedDraftId(null);
    setShowDeleteAllDialog(false);
  };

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

  return (
    <div>
      <div className="relative z-10">
        <PageHeader
          title={
            <span className="flex items-center gap-2.5">
              <PageHeaderIconChip iconSrc="/icons/dopamyn-sidebar-02.svg" className="bg-muted text-red" />
              Saved Drafts
            </span>
          }
          titleClassName="text-2xl leading-8 font-normal"
          size="md"
          className="mb-8"
          reserveDescriptionSpace={false}
          action={
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowDeleteAllDialog(true)}
                disabled={drafts.length === 0}
                className="text-red hover:text-red"
              >
                <span>{isMobile ? "Clear" : "Delete All Drafts"}</span>
                <Trash2 className="w-4 h-4" />
              </Button>
              <Button variant="secondary" size="sm" onClick={onStartNewQuest}>
                <span>{isMobile ? "Create" : "Create Campaign"}</span>
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          }
        />

        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {drafts.length === 0 ? (
              <div className="col-span-full flex min-h-[50vh] flex-col items-center justify-center text-center">
                <p className="text-tertiary-text mb-4">No saved drafts yet</p>
                <p className="text-sm text-disabled-text">
                  Start creating a campaign to save your progress
                  automatically
                </p>
              </div>
            ) : (
              drafts.map((draft) => {
                const taskTypes =
                  draft.formData.tasks?.map((t) => t.task_type) || [];
                const formattedTaskTypes = taskTypes.map(formatTaskType);
                const rewardPool = draft.formData.reward_pool || 0;
                const usersToReward =
                  draft.formData.total_users_to_reward || 0;
                const blockchain = draft.formData.blockchain || "";
                const isRaffle =
                  draft.formData.is_raffle ||
                  draft.formData.reward_system === "raffle";
                const rewardSystem = isRaffle
                  ? "Raffle"
                  : draft.formData.reward_system === "custom"
                  ? "Targeted"
                  : "First Come";

                return (
                  <CampaignLibraryCard
                    key={draft.draftId}
                    onClick={() => {
                      setSelectedDraftId(draft.draftId);
                      onSelectDraft?.(draft.draftId);
                    }}
                    title={draft.title || "Untitled Campaign"}
                    rewardPool={rewardPool}
                    winners={usersToReward}
                    rewardSystem={rewardSystem}
                    topBadgeLabel="Saved draft"
                    taskCount={formattedTaskTypes.length}
                    taskSummary={
                      formattedTaskTypes.length === 0
                        ? "No tasks configured yet"
                        : formattedTaskTypes.join(" • ")
                    }
                    chain={blockchain}
                    footerLabel={`Last edited ${formatTimeAgo(draft.lastUpdated)}`}
                    action={{
                      label: "Delete draft",
                      onClick: (event) =>
                        handleDeleteDraft(draft.draftId, event),
                      icon: <Trash2 className="h-4 w-4" />,
                    }}
                  />
                );
              })
            )}
          </div>
        </div>
      </div>

      <AlertDialog
        open={showDeleteAllDialog}
        onOpenChange={setShowDeleteAllDialog}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete all drafts?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove all saved campaign drafts. These
              drafts cannot be recovered.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteAllDrafts}>
              Delete all
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
