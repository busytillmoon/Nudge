"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Repeat2Icon, MessageCircle, User } from "@/components/icons";
import { useDmEvents, useXdmStatus } from "@/features/xdm/api";
import { cn } from "@/lib/utils";

// ── Types ──────────────────────────────────────────────────────────────────

interface DmEvent {
  id: string;
  text: string;
  dm_conversation_id: string;
  sender_id: string;
  created_at: string;
  event_type: string;
}

interface UserProfile {
  x_id: string;
  x_handle: string | null;
  name: string | null;
  profile_image_url: string | null;
}

interface Conversation {
  id: string;
  messages: DmEvent[];
  otherPartyId: string; // numeric x_id string
  lastMessage: DmEvent;
}

// ── Helpers ────────────────────────────────────────────────────────────────

function getInitials(label: string): string {
  if (label.startsWith("@")) label = label.slice(1);
  const words = label.split(/[\s_]+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return label.slice(0, 2).toUpperCase();
}

/** Deterministic pastel colour for fallback avatars */
function avatarColor(id: string): string {
  const colours = [
    "bg-blue/20 text-blue",
    "bg-green/20 text-green",
    "bg-yellow/20 text-yellow",
    "bg-red/20 text-red",
    "bg-purple-500/20 text-purple-400",
    "bg-pink-500/20 text-pink-400",
    "bg-orange-500/20 text-orange-400",
    "bg-teal-500/20 text-teal-400",
  ];
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = id.charCodeAt(i) + ((hash << 5) - hash);
  return colours[Math.abs(hash) % colours.length];
}

function formatSidebarTime(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - d.getTime()) / 86_400_000);
    if (diffDays === 0) return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return d.toLocaleDateString([], { weekday: "short" });
    return d.toLocaleDateString([], { month: "short", day: "numeric" });
  } catch {
    return "";
  }
}

function formatDaySeparator(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - d.getTime()) / 86_400_000);
    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    return d.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
  } catch {
    return "";
  }
}

function formatBubbleTime(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

function isSameDay(a: string, b: string): boolean {
  try {
    return new Date(a).toDateString() === new Date(b).toDateString();
  } catch {
    return false;
  }
}

function groupByConversation(events: DmEvent[], myIds: string[]): Conversation[] {
  const map: Record<string, DmEvent[]> = {};
  for (const ev of events) {
    if (!map[ev.dm_conversation_id]) map[ev.dm_conversation_id] = [];
    map[ev.dm_conversation_id].push(ev);
  }

  return Object.entries(map)
    .map(([convId, msgs]) => {
      const sorted = [...msgs].sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
      // Twitter 1-on-1 conv IDs are "{smaller_id}-{larger_id}"
      const parts = convId.split("-");
      let otherPartyId = convId;
      if (parts.length === 2) {
        otherPartyId = myIds.includes(parts[0]) ? parts[1] : parts[0];
      }
      return { id: convId, messages: sorted, otherPartyId, lastMessage: sorted[sorted.length - 1] };
    })
    .sort(
      (a, b) =>
        new Date(b.lastMessage.created_at).getTime() - new Date(a.lastMessage.created_at).getTime()
    );
}

// ── Avatar component ───────────────────────────────────────────────────────

function Avatar({
  xId,
  profile,
  size = "md",
}: {
  xId: string;
  profile?: UserProfile;
  size?: "sm" | "md" | "lg";
}) {
  const sizeClass =
    size === "sm" ? "h-8 w-8 text-[10px]" : size === "lg" ? "h-11 w-11 text-sm" : "h-10 w-10 text-xs";
  const label = profile?.x_handle ?? xId;

  const fallbackLabel = profile?.name ?? (profile?.x_handle ? `@${profile.x_handle}` : xId);

  if (profile?.profile_image_url) {
    return (
      <div className={cn("rounded-full overflow-hidden flex-shrink-0", sizeClass)}>
        <Image
          src={profile.profile_image_url}
          alt={fallbackLabel}
          width={size === "lg" ? 44 : size === "sm" ? 32 : 40}
          height={size === "lg" ? 44 : size === "sm" ? 32 : 40}
          className="object-cover w-full h-full"
          unoptimized
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-full flex items-center justify-center font-bold flex-shrink-0",
        sizeClass,
        avatarColor(xId)
      )}
    >
      {getInitials(label)}
    </div>
  );
}

// ── Display name helper ────────────────────────────────────────────────────

/** Primary display label: real name → @handle → numeric ID */
function displayName(xId: string, users: Record<string, UserProfile>): string {
  const p = users[xId];
  if (p?.name) return p.name;
  if (p?.x_handle) return `@${p.x_handle}`;
  return xId;
}

/** Secondary line shown below the display name */
function displayHandle(xId: string, users: Record<string, UserProfile>): string | null {
  const p = users[xId];
  if (p?.x_handle) return `@${p.x_handle}`;
  return null;
}

// ── Main component ─────────────────────────────────────────────────────────

export function DmEventsPanel({ isActive }: { isActive: boolean }) {
  const { data, isFetching, isError, error, refetch, isFetched } = useDmEvents(isActive);
  const { data: xdmStatus } = useXdmStatus();
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const myIds = (xdmStatus?.accounts ?? []).map((a) => a.x_id);

  // Raw Twitter events + enriched user map from backend
  const events: DmEvent[] = data?.data?.data ?? [];
  const users: Record<string, UserProfile> = data?.data?.users ?? {};
  const conversations = groupByConversation(events, myIds);

  useEffect(() => {
    if (data !== undefined) {
      console.log("[DM Events] Response:", data);
    }
  }, [data]);

  // Auto-select first conversation on load
  useEffect(() => {
    if (conversations.length > 0 && !selectedConvId) {
      setSelectedConvId(conversations[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversations.length]);

  // Scroll to bottom whenever conversation or messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [selectedConvId, events.length]);

  const selectedConv = conversations.find((c) => c.id === selectedConvId) ?? null;

  // ── Loading state ──
  if (isFetching && !isFetched) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground py-20 justify-center">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading chats…
      </div>
    );
  }

  // ── Error state ──
  if (isError) {
    return (
      <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
        {(error as Error)?.message || "Failed to fetch DM events"}
      </div>
    );
  }

  // ── Empty state ──
  if (isFetched && conversations.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-20 text-muted-foreground">
        <MessageCircle className="h-10 w-10 opacity-25" />
        <p className="text-sm">No DM conversations found.</p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          className="gap-2 mt-1"
        >
          <Repeat2Icon className="h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>
    );
  }

  return (
    <div
      className="flex rounded-xl border bg-card overflow-hidden"
      style={{ height: "calc(100vh - 260px)", minHeight: "520px" }}
    >
      {/* ════════════════ LEFT SIDEBAR ════════════════ */}
      <div className="w-[300px] flex-shrink-0 flex flex-col border-r bg-card">

        {/* Sidebar header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b">
          <h2 className="font-semibold text-sm tracking-tight">Messages</h2>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 px-2.5 bg-primary-bg hover:bg-secondary-bg text-xs"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            {isFetching ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Repeat2Icon className="h-3.5 w-3.5" />
            )}
            Refresh
          </Button>
        </div>

        {/* Conversation list */}
        <ScrollArea className="flex-1">
          <div className="py-1">
            {conversations.map((conv) => {
              const isSelected = conv.id === selectedConvId;
              const isMine = myIds.includes(conv.lastMessage.sender_id);
              const previewRaw = `${isMine ? "You: " : ""}${conv.lastMessage.text || ""}`;
              const preview = previewRaw.length > 40 ? previewRaw.slice(0, 40) + "…" : previewRaw;
              const otherProfile = users[conv.otherPartyId];
              const name = displayName(conv.otherPartyId, users);

              return (
                <button
                  key={conv.id}
                  onClick={() => setSelectedConvId(conv.id)}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 text-left transition-colors",
                    "hover:bg-secondary-bg/60",
                    isSelected ? "bg-secondary-bg" : ""
                  )}
                >
                  <Avatar xId={conv.otherPartyId} profile={otherProfile} size="md" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium truncate leading-tight">{name}</span>
                      <span className="text-[10px] text-muted-foreground flex-shrink-0">
                        {formatSidebarTime(conv.lastMessage.created_at)}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-0.5 leading-tight">
                      {preview}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </ScrollArea>
      </div>

      {/* ════════════════ RIGHT CHAT PANEL ════════════════ */}
      {selectedConv ? (
        <div className="flex-1 flex flex-col min-w-0 bg-primary-bg">

          {/* Chat header */}
          <div className="flex items-center gap-3 px-5 py-3 border-b bg-card">
            <Avatar
              xId={selectedConv.otherPartyId}
              profile={users[selectedConv.otherPartyId]}
              size="lg"
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold leading-tight truncate">
                {displayName(selectedConv.otherPartyId, users)}
              </p>
              {displayHandle(selectedConv.otherPartyId, users) && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  {displayHandle(selectedConv.otherPartyId, users)}
                </p>
              )}
            </div>
            {isFetching && (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground ml-auto" />
            )}
          </div>

          {/* Messages */}
          <ScrollArea className="flex-1">
            <div className="flex flex-col px-5 py-4 gap-1">
              {selectedConv.messages.map((msg, idx) => {
                const isMine = myIds.includes(msg.sender_id);
                const prevMsg = idx > 0 ? selectedConv.messages[idx - 1] : null;
                const showDate = !prevMsg || !isSameDay(msg.created_at, prevMsg.created_at);
                const timeStr = formatBubbleTime(msg.created_at);
                const nextMsg = selectedConv.messages[idx + 1] ?? null;
                const isLastInGroup = !nextMsg || nextMsg.sender_id !== msg.sender_id;
                const senderProfile = users[msg.sender_id];

                return (
                  <div key={msg.id}>
                    {/* Date separator */}
                    {showDate && (
                      <div className="flex items-center justify-center my-5">
                        <span className="text-[11px] text-muted-foreground bg-secondary-bg border border-border px-3 py-1 rounded-full">
                          {formatDaySeparator(msg.created_at)}
                        </span>
                      </div>
                    )}

                    {/* Message bubble row */}
                    <div
                      className={cn(
                        "flex items-end gap-2",
                        isMine ? "justify-end" : "justify-start",
                        isLastInGroup ? "mb-3" : "mb-0.5"
                      )}
                    >
                      {/* Avatar on left for others (only on last bubble in group) */}
                      {!isMine && (
                        <div className="w-8 flex-shrink-0">
                          {isLastInGroup && (
                            <Avatar xId={msg.sender_id} profile={senderProfile} size="sm" />
                          )}
                        </div>
                      )}

                      {/* Bubble */}
                      <div
                        className={cn(
                          "relative max-w-[65%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed break-words",
                          isMine
                            ? "bg-blue text-foreground text-white rounded-br-md"
                            : "bg-secondary-bg text-primary-text rounded-bl-md border border-border"
                        )}
                      >
                        <p>{msg.text}</p>
                        <span
                          className={cn(
                            "text-[10px] mt-1 block text-right select-none",
                            isMine ? "text-foreground/50 text-white/50" : "text-muted-foreground"
                          )}
                        >
                          {timeStr}
                        </span>
                      </div>

                      {/* Spacer mirror on right for others */}
                      {isMine && <div className="w-8 flex-shrink-0" />}
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          {/* Read-only footer hint */}
          <div className="px-5 py-3 border-t bg-card">
            <div className="rounded-xl border border-border bg-secondary-bg px-4 py-2.5 text-xs text-muted-foreground flex items-center gap-2">
              <User className="h-3.5 w-3.5 flex-shrink-0" />
              Read-only view — send messages via the &ldquo;Send DM&rdquo; tab.
            </div>
          </div>
        </div>
      ) : (
        /* No conversation selected */
        <div className="flex-1 flex flex-col items-center justify-center gap-3 text-muted-foreground">
          <MessageCircle className="h-12 w-12 opacity-20" />
          <p className="text-sm">Select a conversation to view messages</p>
        </div>
      )}
    </div>
  );
}
