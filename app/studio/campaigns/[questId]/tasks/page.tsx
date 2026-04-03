"use client";

import { AddTaskModal } from "@/features/campaign/create/components/add-task-modal";
import { Button } from "@/components/ui/button";
import { QuestDetails, QuestTask } from "@/lib/types";
import { Loader2, Pencil, Trash2 } from "@/components/icons";
import { useRouter } from "next/navigation";
import { use, useCallback, useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useUser } from "@/lib/auth/context/user-context";
import { fetchQuestDetails } from "@/features/campaign/api";
import { QuestNotFound } from "@/features/campaign/components/campaign-not-found";
import { getDynamicMinRewardPerUser } from "@/features/campaign/helpers";
import { ERROR_BRIEF_MIN_REWARD_PER_WINNER } from "@/features/campaign/domain";
import { MIN_REWARD_PER_TASK } from "@/lib/constants";
import { TTask } from "@/features/task/domain";
import { addTaskMutation } from "@/features/task/api";
import { Task } from "@/features/task/components/task";

export default function EditTasksPage({
  params,
}: {
  params: Promise<{ questId: string }>;
}) {
  const { questId: shareableId } = use(params);
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useUser();
  const [quest, setQuest] = useState<QuestDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tasks, setTasks] = useState<TTask[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTaskIndex, setEditingTaskIndex] = useState<number | null>(null);

  // Helper function to check if quest has started
  const hasQuestStarted = (startDate?: string) => {
    if (!startDate) return false;
    const offset = new Date().getTimezoneOffset();
    const now = new Date().getTime() + offset * 60 * 1000;
    const start = new Date(startDate).getTime();
    return now >= start;
  };

  // Check if user is creator or admin
  const canEdit =
    quest && (quest.creator_x_handle === user?.x_handle || user?.is_admin);

  // Check if campaign has started - if so, editing is not allowed
  const campaignStarted = quest ? hasQuestStarted(quest.start_date) : false;

  useEffect(() => {
    const fetchQuest = async () => {
      setLoading(true);
      try {
        const questData = await fetchQuestDetails(shareableId);
        setQuest(questData);
        if (questData?.tasks) {
          setTasks([...(questData.tasks as unknown as TTask[])]);
        }
      } catch (error) {
        console.error("Failed to fetch quest:", error);
        toast({
          title: "Error",
          description: "Failed to load quest details",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchQuest();
  }, [shareableId, toast]);

  // Redirect if user doesn't have permission or campaign has started
  useEffect(() => {
    if (!loading && quest) {
      if (!canEdit) {
        toast({
          title: "Access Denied",
          description:
            "You don't have permission to edit this campaign's tasks",
          variant: "destructive",
        });
        router.push(`/studio/campaigns/${shareableId}`);
      } else if (campaignStarted) {
        toast({
          title: "Cannot Edit",
          description: "Tasks cannot be edited after the campaign has started",
          variant: "destructive",
        });
        router.push(`/studio/campaigns/${shareableId}`);
      }
    }
  }, [loading, quest, canEdit, campaignStarted, router, shareableId, toast]);

  // Validation function to check if adding a task would violate reward constraints
  const validateCanAddTask = useCallback(
    (currentTasks: QuestTask[]) => {
      if (!quest) return { canAdd: true, error: null };

      const taskCount = currentTasks.length + 1; // +1 for the task being added
      const minPerUser = getDynamicMinRewardPerUser(taskCount);

      // For first_come: check reward per winner
      if (
        quest.reward_system === "first_come" &&
        quest.reward_pool > 0 &&
        quest.total_users_to_reward > 0
      ) {
        const rewardPerWinner = quest.reward_pool / quest.total_users_to_reward;
        // Strict validation: reward per winner must be at least MIN_REWARD_PER_TASK * taskCount
        // This ensures each task gets at least $0.1 (or whatever MIN_REWARD_PER_TASK is)
        const minRequiredForTasks = MIN_REWARD_PER_TASK * taskCount;
        if (rewardPerWinner < minRequiredForTasks) {
          return {
            canAdd: false,
            error: `Cannot add more tasks. Reward per user ($${rewardPerWinner.toFixed(
              2,
            )}) is insufficient. Each task requires at least $${MIN_REWARD_PER_TASK.toFixed(
              2,
            )} per user. With ${taskCount} task${
              taskCount > 1 ? "s" : ""
            }, you need at least $${minRequiredForTasks.toFixed(2)} per user.`,
          };
        }
        // Also check the dynamic minimum
        if (rewardPerWinner < minPerUser) {
          return {
            canAdd: false,
            error: ERROR_BRIEF_MIN_REWARD_PER_WINNER([
              ...currentTasks,
              {} as QuestTask,
            ]),
          };
        }
      }

      // For raffle: check reward per winner
      if (
        quest.is_raffle &&
        quest.reward_pool > 0 &&
        quest.total_users_to_reward > 0
      ) {
        const rewardPerWinner = quest.reward_pool / quest.total_users_to_reward;
        const minRequiredForTasks = MIN_REWARD_PER_TASK * taskCount;
        if (rewardPerWinner < minRequiredForTasks) {
          return {
            canAdd: false,
            error: `Cannot add more tasks. Reward per user ($${rewardPerWinner.toFixed(
              2,
            )}) is insufficient. Each task requires at least $${MIN_REWARD_PER_TASK.toFixed(
              2,
            )} per user. With ${taskCount} task${
              taskCount > 1 ? "s" : ""
            }, you need at least $${minRequiredForTasks.toFixed(2)} per user.`,
          };
        }
        if (rewardPerWinner < minPerUser) {
          return {
            canAdd: false,
            error: ERROR_BRIEF_MIN_REWARD_PER_WINNER([
              ...currentTasks,
              {} as QuestTask,
            ]),
          };
        }
      }

      // For custom: check each KOL's amount
      if (quest.reward_system === "custom" && (quest as any).kol_list_data) {
        const kolListData = (quest as any).kol_list_data;
        const minRequiredForTasks = MIN_REWARD_PER_TASK * taskCount;
        const invalidKols = kolListData.filter((kol: any) => {
          const kolAmount = kol.amount || kol.token_amount || 0;
          return kolAmount < minRequiredForTasks || kolAmount < minPerUser;
        });
        if (invalidKols.length > 0) {
          return {
            canAdd: false,
            error: ERROR_BRIEF_MIN_REWARD_PER_WINNER([
              ...currentTasks,
              {} as QuestTask,
            ]),
          };
        }
      }

      return { canAdd: true, error: null };
    },
    [quest],
  );

  const handleAddTask = useCallback(
    (task: any) => {
      // Validate before adding
      const validation = validateCanAddTask(tasks);
      if (!validation.canAdd) {
        // Don't show toast, validation message is shown above button
        return;
      }

      setTasks((prev) => [...prev, task]);
      setIsModalOpen(false);
    },
    [tasks, validateCanAddTask],
  );

  const handleEditTask = useCallback((task: any, index: number) => {
    setTasks((prev) => {
      const updated = [...prev];
      updated[index] = task;
      return updated;
    });
    setIsModalOpen(false);
    setEditingTaskIndex(null);
  }, []);

  const handleRemoveTask = useCallback((index: number) => {
    setTasks((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handleSave = useCallback(async () => {
    if (!quest) return;

    // Validate minimum reward per task
    const taskCount = tasks.length;
    const minPerUser = getDynamicMinRewardPerUser(taskCount);

    // For first_come: check reward per winner
    if (
      quest.reward_system === "first_come" &&
      quest.reward_pool > 0 &&
      quest.total_users_to_reward > 0
    ) {
      const rewardPerWinner = quest.reward_pool / quest.total_users_to_reward;
      if (rewardPerWinner < minPerUser) {
        toast({
          title: "Validation Error",
          description: ERROR_BRIEF_MIN_REWARD_PER_WINNER(tasks),
          variant: "destructive",
        });
        return;
      }
    }

    // For raffle: check reward per winner (raffle is indicated by is_raffle flag)
    if (
      quest.is_raffle &&
      quest.reward_pool > 0 &&
      quest.total_users_to_reward > 0
    ) {
      const rewardPerWinner = quest.reward_pool / quest.total_users_to_reward;
      if (rewardPerWinner < minPerUser) {
        toast({
          title: "Validation Error",
          description: ERROR_BRIEF_MIN_REWARD_PER_WINNER(tasks),
          variant: "destructive",
        });
        return;
      }
    }

    // For custom: check each KOL's amount
    if (quest.reward_system === "custom" && (quest as any).kol_list_data) {
      const kolListData = (quest as any).kol_list_data;
      const invalidKols = kolListData.filter(
        (kol: any) => (kol.amount || kol.token_amount || 0) < minPerUser,
      );
      if (invalidKols.length > 0) {
        toast({
          title: "Validation Error",
          description: ERROR_BRIEF_MIN_REWARD_PER_WINNER(tasks),
          variant: "destructive",
        });
        return;
      }
    }

    setSaving(true);
    try {
      await addTaskMutation({
        tasks,
        shareableId,
      });

      toast({
        title: "Success",
        description: "Tasks updated successfully",
        variant: "default",
      });

      // Redirect back to quest details
      router.push(`/studio/campaigns/${shareableId}`);
    } catch (error: any) {
      console.error("Failed to save tasks:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to update tasks",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  }, [quest, tasks, router, shareableId, toast]);

  const handleCancel = useCallback(() => {
    router.push(`/studio/campaigns/${shareableId}`);
  }, [router, shareableId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-primary-bg flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-primary-text">
          <Loader2 className="w-6 h-6 animate-spin" />
          <span className="text-lg font-medium">Loading...</span>
        </div>
      </div>
    );
  }

  if (!quest) {
    return <QuestNotFound />;
  }

  if (!canEdit || campaignStarted) {
    return null; // Will redirect in useEffect
  }

  return (
    <div className="min-h-screen bg-primary-bg p-4 sm:p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-primary-text mb-4">
            Edit Tasks - {quest.title}
          </h1>
          <p className="text-sm text-secondary-text">
            Add, edit, or remove tasks for this campaign. Changes will be saved
            when you click &quot;Save Changes&quot;.
          </p>
        </div>

        {/* Tasks List */}
        <div className="space-y-4 mb-6">
          {tasks.length === 0 ? (
            <div className="text-center py-12 border border-subtle-border rounded-lg bg-secondary-bg">
              <p className="text-secondary-text">
                No tasks yet. Add your first task below.
              </p>
            </div>
          ) : (
            tasks.map((task, index) => (
              <div
                key={task.task_id || index}
                className="border border-subtle-border rounded-lg bg-secondary-bg p-4"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xs font-semibold text-tertiary-text bg-tertiary-bg px-2 py-1 rounded">
                        Task {index + 1}
                      </span>
                      <span className="text-xs font-semibold text-primary-text bg-primary-bg px-2 py-1 rounded capitalize">
                        {task.task_type}
                      </span>
                    </div>
                    <Task className="text-sm" task={task} />
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <Button
                      
                      variant="ghost"
                      onClick={() => {
                        setEditingTaskIndex(index);
                        setIsModalOpen(true);
                      }}
                      className="flex items-center gap-1"
                    >
                      <Pencil className="w-4 h-4" />
                      <span className="hidden sm:inline">Edit</span>
                    </Button>
                    <Button
                      
                      variant="ghost"
                      onClick={() => handleRemoveTask(index)}
                      className="flex items-center gap-1 text-red hover:text-red"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span className="hidden sm:inline">Remove</span>
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Add Task Button with Validation */}
        <div className="mb-6">
          {(() => {
            const validation = validateCanAddTask(tasks);
            const canAddMore = validation.canAdd;
            const validationError = validation.error;

            return (
              <div className="space-y-2">
                {validationError && (
                  <div className="text-sm text-red bg-red-bg border border-red rounded-lg p-3">
                    {validationError}
                  </div>
                )}
                <Button
                  onClick={() => {
                    setEditingTaskIndex(null);
                    setIsModalOpen(true);
                  }}
                  size={"sm"}
                  disabled={!canAddMore}
                >
                  Add New Task
                </Button>
              </div>
            );
          })()}
        </div>

        {/* Save/Cancel Buttons */}
        <div className="flex items-center justify-end gap-4 pt-6 border-t border-subtle-border">
          <Button
            variant="outline"
            onClick={handleCancel}
            disabled={saving}
            size={"sm"}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving || tasks.length === 0}
            size={"sm"}
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Changes"
            )}
          </Button>
        </div>

        {/* Add/Edit Task Modal */}
        <AddTaskModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setEditingTaskIndex(null);
          }}
          onAddTask={handleAddTask}
          editingTask={
            editingTaskIndex !== null ? tasks[editingTaskIndex] : undefined
          }
          editingTaskIndex={editingTaskIndex ?? undefined}
          onEditTask={handleEditTask}
        />
      </div>
    </div>
  );
}
