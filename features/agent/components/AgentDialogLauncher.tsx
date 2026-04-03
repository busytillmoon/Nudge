"use client";

import { Bot, Search } from "@/components/icons";

export function AgentDialogLauncher({
  onOpen,
}: {
  onOpen: () => void;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={onOpen}
        className="topbar-icon-btn md:hidden"
        title="Ask AI"
      >
        <Bot className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={onOpen}
        className="topbar-control-surface topbar-search-trigger hidden md:inline-flex px-[10px] pl-[12px] pr-[10px]"
      >
        <Search className="h-4 w-4 shrink-0 text-current" />
        <span className="text-[14px] font-medium tracking-[-0.01em]">
          Ask AI
        </span>
        <kbd className="topbar-search-shortcut">⌘K</kbd>
      </button>
    </div>
  );
}
