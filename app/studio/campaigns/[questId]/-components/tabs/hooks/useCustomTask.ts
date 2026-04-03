"use client";

import { useState, useCallback } from "react";
import { QuestDetails, QuestTask, UserType } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";
import type { CustomTaskExpectedType } from "@/lib/custom-task-fields";

interface UseCustomTaskParams {
  quest: QuestDetails;
  questId: string;
  user?: UserType | null;
  onQuestUpdate?: () => Promise<void>;
  onTaskStatusUpdate?: (updatedTasks: QuestTask[]) => void;
  setOptimisticUnderReview: React.Dispatch<React.SetStateAction<Set<string>>>;
}

export function useCustomTask({
  quest,
  questId,
  user,
  onQuestUpdate,
  onTaskStatusUpdate,
  setOptimisticUnderReview,
}: UseCustomTaskParams) {
  const { toast } = useToast();
  const [customTaskModalOpen, setCustomTaskModalOpen] = useState<boolean>(false);
  const [selectedCustomTask, setSelectedCustomTask] = useState<QuestTask | null>(null);
  const [isSubmittingCustomTask, setIsSubmittingCustomTask] = useState<boolean>(false);

  const handleCustomTaskSubmit = useCallback(
    async (
      submission: Array<{
        field_id: number;
        expected_type: CustomTaskExpectedType;
        value?: string;
        s3_path?: string;
        file?: File | null;
      }>,
    ) => {
      if (!selectedCustomTask) return;

      try {
        setIsSubmittingCustomTask(true);
        const token = localStorage.getItem("token");
        if (!token) throw new Error("No authentication token found");
        if (!user?.x_handle) throw new Error("User handle not found");

        const normalizeFieldId = (value: unknown, fallback: number) => {
          if (typeof value === "number" && Number.isInteger(value) && value > 0) return value;
          if (typeof value === "string") {
            const numericMatch = value.trim().match(/\d+/);
            if (numericMatch) {
              const parsed = Number.parseInt(numericMatch[0], 10);
              if (Number.isInteger(parsed) && parsed > 0) return parsed;
            }
          }
          return fallback;
        };

        const normalizeSubmissionKey = (value: string) => {
          const normalized = value
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "_")
            .replace(/^_+|_+$/g, "");
          return normalized.length > 0 ? normalized : "field";
        };

        const rawCustomConfigFields = Array.isArray(
          (selectedCustomTask as any)?.task_custom_config?.required_fields,
        )
          ? (selectedCustomTask as any).task_custom_config.required_fields
          : [];
        const rawRequiredFields = Array.isArray(
          (selectedCustomTask as any)?.required_fields,
        )
          ? (selectedCustomTask as any).required_fields
          : [];
        const rawTaskQuestions = Array.isArray(
          (selectedCustomTask as any)?.task_questions,
        )
          ? (selectedCustomTask as any).task_questions
          : [];

        const fieldSource =
          rawCustomConfigFields.length > 0
            ? rawCustomConfigFields
            : rawRequiredFields.length > 0
              ? rawRequiredFields
              : rawTaskQuestions.map((q: any, idx: number) => ({
                  field_id: idx + 1,
                  field_title: q?.question ?? "",
                }));

        const fieldIdToKey = new Map<number, string>();
        const usedKeys = new Set<string>();
        fieldSource.forEach((field: any, index: number) => {
          const fieldId = normalizeFieldId(
            field?.field_id ?? field?.id ?? field?.question_id,
            index + 1,
          );
          const rawTitle =
            typeof field?.field_title === "string"
              ? field.field_title
              : typeof field?.question === "string"
                ? field.question
                : `field_${fieldId}`;
          const baseKey = normalizeSubmissionKey(rawTitle);
          let uniqueKey = baseKey;
          let counter = 2;
          while (usedKeys.has(uniqueKey)) {
            uniqueKey = `${baseKey}_${counter}`;
            counter += 1;
          }
          usedKeys.add(uniqueKey);
          fieldIdToKey.set(fieldId, uniqueKey);
        });

        const submissionPayload = submission.map((field) => {
          if (field.expected_type !== "file_upload") {
            return { field_id: field.field_id, expected_type: field.expected_type, value: field.value };
          }
          const uploadedPath = field.s3_path || field.value;
          if (!uploadedPath) throw new Error("Uploaded file path is missing.");
          return {
            field_id: field.field_id,
            expected_type: field.expected_type,
            value: uploadedPath,
            s3_path: uploadedPath,
          };
        });

        const customTaskSubmissions: Record<string, string> = {};
        submissionPayload.forEach((field) => {
          if (typeof field.value !== "string" || field.value.trim().length === 0) return;
          const key = fieldIdToKey.get(field.field_id) || `field_${field.field_id}`;
          customTaskSubmissions[key] = field.value;
        });

        const verificationResponse = await fetch(
          `/api/verification/task/${encodeURIComponent(selectedCustomTask.task_id)}/verify`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify({
              user_handle: user.x_handle,
              custom_task_submissions: customTaskSubmissions,
            }),
          },
        );

        const verificationData = await verificationResponse.json();
        if (!verificationResponse.ok || verificationData?.success === false) {
          throw new Error(
            verificationData?.error ||
              verificationData?.detail ||
              verificationData?.data?.message ||
              "Unable to verify custom task submission.",
          );
        }

        const verifiedStatus = verificationData?.data?.status || "under_review";
        if (onTaskStatusUpdate) {
          onTaskStatusUpdate([
            { task_id: selectedCustomTask.task_id, status: verifiedStatus } as any,
          ]);
        }

        setOptimisticUnderReview((prev) => {
          const next = new Set(prev);
          if (verifiedStatus === "completed") {
            next.delete(selectedCustomTask.task_id);
          } else {
            next.add(selectedCustomTask.task_id);
          }
          return next;
        });

        toast({
          title: verifiedStatus === "completed" ? "Task completed" : "Submission received",
          description:
            verificationData?.data?.message ||
            (verifiedStatus === "completed"
              ? "Custom task verification passed."
              : "Custom task is now under review."),
        });

        if (onQuestUpdate) await onQuestUpdate();

        setCustomTaskModalOpen(false);
        setSelectedCustomTask(null);
      } catch (error) {
        console.error("Error submitting custom task:", error);
        toast({
          title: "Submission failed",
          description: "Unable to submit custom task. Please try again.",
          variant: "destructive",
        });
      } finally {
        setIsSubmittingCustomTask(false);
      }
    },
    [selectedCustomTask, user?.x_handle, onTaskStatusUpdate, onQuestUpdate, toast, setOptimisticUnderReview],
  );

  return {
    customTaskModalOpen,
    setCustomTaskModalOpen,
    selectedCustomTask,
    setSelectedCustomTask,
    isSubmittingCustomTask,
    handleCustomTaskSubmit,
  };
}
