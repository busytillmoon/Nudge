"use client";

import { Bot, MessageSquare, Plus, Trash2 } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { AgentSessionRecord as AgentSession } from "@/lib/agent/session-types";
import type { AgentUserProfile } from "@/lib/agent/user-profile";
import type { AgentUserInfo } from "@/lib/agent/system-prompt";

interface AgentSessionSidebarProps {
  sessions: AgentSession[];
  activeSessionId: string | null;
  userProfile: AgentUserProfile;
  userInfo: AgentUserInfo;
  onNew: () => void;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}

export function AgentSessionSidebar({ sessions, activeSessionId, userProfile, userInfo, onNew, onSelect, onDelete }: AgentSessionSidebarProps) {
  return (
    <div className="flex w-[240px] shrink-0 flex-col border-r border-neutral-border bg-secondary-bg">
      <div className="flex items-center gap-2 border-b border-neutral-border px-4 py-3.5">
        <Bot className="h-5 w-5 shrink-0 text-red" />
        <div className="flex min-w-0 flex-1 flex-col gap-0">
          <span className="truncate text-sm font-semibold text-primary-text">
            Dopamyn Assistant
          </span>
          <span className="truncate text-[11px] text-tertiary-text">
            {userProfile.companyName
              ? userProfile.companyName
              : userInfo.handle
                ? `@${userInfo.handle}`
                : "AI marketing agent"}
          </span>
        </div>
      </div>

      <div className="px-3 pb-1 pt-3">
        <button
          type="button"
          onClick={onNew}
          className="flex w-full items-center gap-2 rounded-xl border border-dashed border-neutral-border px-3 py-2.5 text-[13px] font-medium text-secondary-text transition-colors hover:border-red/30 hover:bg-red/5 hover:text-primary-text"
        >
          <Plus className="h-3.5 w-3.5" />
          New chat
        </button>
      </div>

      <div className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2">
        {sessions.map((session) => (
          <div
            key={session.id}
            className={cn(
              "group flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] transition-colors",
              session.id === activeSessionId
                ? "bg-red/10 font-medium text-red"
                : "text-secondary-text hover:bg-primary-bg hover:text-primary-text"
            )}
            onClick={() => onSelect(session.id)}
          >
            <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-50" />
            <span className="flex-1 truncate">{session.title}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(session.id);
              }}
              className="shrink-0 rounded p-0.5 text-tertiary-text opacity-0 transition-all group-hover:opacity-100 hover:text-red"
              title="Delete"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        ))}

        {sessions.length === 0 && (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <MessageSquare className="mb-3 h-8 w-8 text-tertiary-text/30" />
            <p className="text-xs text-tertiary-text">
              No chat history yet
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
