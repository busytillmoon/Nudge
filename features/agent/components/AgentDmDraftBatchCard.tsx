"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, Send, X } from "@/components/icons";
import { Badge } from "@/components/ui/badge";

import { useToast } from "@/hooks/use-toast";
import {
  buildDmPersonalizationRecord,
  DM_PERSONALIZATION_DEFAULTS,
  type AgentDmDraftBatch,
} from "@/lib/agent/dm-drafts";
import { useSendBulkDm, useXdmStatus } from "@/features/xdm/api";
import { AccountSelector } from "@/features/xdm/components/AccountSelector";
import { cn } from "@/lib/utils";

interface AgentDmDraftBatchCardProps {
  batch: AgentDmDraftBatch;
  onReject: (batchId: string) => void;
}

export function AgentDmDraftBatchCard({
  batch,
  onReject,
}: AgentDmDraftBatchCardProps) {
  const { data: status } = useXdmStatus();
  const { mutate: sendBulk, isPending } = useSendBulkDm();
  const { toast } = useToast();
  const [senderXId, setSenderXId] = useState("");
  const [sentJobId, setSentJobId] = useState<string | null>(null);
  const [excludedHandles, setExcludedHandles] = useState<string[]>([]);

  const sendableAccounts = useMemo(
    () => (status?.accounts ?? []).filter((account) => account.dm_connected),
    [status?.accounts]
  );
  const approvedRecipients = useMemo(
    () =>
      batch.recipients.filter(
        (recipient) => !excludedHandles.includes(recipient.handle)
      ),
    [batch.recipients, excludedHandles]
  );
  const recipientHandles = useMemo(
    () => approvedRecipients.map((recipient) => recipient.handle),
    [approvedRecipients]
  );
  const isQuotaExhausted = status?.total_daily_remaining === 0;

  useEffect(() => {
    if (sendableAccounts.length === 0) {
      setSenderXId("");
      return;
    }

    setSenderXId((current) => {
      if (current && sendableAccounts.some((account) => account.x_id === current)) {
        return current;
      }
      return sendableAccounts[0].x_id;
    });
  }, [sendableAccounts]);

  const handleSend = () => {
    if (!senderXId || recipientHandles.length === 0 || sentJobId) return;

    sendBulk(
      {
        handles: recipientHandles,
        message: batch.messageTemplate,
        defaults: DM_PERSONALIZATION_DEFAULTS,
        personalization_data: approvedRecipients.map(buildDmPersonalizationRecord),
        sender_x_id: senderXId,
      },
      {
        onSuccess: (data) => {
          setSentJobId(data.data.job_id);
          toast({
            title: "Bulk DM job created",
            description: `Queued ${recipientHandles.length} follower DMs.`,
          });
        },
        onError: (error) => {
          toast({
            title: "Failed to create DM job",
            description: error.message,
            variant: "destructive",
          });
        },
      }
    );
  };

  const handleReject = () => {
    onReject(batch.batchId);
    toast({
      title: "Draft rejected",
      description: "The follower DM draft was dismissed.",
    });
  };

  const handleToggleRecipient = (handle: string) => {
    setExcludedHandles((current) =>
      current.includes(handle)
        ? current.filter((value) => value !== handle)
        : [...current, handle]
    );
  };

  const selectedSenderHandle =
    sendableAccounts.find((account) => account.x_id === senderXId)?.x_handle ??
    sendableAccounts[0]?.x_handle;

  return (
    <div className="compose-inset-card-pad mt-4 w-full min-w-0 space-y-4 rounded-[20px] border border-subtle-border bg-primary-card shadow-[var(--shadow-xs)]">
      <p className="text-sm font-semibold text-primary-text">Auto DM Draft</p>

      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-primary-text">Objective</p>
          {batch.tone ? (
            <p className="text-xs text-tertiary-text">Tone: {batch.tone}</p>
          ) : null}
        </div>
        <p className="text-sm text-secondary-text">{batch.objective}</p>
        {batch.warning ? (
          <p className="text-sm font-medium text-yellow">{batch.warning}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium text-primary-text">Shared DM template</p>
        <div className="rounded-[18px] border border-subtle-border bg-primary-card px-4 py-3">
          <p className="whitespace-pre-wrap break-words text-sm text-primary-text">
            {batch.messageTemplate}
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium text-primary-text">Top followers</p>
        </div>
        <div className="max-h-64 space-y-1 overflow-y-auto">
          <div className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,0.7fr)_minmax(0,0.7fr)_48px] gap-2 px-2 py-1 text-[13px] font-medium uppercase tracking-wide text-tertiary-text">
            <span>Account</span>
            <span>Tags</span>
            <span className="text-right">Followers</span>
            <span className="text-right">Smarts</span>
            <span aria-hidden="true" />
          </div>
          {batch.recipients.map((recipient) => (
            <div
              key={recipient.handle}
              className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,0.7fr)_minmax(0,0.7fr)_48px] items-center gap-2 rounded-[14px] border border-subtle-border bg-primary-card px-2 py-2"
            >
              <div
                className={`flex min-w-0 items-center gap-2 ${excludedHandles.includes(recipient.handle) ? "opacity-50" : ""}`}
              >
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary-bg text-[13px] font-medium text-secondary-text">
                  {(recipient.displayName || recipient.handle).slice(0, 1).toUpperCase()}
                </div>
                <p className="truncate text-[13px] font-medium text-primary-text">
                  {recipient.displayName || recipient.handle}
                </p>
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap gap-1">
                  {[recipient.primaryTag, recipient.region, recipient.company]
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((tag) => (
                      <Badge key={tag} variant="outline" className="text-[12px] text-secondary-text">
                        {tag}
                      </Badge>
                    ))}
                </div>
              </div>
              <p className="text-right text-[13px] text-tertiary-text">
                {recipient.followers?.toLocaleString() ?? "—"}
              </p>
              <p className="text-right text-[13px] text-tertiary-text">
                {recipient.smartFollowers?.toLocaleString() ?? "—"}
              </p>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => handleToggleRecipient(recipient.handle)}
                  disabled={isPending || !!sentJobId}
                  aria-label={`Exclude ${recipient.handle}`}
                  className={cn(
                    "inline-flex h-7 w-7 items-center justify-center rounded-full border text-[13px] font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50",
                    excludedHandles.includes(recipient.handle)
                      ? "bg-primary-text text-inverse-text border-primary-text"
                      : "bg-primary-card text-primary-text border-subtle-border hover:bg-secondary-bg"
                  )}
                >
                  {excludedHandles.includes(recipient.handle) ? "+" : "−"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3 rounded-[18px] border border-subtle-border bg-primary-card px-4 py-3">
        {sendableAccounts.length > 1 ? (
          <AccountSelector
            accounts={sendableAccounts}
            value={senderXId}
            onValueChange={setSenderXId}
            disabled={isPending || !!sentJobId}
          />
        ) : null}

        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 space-y-1 text-xs text-tertiary-text">
            <p className="truncate">
              {selectedSenderHandle
                ? `Sending from ${selectedSenderHandle}`
                : "No sending account selected"}
            </p>
            {status ? (
              <p title="Remaining today">
                {status.total_daily_remaining}/{status.total_daily_limit}
              </p>
            ) : null}
          </div>

        {sendableAccounts.length === 0 ? (
          <p className="text-sm text-destructive">
            {status?.needs_reconnect
              ? "Your X DM token has expired. Reconnect your account before sending."
              : "No connected X account with DM access is available."}
          </p>
        ) : null}

        {isQuotaExhausted ? (
          <p className="text-sm text-destructive">
            Daily DM limit reached. Try again tomorrow.
          </p>
        ) : null}

        {approvedRecipients.length === 0 ? (
          <p className="text-sm text-destructive">
            No recipients are currently approved. Re-include at least one follower before sending.
          </p>
        ) : null}

        {sentJobId ? (
          <p className="text-sm text-green-600">
            Send approved. Job `{sentJobId}` was created for this draft batch.
          </p>
        ) : null}

          <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={handleReject}
            disabled={isPending || !!sentJobId}
            className="inline-flex items-center gap-2 rounded-full border border-subtle-border bg-primary-card px-4 py-2 text-sm font-medium text-primary-text transition-colors hover:bg-secondary-bg disabled:pointer-events-none disabled:opacity-50"
          >
            <X className="h-4 w-4" />
            Reject
          </button>
          <button
            type="button"
            onClick={handleSend}
            disabled={
              isPending ||
              !!sentJobId ||
              !senderXId ||
              approvedRecipients.length === 0 ||
              isQuotaExhausted ||
              sendableAccounts.length === 0
            }
            className="inline-flex items-center gap-2 rounded-full bg-primary-text px-4 py-2 text-sm font-medium text-inverse-text transition-opacity hover:opacity-80 disabled:pointer-events-none disabled:opacity-50"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Send
          </button>
          </div>
        </div>
      </div>
    </div>
  );
}
