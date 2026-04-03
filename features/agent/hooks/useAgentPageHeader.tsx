"use client";

import { useEffect, useRef, type ReactNode } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Edit2, MoreHorizontal, Trash2 } from "@/components/icons";

type AgentPageHeaderSession = {
  id: string;
  title: string;
} | null;

type UseAgentPageHeaderParams = {
  isPageMode: boolean;
  activeSession: AgentPageHeaderSession;
  setHeaderContent: (content: ReactNode) => void;
  handleRenameSession: (id: string) => void;
  handleDeleteSession: (id: string) => void;
};

export function useAgentPageHeader({
  isPageMode,
  activeSession,
  setHeaderContent,
  handleRenameSession,
  handleDeleteSession,
}: UseAgentPageHeaderParams) {
  const activeSessionId = activeSession?.id ?? null;
  const activeSessionTitle = activeSession?.title ?? null;

  // All callbacks go into a ref so none of them are deps of the main effect.
  // Any callback in deps causes: callback changes → effect re-runs →
  // setHeaderContent updates state → all useContext consumers re-render →
  // callbacks may get new references → infinite loop.
  const cbRef = useRef({ handleRenameSession, handleDeleteSession, setHeaderContent });
  useEffect(() => {
    cbRef.current = { handleRenameSession, handleDeleteSession, setHeaderContent };
  });

  useEffect(() => {
    if (!isPageMode) return;

    if (!activeSessionId || !activeSessionTitle) {
      cbRef.current.setHeaderContent(
        <p className="truncate px-1 text-[13px] font-medium text-primary-text">
          Dopamyn Assistant
        </p>
      );
      return () => cbRef.current.setHeaderContent(null);
    }

    cbRef.current.setHeaderContent(
      <div className="flex min-w-0 max-w-[34rem] items-center gap-1.5 px-1">
        <p className="truncate text-[13px] font-medium text-primary-text">
          {activeSessionTitle}
        </p>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Open chat actions"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-secondary-text transition-colors hover:bg-secondary-bg hover:text-primary-text"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-36">
            <DropdownMenuItem
              onClick={() => cbRef.current.handleRenameSession(activeSessionId)}
              className="gap-2"
            >
              <Edit2 className="h-4 w-4" />
              Rename
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => cbRef.current.handleDeleteSession(activeSessionId)}
              className="gap-2 text-red focus:text-red"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );

    return () => cbRef.current.setHeaderContent(null);
  // All callbacks are intentionally excluded — accessed via cbRef to avoid
  // the re-render loop: callback in deps → effect re-runs → setHeaderContent
  // updates state → all useContext consumers re-render → new callback refs → repeat.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSessionId, activeSessionTitle, isPageMode]);
}
