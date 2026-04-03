"use client";

import { useState } from "react";

/**
 * Manages all modal open/close state for the campaign create flow.
 * Extracted from PageWrapper to isolate modal concerns.
 */
export function useCampaignModals() {
  // Task add/edit modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTaskIndex, setEditingTaskIndex] = useState<number | null>(null);

  // Template edit modal (shown when template requires user input before loading)
  const [isTemplateEditModalOpen, setIsTemplateEditModalOpen] = useState(false);
  const [pendingTemplate, setPendingTemplate] = useState<{
    template: any;
    templateId: string;
  } | null>(null);

  return {
    isModalOpen,
    setIsModalOpen,
    editingTaskIndex,
    setEditingTaskIndex,
    isTemplateEditModalOpen,
    setIsTemplateEditModalOpen,
    pendingTemplate,
    setPendingTemplate,
  };
}
