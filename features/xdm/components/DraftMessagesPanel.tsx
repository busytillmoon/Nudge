"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

const DRAFT_STORAGE_KEY = "xdm_draft_messages";
const DRAFT_LIMIT = 10;
const DRAFT_PREVIEW_CHARS = 50;

type DraftMessage = { name: string; message: string };

const getDraftPreview = (message: string) => {
  const trimmed = message.trim();
  if (trimmed.length <= DRAFT_PREVIEW_CHARS) return trimmed;
  return `${trimmed.slice(0, DRAFT_PREVIEW_CHARS)}...`;
};

export function DraftMessagesPanel() {
  const { toast } = useToast();
  const [draftDialogOpen, setDraftDialogOpen] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [draftMessage, setDraftMessage] = useState("");
  const [drafts, setDrafts] = useState<DraftMessage[]>([]);
  const [editingDraftIndex, setEditingDraftIndex] = useState<number | null>(null);
  const [deleteDraftIndex, setDeleteDraftIndex] = useState<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const stored = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (!stored) return;
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        const cleaned = parsed
          .map((item) => {
            if (typeof item === "string") {
              return { name: "Untitled draft", message: item };
            }
            if (
              item &&
              typeof item === "object" &&
              typeof item.name === "string" &&
              typeof item.message === "string"
            ) {
              return { name: item.name, message: item.message };
            }
            return null;
          })
          .filter((item): item is DraftMessage => item !== null)
          .slice(0, DRAFT_LIMIT);
        setDrafts(cleaned);
      }
    } catch {
      setDrafts([]);
    }
  }, []);

  const handleSaveDraft = () => {
    const trimmedName = draftName.trim();
    const trimmed = draftMessage.trim();
    if (!trimmedName) return;
    if (!trimmed) return;
    if (editingDraftIndex === null && drafts.length >= DRAFT_LIMIT) {
      toast({
        title: "Draft limit reached",
        description: `You can save up to ${DRAFT_LIMIT} draft messages.`,
        variant: "destructive",
      });
      return;
    }

    const nextDrafts =
      editingDraftIndex === null
        ? [{ name: trimmedName, message: trimmed }, ...drafts].slice(0, DRAFT_LIMIT)
        : drafts.map((draft, index) =>
            index === editingDraftIndex
              ? { name: trimmedName, message: trimmed }
              : draft
          );
    setDrafts(nextDrafts);
    if (typeof window !== "undefined") {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(nextDrafts));
    }
    setDraftName("");
    setDraftMessage("");
    setEditingDraftIndex(null);
    setDraftDialogOpen(false);
    toast({
      title: editingDraftIndex === null ? "Draft saved" : "Draft updated",
      description:
        editingDraftIndex === null
          ? "Your draft message has been saved locally."
          : "Your draft message has been updated.",
    });
  };

  const handleEditDraft = (index: number) => {
    setEditingDraftIndex(index);
    setDraftName(drafts[index]?.name ?? "");
    setDraftMessage(drafts[index]?.message ?? "");
    setDraftDialogOpen(true);
  };

  const handleDeleteDraft = (index: number) => {
    const nextDrafts = drafts.filter((_, i) => i !== index);
    setDrafts(nextDrafts);
    if (typeof window !== "undefined") {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(nextDrafts));
    }
    toast({
      title: "Draft deleted",
      description: "The draft message has been removed.",
    });
  };

  return (
    <>
      <div className="rounded-lg border bg-card p-4">
        <div className="flex items-center justify-between gap-3 mb-2">
          <h3 className="font-medium">Draft Messages</h3>
          <Button
            variant="outline"
            onClick={() => {
              setEditingDraftIndex(null);
              setDraftName("");
              setDraftMessage("");
              setDraftDialogOpen(true);
            }}
          >
            Save New
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          Total saved messages: {drafts.length}/{DRAFT_LIMIT}
        </p>
        <div className="mt-4 flex max-h-80 flex-col gap-2 overflow-y-auto pr-1">
          {drafts.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No drafts saved yet. Click &quot;Save New&quot; to add one.
            </p>
          ) : (
            drafts.map((draft, index) => (
              <div
                key={`${draft.name}-${index}`}
                className="flex items-start justify-between gap-4 rounded-md border border-border/60 bg-background p-3"
              >
                <div className="flex flex-col gap-1">
                  <p className="text-sm font-medium text-foreground">
                    {draft.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {getDraftPreview(draft.message)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEditDraft(index)}
                  >
                    Edit
                  </Button>
                  <AlertDialog
                    open={deleteDraftIndex === index}
                    onOpenChange={(open) => {
                      setDeleteDraftIndex(open ? index : null);
                    }}
                  >
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteDraftIndex(index)}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      Delete
                    </Button>
                    <AlertDialogContent className="border-0 bg-tertiary-bg">
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete draft?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This draft will be removed and cannot be recovered.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => handleDeleteDraft(index)}>
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <Dialog
        open={draftDialogOpen}
        onOpenChange={(open) => {
          setDraftDialogOpen(open);
          if (!open) {
            setDraftName("");
            setDraftMessage("");
            setEditingDraftIndex(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-[480px] border-0 bg-tertiary-bg">
          <DialogHeader>
            <DialogTitle>
              {editingDraftIndex === null ? "Draft Message" : "Edit Draft Message"}
            </DialogTitle>
            <DialogDescription>
              Save a draft message locally. Maximum {DRAFT_LIMIT} drafts allowed.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 mt-2">
            <div>
              <label className="text-sm font-medium mb-1.5 block">Name</label>
              <Input
                placeholder="e.g., Follow-up note"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Message</label>
              <Textarea
                placeholder="Type your draft message..."
                value={draftMessage}
                onChange={(e) => setDraftMessage(e.target.value)}
                rows={4}
              />
            </div>
            <div className="flex gap-3 justify-end">
              <Button
                variant="secondary"
                onClick={() => setDraftDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSaveDraft}
                disabled={!draftName.trim() || !draftMessage.trim()}
              >
                {editingDraftIndex === null ? "Save Draft" : "Update Draft"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
