"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useSendDm, useXdmStatus } from "../api";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Send } from "@/components/icons";
import { AccountSelector } from "./AccountSelector";
import { DraftPickerDialog } from "./DraftPickerDialog";

interface SendDmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultRecipient?: string;
}

export function SendDmDialog({ open, onOpenChange, defaultRecipient }: SendDmDialogProps) {
  const [recipientHandle, setRecipientHandle] = useState(defaultRecipient || "");
  const [message, setMessage] = useState("");
  const [senderXId, setSenderXId] = useState("");
  const [draftPickerOpen, setDraftPickerOpen] = useState(false);
  const { data: status } = useXdmStatus();
  const { mutate: sendDm, isPending } = useSendDm();
  const { toast } = useToast();
  const accounts = status?.accounts ?? [];
  const sendableAccounts = accounts.filter((a) => a.dm_connected);
  const isQuotaExhausted = status?.total_daily_remaining === 0;

  useEffect(() => {
    if (open) {
      setRecipientHandle(defaultRecipient || "");
      setMessage("");
      setSenderXId("");
    } else {
      setDraftPickerOpen(false);
    }
  }, [open, defaultRecipient]);

  useEffect(() => {
    if (!open) return;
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
  }, [open, sendableAccounts]);

  const handleSend = () => {
    const handle = recipientHandle.trim().replace(/^@/, "");
    if (!handle || !message.trim() || !senderXId) return;

    const body: { recipient_handle: string; message: string; sender_x_id: string } = {
      recipient_handle: handle,
      message: message.trim(),
      sender_x_id: senderXId,
    };

    sendDm(body, {
      onSuccess: () => {
        toast({
          title: "DM sent",
          description: `Message sent to @${handle} successfully.`,
        });
        onOpenChange(false);
      },
      onError: (error) => {
        toast({
          title: "Failed to send DM",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-[480px] border-0 bg-tertiary-bg"
        onInteractOutside={(event) => {
          const target = event.target as Node | null;
          if (target && target instanceof HTMLElement && target.closest(".draft-picker-panel")) {
            event.preventDefault();
          }
        }}
        onFocusOutside={(event) => {
          const target = event.target as Node | null;
          if (target && target instanceof HTMLElement && target.closest(".draft-picker-panel")) {
            event.preventDefault();
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>Send Direct Message</DialogTitle>
          <DialogDescription>
            Send a DM via your connected 𝕏 account.
            {status && (
              <span className="ml-1 text-muted-foreground">
                ({status.total_daily_remaining}/{status.total_daily_limit} remaining today)
              </span>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 mt-2">
          <AccountSelector
            accounts={sendableAccounts}
            value={senderXId}
            onValueChange={setSenderXId}
            disabled={isPending}
          />

          <div>
            <label className="text-sm font-medium mb-1.5 block">Recipient</label>
            <Input
              placeholder="username (without @)"
              value={recipientHandle}
              onChange={(e) => setRecipientHandle(e.target.value)}
              disabled={isPending}
            />
          </div>

          <div>
            <label className="text-sm font-medium mb-1.5 block">Message</label>
            <Textarea
              placeholder="Type your message..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={4}
              disabled={isPending}
            />
          </div>

          {isQuotaExhausted && (
            <p className="text-sm text-destructive">
              Daily DM limit reached. Try again tomorrow.
            </p>
          )}
          {sendableAccounts.length === 0 && (
            <p className="text-sm text-destructive">
              {status?.needs_reconnect
                ? "Your X DM token has expired. Reconnect your account to send DMs again."
                : "No connected X account with DM access. Connect an account to send DMs."}
            </p>
          )}

          <div className="flex items-center justify-between gap-3">
            <Button
              variant="secondary"
              onClick={() => setDraftPickerOpen(true)}
              disabled={isPending}
            >
              Use Draft
            </Button>
            <div className="flex gap-3">
              <Button
                variant="secondary"
                onClick={() => onOpenChange(false)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSend}
                disabled={
                  isPending ||
                  !recipientHandle.trim() ||
                  !message.trim() ||
                  !senderXId ||
                  isQuotaExhausted
                }
                className="gap-2"
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Send DM
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
      <DraftPickerDialog
        open={draftPickerOpen}
        onOpenChange={setDraftPickerOpen}
        onSelect={(draft) => setMessage(draft.message)}
      />
    </Dialog>
  );
}
