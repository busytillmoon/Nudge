"use client";

import { useState } from "react";
import { QuestTask } from "@/lib/types";

export function useContentLab() {
  const [contentLabOpen, setContentLabOpen] = useState<boolean>(false);
  const [selectedTaskForContentLab, setSelectedTaskForContentLab] =
    useState<QuestTask | null>(null);

  const openContentLab = (task: QuestTask) => {
    setSelectedTaskForContentLab(task);
    setContentLabOpen(true);
  };

  const closeContentLab = () => {
    setContentLabOpen(false);
    setSelectedTaskForContentLab(null);
  };

  return {
    contentLabOpen,
    setContentLabOpen,
    selectedTaskForContentLab,
    setSelectedTaskForContentLab,
    openContentLab,
    closeContentLab,
  };
}
