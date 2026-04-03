"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { VariableInput, type VariableInputRef } from "@/components/ui/variable-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { useFetchAudienceRecipients, useSendBulkDm, useXdmStatus } from "../api";
import { getClerkToken } from "@/lib/auth/clerk-token";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Send, FileUp, X, ChevronLeft, ChevronRight, Users } from "@/components/icons";
import { BulkDmProgress } from "./BulkDmProgress";
import { AccountSelector } from "./AccountSelector";
import { Badge } from "@/components/ui/badge";
import { DraftPickerDialog } from "./DraftPickerDialog";
import { format } from "date-fns";
import {
  deriveRecipientFirstName,
  DM_PERSONALIZATION_DEFAULTS,
} from "@/lib/agent/dm-drafts";

interface BulkDmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  audiences?: Array<{ short_id: string; audience_name: string }>;
}

type SendMode = "manual" | "csv" | "audience";

const TIME_GAP_OPTIONS = [
  { label: "1 min", value: 1 },
  { label: "2 min", value: 2 },
  { label: "3 min", value: 3 },
  { label: "5 min", value: 5 },
  { label: "10 min", value: 10 },
  { label: "15 min", value: 15 },
  { label: "30 min", value: 30 },
  { label: "1 hr", value: 60 },
] as const;

const AUDIENCE_VARIABLES = [
  { key: "first_name", label: "First Name", example: "John" },
  { key: "author_handle", label: "Author Handle", example: "johndoe" },
  { key: "twitter_name", label: "Twitter Name", example: "John Doe" },
] as const;

const AUDIENCE_DEFAULT_VALUES: Record<(typeof AUDIENCE_VARIABLES)[number]["key"], string> = {
  ...DM_PERSONALIZATION_DEFAULTS,
  author_handle: "Legend",
  twitter_name: "Legend",
  first_name: "Legend"
};

function getModeDefaultValues(mode: SendMode): Record<string, string> {
  if (mode === "audience") {
    return { ...AUDIENCE_DEFAULT_VALUES };
  }
  return {};
}

interface CsvData {
  headers: string[];
  rows: Array<Record<string, string>>;
  fileName: string;
}

function parseCsv(text: string): { headers: string[]; rows: Array<Record<string, string>> } {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return { headers: [], rows: [] };

  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  const rows: Array<Record<string, string>> = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(",").map((v) => v.trim());
    if (!values[0]) continue;
    const row: Record<string, string> = {};
    for (let j = 0; j < headers.length; j++) {
      row[headers[j]] = values[j] || "";
    }
    rows.push(row);
  }

  return { headers, rows };
}

/**
 * Resolve template variables in a message.
 * `data` maps variable keys to their values for a specific recipient.
 * `defaults` provides fallback values if data is missing.
 */
function resolveTemplate(
  template: string,
  data: Record<string, string>,
  defaults: Record<string, string>
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => {
    const value = data[key];
    if (value) return value;
    const fallback = defaults[key];
    if (fallback) return fallback;
    return `{{${key}}}`;
  });
}

export function BulkDmDialog({ open, onOpenChange, audiences = [] }: BulkDmDialogProps) {
  const [mode, setMode] = useState<SendMode>("manual");
  const [handlesText, setHandlesText] = useState("");
  const [selectedAudienceId, setSelectedAudienceId] = useState("");
  const [message, setMessage] = useState("");
  const [senderXId, setSenderXId] = useState("");
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [csvData, setCsvData] = useState<CsvData | null>(null);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [showPersonalizationPanel, setShowPersonalizationPanel] = useState(true);
  const [defaultValues, setDefaultValues] = useState<Record<string, string>>({});
  const [defaultErrors, setDefaultErrors] = useState<Record<string, string>>({});
  const [timeGapMinutes, setTimeGapMinutes] = useState<number>(5);
  const [scheduledAt, setScheduledAt] = useState<Date | null>(null);
  const [scheduleTime, setScheduleTime] = useState("09:00");
  const [nowMs, setNowMs] = useState(0);
  const [today, setToday] = useState<Date | null>(null);
  const [audienceRecipients, setAudienceRecipients] = useState<
    Array<{
      author_handle: string;
      twitter_name?: string;
      first_name?: string;
      handle?: string;
    }> | null
  >(null);
  const [audienceFetchError, setAudienceFetchError] = useState<string | null>(null);
  const [isFetchingNames, setIsFetchingNames] = useState(false);
  const [manualRecipients, setManualRecipients] = useState<
    Array<{ handle: string; first_name: string; twitter_name: string }> | null
  >(null);
  const [draftPickerOpen, setDraftPickerOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const variableInputRef = useRef<VariableInputRef | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const personalizationRef = useRef<HTMLDivElement>(null);
  const previewPanelRef = useRef<HTMLDivElement>(null);

  const { data: status } = useXdmStatus();
  const { mutate: sendBulk, isPending: isSendingBulk } = useSendBulkDm();
  const { mutate: fetchAudienceRecipients, isPending: isFetchingAudience } = useFetchAudienceRecipients();
  const { toast } = useToast();

  const isPending = isSendingBulk || isFetchingAudience || isFetchingNames;
  const personalizationPanelEnabled = mode !== "audience";
  const isPersonalizationPanelOpen = personalizationPanelEnabled && showPersonalizationPanel;

  const switchMode = (nextMode: SendMode) => {
    setMode(nextMode);
    setMessage("");
    setShowPersonalizationPanel(nextMode !== "audience");
    setDefaultValues(getModeDefaultValues(nextMode));
    setDefaultErrors({});
    setPreviewIndex(0);
    setTimeGapMinutes(5);
    setScheduledAt(null);
    setScheduleTime("09:00");
    setAudienceRecipients(null);
    setAudienceFetchError(null);
    setManualRecipients(null);
  };

  useEffect(() => {
    if (open) {
      setMode("manual");
      setHandlesText("");
      setSelectedAudienceId("");
      setMessage("");
      setSenderXId("auto");
      setActiveJobId(null);
      setCsvData(null);
      setPreviewIndex(0);
      setShowPersonalizationPanel(true);
      setDefaultValues({});
      setDefaultErrors({});
      setTimeGapMinutes(5);
      setScheduledAt(null);
      setScheduleTime("09:00");
      setAudienceRecipients(null);
      setAudienceFetchError(null);
      setManualRecipients(null);
    } else {
      setShowPersonalizationPanel(false);
      setDraftPickerOpen(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const now = new Date();
    setScheduleTime(format(now, "HH:mm"));
    setNowMs(now.getTime());
    setToday(now);
  }, [open]);

  const scheduleLabel = scheduledAt
    ? `${format(scheduledAt, "PP p")} (Local)`
    : "Send now";

  const scheduleTimeInvalid =
    scheduledAt !== null && nowMs > 0 && scheduledAt.getTime() < nowMs;

  const updateScheduleDate = (nextDate: Date | undefined) => {
    if (!nextDate) return;
    const [hours, minutes] = scheduleTime.split(":").map(Number);
    const next = new Date(nextDate);
    if (!Number.isNaN(hours) && !Number.isNaN(minutes)) {
      next.setHours(hours, minutes, 0, 0);
    }
    setScheduledAt(next);
  };

  const updateScheduleTime = (value: string) => {
    setScheduleTime(value);
    if (!scheduledAt) return;
    const [hours, minutes] = value.split(":").map(Number);
    if (Number.isNaN(hours) || Number.isNaN(minutes)) return;
    const next = new Date(scheduledAt);
    next.setHours(hours, minutes, 0, 0);
    setScheduledAt(next);
  };

  useEffect(() => {
    if (mode !== "audience") return;
    setAudienceRecipients(null);
    setAudienceFetchError(null);
    setShowPersonalizationPanel(false);
    setDefaultValues(getModeDefaultValues("audience"));
    setDefaultErrors({});
  }, [selectedAudienceId, mode]);

  // CSV columns that aren't "handle" become extra variables
  const csvVariables = useMemo(() => {
    if (!csvData) return [];
    return csvData.headers
      .filter((h) => h !== "handle")
      .map((h) => ({
        key: h,
        label: h.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
        example: csvData.rows[0]?.[h] || h,
      }));
  }, [csvData]);

  // All available variables based on mode/selection
  const allVariables = useMemo(() => {
    if (mode === "manual") {
      if (!manualRecipients || manualRecipients.length === 0) return [];
      return [...AUDIENCE_VARIABLES];
    }
    if (mode === "csv") {
      if (!csvData) return [];
      return csvVariables;
    }
    if (mode === "audience") {
      if (!selectedAudienceId || !audienceRecipients || audienceRecipients.length === 0) return [];
      return [...AUDIENCE_VARIABLES];
    }
    return [];
  }, [mode, csvData, csvVariables, selectedAudienceId, audienceRecipients, manualRecipients]);

  const insertVariableWithDefault = (variableKey: string) => {
    const fallback = defaultValues[variableKey]?.trim() || "";
    if (!fallback) {
      setDefaultErrors((prev) => ({
        ...prev,
        [variableKey]: "Default is compulsory.",
      }));
      return;
    }
    setDefaultErrors((prev) => {
      if (!prev[variableKey]) return prev;
      const next = { ...prev };
      delete next[variableKey];
      return next;
    });
    if (Object.keys(defaultErrors).length > 0) {
      setDefaultErrors({});
    }
    variableInputRef.current?.insertVariable(variableKey, `{{${variableKey}}}`);
  };

  // Build preview data for the current preview index
  const previewData = useMemo((): Record<string, string> => {
    if (mode === "manual" && manualRecipients && manualRecipients.length > 0) {
      return {
        first_name: manualRecipients[0].first_name || "",
        author_handle: manualRecipients[0].handle,
        twitter_name: manualRecipients[0].twitter_name || "",
      };
    }
    if (mode === "csv" && csvData && csvData.rows.length > 0) {
      const safeIndex = previewIndex % csvData.rows.length;
      return csvData.rows[safeIndex];
    }
    if (mode === "audience" && audienceRecipients && audienceRecipients.length > 0) {
      return {
        first_name: audienceRecipients[0].first_name || "",
        author_handle: audienceRecipients[0].author_handle,
        twitter_name: audienceRecipients[0].twitter_name || "",
      };
    }

    return {};
  }, [mode, csvData, previewIndex, audienceRecipients, manualRecipients]);

  const previewRowCount = mode === "csv" && csvData ? csvData.rows.length : 1;
  const safePreviewIndex = previewRowCount > 0 ? previewIndex % previewRowCount : 0;

  const messagePreview = useMemo(() => {
    return resolveTemplate(message, previewData, defaultValues);
  }, [message, previewData, defaultValues]);

  // Detect any {{...}} usage
  const hasVariables = /\{\{[^}]+\}\}/.test(message);

  const { invalidVariables, unknownVariables } = useMemo(() => {
    const matches = message.match(/\{\{([^}]*)\}\}/g) || [];
    const knownKeys = new Set(allVariables.map((v) => v.key));
    const invalid: string[] = [];
    const unknown: string[] = [];
    const seen = new Set<string>();

    for (const m of matches) {
      const inner = m.slice(2, -2).trim();
      if (!/^\w+$/.test(inner)) {
        if (!seen.has(inner)) {
          invalid.push(inner);
          seen.add(inner);
        }
        continue;
      }
      if (!knownKeys.has(inner) && !seen.has(inner)) {
        unknown.push(inner);
        seen.add(inner);
      }
    }

    return { invalidVariables: invalid, unknownVariables: unknown };
  }, [message, allVariables]);

  const variablesInMessage = useMemo(() => {
    const matches = message.match(/\{\{(\w+)\}\}/g) || [];
    const keys = matches.map((m) => m.slice(2, -2));
    return [...new Set(keys)];
  }, [message]);

  const handleCsvUpload = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      if (!file.name.endsWith(".csv")) {
        toast({
          title: "Invalid file",
          description: "Please upload a .csv file.",
          variant: "destructive",
        });
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        const { headers, rows } = parseCsv(text);

        if (!headers.includes("handle")) {
          toast({
            title: "Missing handle column",
            description: 'CSV must have a "handle" column as the first column.',
            variant: "destructive",
          });
          return;
        }

        if (rows.length === 0) {
          toast({
            title: "Empty CSV",
            description: "CSV file has no data rows.",
            variant: "destructive",
          });
          return;
        }

        setCsvData({ headers, rows, fileName: file.name });
        setPreviewIndex(0);
        toast({
          title: "CSV loaded",
          description: `${rows.length} recipients with ${headers.length - 1} custom field${headers.length - 1 !== 1 ? "s" : ""}.`,
        });
      };
      reader.readAsText(file);

      e.target.value = "";
    },
    [toast]
  );

  // Fetch names from API for a list of handles (batched at 10, the API limit)
  const fetchNamesForHandles = useCallback(
    async (handles: string[]): Promise<Map<string, { name: string }>> => {
      const token = await getClerkToken();
      if (!token) throw new Error("No auth token");

      const BATCH = 10;
      const nameMap = new Map<string, { name: string }>();

      for (let i = 0; i < handles.length; i += BATCH) {
        const batch = handles.slice(i, i + BATCH);
        const res = await fetch("/api/user/author-handle-details", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            author_handle: batch,
            sort_by: "followers_count_desc",
            start: 0,
            limit: batch.length,
          }),
        });
        if (!res.ok) continue;
        const json = await res.json();
        const results: Array<{ author_handle: string; name: string }> =
          json.result ?? [];
        for (const r of results) {
          nameMap.set(r.author_handle.toLowerCase(), { name: r.name });
        }
      }

      return nameMap;
    },
    []
  );

  // Auto-enrich CSV rows with names when CSV has only handles
  const enrichCsvWithNames = useCallback(
    async (data: CsvData) => {
      const handles = data.rows.map((r) => r.handle).filter(Boolean);
      if (handles.length === 0) return;

      setIsFetchingNames(true);
      try {
        const nameMap = await fetchNamesForHandles(handles);

        const enrichedHeaders = [...data.headers];
        if (!enrichedHeaders.includes("first_name")) enrichedHeaders.push("first_name");
        if (!enrichedHeaders.includes("twitter_name")) enrichedHeaders.push("twitter_name");

        const enrichedRows = data.rows.map((row) => {
          const info = nameMap.get(row.handle.toLowerCase());
          const twitterName = info?.name || "";
          const firstName =
            deriveRecipientFirstName(twitterName, row.handle) || "";
          return { ...row, first_name: firstName, twitter_name: twitterName };
        });

        setCsvData({ headers: enrichedHeaders, rows: enrichedRows, fileName: data.fileName });
        setDefaultValues((prev) => ({
          ...prev,
          first_name: prev.first_name || AUDIENCE_DEFAULT_VALUES.first_name,
          twitter_name: prev.twitter_name || AUDIENCE_DEFAULT_VALUES.twitter_name,
        }));
        const found = enrichedRows.filter((r) => r.twitter_name).length;
        toast({
          title: "Names fetched",
          description: `Resolved names for ${found}/${enrichedRows.length} handles.`,
        });
      } catch {
        toast({
          title: "Could not fetch names",
          description: "Continuing with handles only. You can still send.",
          variant: "destructive",
        });
      } finally {
        setIsFetchingNames(false);
      }
    },
    [fetchNamesForHandles, toast]
  );

  // Fetch names for manually entered handles
  const enrichManualHandles = useCallback(async () => {
    const handles = handlesText
      .split(/[,\n]+/)
      .map((h) => h.trim().replace(/^@/, ""))
      .filter(Boolean);
    if (handles.length === 0) return;

    setIsFetchingNames(true);
    setManualRecipients(null);
    try {
      const nameMap = await fetchNamesForHandles(handles);

      const recipients = handles.map((handle) => {
        const info = nameMap.get(handle.toLowerCase());
        const twitterName = info?.name || "";
        const firstName =
          deriveRecipientFirstName(twitterName, handle) || "";
        return { handle, author_handle: handle, first_name: firstName, twitter_name: twitterName };
      });

      setManualRecipients(recipients);
      setDefaultValues((prev) => ({
        ...prev,
        first_name: prev.first_name || AUDIENCE_DEFAULT_VALUES.first_name,
        twitter_name: prev.twitter_name || AUDIENCE_DEFAULT_VALUES.twitter_name,
        author_handle: prev.author_handle || AUDIENCE_DEFAULT_VALUES.author_handle,
      }));
      setShowPersonalizationPanel(true);
      const found = recipients.filter((r) => r.twitter_name).length;
      toast({
        title: "Names fetched",
        description: `Resolved names for ${found}/${recipients.length} handles.`,
      });
    } catch {
      toast({
        title: "Could not fetch names",
        description: "You can still send without personalization.",
        variant: "destructive",
      });
    } finally {
      setIsFetchingNames(false);
    }
  }, [handlesText, fetchNamesForHandles, toast]);

  // Trigger auto-enrichment when CSV is loaded with only a handle column
  useEffect(() => {
    if (!csvData) return;
    const hasNameColumns =
      csvData.headers.includes("first_name") ||
      csvData.headers.includes("twitter_name") ||
      csvData.headers.includes("name");
    if (!hasNameColumns && !isFetchingNames) {
      enrichCsvWithNames(csvData);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [csvData?.fileName]);

  // Clear manual recipients when handles text changes
  useEffect(() => {
    setManualRecipients(null);
  }, [handlesText]);

  const handleFetchAudience = useCallback((audienceId: string) => {
    if (!audienceId) return;
    setAudienceFetchError(null);
    setAudienceRecipients(null);
    fetchAudienceRecipients(
      { audience_short_id: audienceId },
      {
        onSuccess: (data) => {
          const recipients = (data?.data?.recipients ?? []).map((recipient) => ({
            ...recipient,
            first_name:
              recipient.first_name ||
              deriveRecipientFirstName(
                recipient.twitter_name || recipient.handle || recipient.author_handle,
                recipient.author_handle
              ) ||
              "",
          }));
          setAudienceRecipients(recipients);
          if (recipients.length === 0) {
            setAudienceFetchError("Audience has no members.");
            toast({
              title: "No members found",
              description: "This audience list has no members.",
              variant: "destructive",
            });
            return;
          }
          toast({
            title: "Audience loaded",
            description: `${recipients.length} recipients fetched.`,
          });
        },
        onError: (error: any) => {
          setAudienceRecipients(null);
          const message = error?.message || "Failed to fetch audience members.";
          setAudienceFetchError(message);
          toast({
            title: "Fetch failed",
            description: message,
            variant: "destructive",
          });
        },
      }
    );
  }, [fetchAudienceRecipients, toast]);

  useEffect(() => {
    if (mode !== "audience" || !selectedAudienceId) return;
    handleFetchAudience(selectedAudienceId);
  }, [handleFetchAudience, mode, selectedAudienceId]);

  const handleSend = () => {
    if (!message.trim()) {
      return;
    }

    const missingDefaults = variablesInMessage.filter((key) => !defaultValues[key]?.trim());
    if (missingDefaults.length > 0) {
      setDefaultErrors((prev) => {
        const next = { ...prev };
        missingDefaults.forEach((key) => {
          next[key] = "Default is compulsory.";
        });
        return next;
      });
      return;
    }

    if (mode === "csv") {
      if (!csvData || csvData.rows.length === 0) return;

      const handles = csvData.rows.map((r) => r.handle).filter(Boolean);
      if (handles.length === 0) return;

      sendBulk(
        {
          handles,
          message: message.trim(),
          defaults: defaultValues,
          sender_x_id: senderXId,
          time_gap: timeGapMinutes,
          scheduled_at: scheduledAt ? Math.floor(scheduledAt.getTime() / 1000) : undefined,
          personalization_data: csvData.rows,
        },
        {
          onSuccess: (data) => {
            toast({
              title: "Bulk DM job created",
              description: `Sending personalized DMs to ${data.data.total_recipients} recipients.`,
            });
            setActiveJobId(data.data.job_id);
          },
          onError: (error) => {
            toast({
              title: "Failed to create bulk DM job",
              description: error.message,
              variant: "destructive",
            });
          },
        }
      );
    } else if (mode === "manual") {
      const handles = handlesText
        .split(/[,\n]+/)
        .map((h) => h.trim().replace(/^@/, ""))
        .filter(Boolean);

      if (handles.length === 0) return;

      sendBulk(
        {
          handles,
          message: message.trim(),
          defaults: defaultValues,
          sender_x_id: senderXId,
          time_gap: timeGapMinutes,
          scheduled_at: scheduledAt ? Math.floor(scheduledAt.getTime() / 1000) : undefined,
          personalization_data: manualRecipients ?? handles.map((handle) => ({ handle })),
        },
        {
          onSuccess: (data) => {
            toast({
              title: "Bulk DM job created",
              description: `Sending DMs to ${data.data.total_recipients} recipients.`,
            });
            setActiveJobId(data.data.job_id);
          },
          onError: (error) => {
            toast({
              title: "Failed to create bulk DM job",
              description: error.message,
              variant: "destructive",
            });
          },
        }
      );
    } else {
      if (!selectedAudienceId) return;
      if (!audienceRecipients || audienceRecipients.length === 0) return;
      const handles = audienceRecipients
        .map((r) => r.author_handle)
        .filter(Boolean);

      sendBulk(
        {
          handles,
          message: message.trim(),
          defaults: defaultValues,
          sender_x_id: senderXId,
          time_gap: timeGapMinutes,
          scheduled_at: scheduledAt ? Math.floor(scheduledAt.getTime() / 1000) : undefined,
          personalization_data: audienceRecipients,
        },
        {
          onSuccess: (data) => {
            toast({
              title: "List DM job created",
              description: `Sending DMs to ${data.data.total_recipients} recipients from audience list.`,
            });
            setActiveJobId(data.data.job_id);
          },
          onError: (error) => {
            toast({
              title: "Failed to create list DM job",
              description: error.message,
              variant: "destructive",
            });
          },
        }
      );
    }
  };

  const isQuotaExhausted = status?.total_daily_remaining === 0;
  const accounts = status?.accounts ?? [];
  const sendableAccounts = accounts.filter((a) => a.dm_connected);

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


  const isSendDisabled =
    isPending ||
    !message.trim() ||
    isQuotaExhausted ||
    unknownVariables.length > 0 ||
    invalidVariables.length > 0 ||
    variablesInMessage.some((key) => !defaultValues[key]?.trim()) ||
    scheduleTimeInvalid ||
    (mode === "manual" && !handlesText.trim()) ||
    (mode === "csv" && (!csvData || csvData.rows.length === 0)) ||
    (mode === "audience" &&
      (!selectedAudienceId ||
        !audienceRecipients ||
        audienceRecipients.length === 0 ||
        !!audienceFetchError));

  // Show progress view after job is created
  if (activeJobId) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[480px] border-0 bg-tertiary-bg">
          <DialogHeader>
            <DialogTitle>Bulk DM Progress</DialogTitle>
            <DialogDescription>
              Tracking your bulk DM job.
            </DialogDescription>
          </DialogHeader>
          <BulkDmProgress jobId={activeJobId} />
          <div className="flex justify-end mt-4">
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <>
      <DialogPrimitive.Root
        open={open && isPersonalizationPanelOpen}
        onOpenChange={(nextOpen) => setShowPersonalizationPanel(nextOpen)}
        modal={false}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Content
            ref={personalizationRef}
            className="fixed top-[50%] z-[60] max-h-[80vh] w-[300px] max-w-[85vw] -translate-y-1/2 overflow-auto rounded-lg border border-subtle-border bg-secondary-bg p-4 text-primary-text shadow-xl sm:w-[320px]"
            style={{
              left: "calc(50% - 260px - 16px - 320px)",
            }}
            onInteractOutside={(event) => {
              event.preventDefault();
            }}
            onFocusOutside={(event) => {
              event.preventDefault();
            }}
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <p className="text-sm font-semibold text-primary-text">Personalization</p>
                <p className="text-xs text-muted-foreground">
                  Insert variables into your message.
                </p>
              </div>
              <DialogPrimitive.Close asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  aria-label="Close personalization"
                >
                  <X className="h-4 w-4" />
                </Button>
              </DialogPrimitive.Close>
            </div>

            {mode === "manual" && (!manualRecipients || manualRecipients.length === 0) ? (
              <p className="text-sm text-muted-foreground">
                Use &ldquo;Fetch Names&rdquo; after entering handles to enable personalization.
              </p>
            ) : mode === "csv" && !csvData ? (
              <p className="text-sm text-muted-foreground">
                Upload a CSV to see personalized variables.
              </p>
            ) : mode === "audience" && !selectedAudienceId ? (
              <p className="text-sm text-muted-foreground">
                Select an audience list to see personalized variables.
              </p>
            ) : mode === "audience" && (!audienceRecipients || audienceRecipients.length === 0) ? (
              <p className="text-sm text-muted-foreground">
                Fetch the audience list to see personalized variables.
              </p>
            ) : (
              <>
                <div className="flex flex-col gap-2">
                  {allVariables.map((v) => (
                    <div key={v.key} className="flex items-center gap-2">
                      <Badge
                        variant="subtle"
                        className="cursor-pointer hover:bg-blue-bg hover:text-blue transition-colors select-none"
                        onClick={() => insertVariableWithDefault(v.key)}
                      >
                        {`${v.label}`}
                      </Badge>
                      <input
                        className="h-8 flex-1 rounded-md border border-neutral-border bg-tertiary-bg px-2 text-xs text-primary-text outline-none focus:border-primary-border"
                        placeholder="Default value (required)"
                        value={defaultValues[v.key] ?? ""}
                        onChange={(event) => {
                          const value = event.target.value;
                          setDefaultValues((prev) => ({ ...prev, [v.key]: value }));
                          if (value.trim()) {
                            setDefaultErrors((prev) => {
                              if (!prev[v.key]) return prev;
                              const next = { ...prev };
                              delete next[v.key];
                              return next;
                            });
                          }
                        }}
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2 text-xs"
                        onClick={() => insertVariableWithDefault(v.key)}
                      >
                        Add
                      </Button>
                    </div>
                  ))}
                </div>

                {Object.keys(defaultErrors).length > 0 && (
                  <p className="text-xs text-destructive mt-3">
                    Default is compulsory. Please add a default value before inserting.
                  </p>
                )}
              </>
            )}

          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      {/* Preview panel — right side */}
      <DialogPrimitive.Root
        open={open && hasVariables && !!message.trim()}
        modal={false}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Content
            ref={previewPanelRef}
            className="fixed top-[50%] z-[60] max-h-[80vh] w-[420px] max-w-[85vw] -translate-y-1/2 overflow-auto rounded-lg border border-subtle-border bg-secondary-bg p-4 text-primary-text shadow-xl"
            style={{
              left: "calc(50% + 260px + 16px)",
            }}
            onInteractOutside={(event) => event.preventDefault()}
            onFocusOutside={(event) => event.preventDefault()}
          >
            <div className="mb-3">
              <p className="text-sm font-semibold text-primary-text">Preview (sample)</p>
              <p className="text-xs text-muted-foreground">
                {mode === "csv" && csvData
                  ? `@${csvData.rows[safePreviewIndex]?.handle || "?"}`
                  : "How the message will look"}
              </p>
            </div>

            {mode === "csv" && csvData && csvData.rows.length > 1 && (
              <div className="flex items-center gap-1 mb-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-5 w-5"
                  onClick={() =>
                    setPreviewIndex((i) => (i - 1 + csvData.rows.length) % csvData.rows.length)
                  }
                >
                  <ChevronLeft className="h-3 w-3" />
                </Button>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {safePreviewIndex + 1}/{csvData.rows.length}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-5 w-5"
                  onClick={() =>
                    setPreviewIndex((i) => (i + 1) % csvData.rows.length)
                  }
                >
                  <ChevronRight className="h-3 w-3" />
                </Button>
              </div>
            )}

            <div className="rounded-md border border-neutral-border bg-tertiary-bg p-3">
              <p className="text-sm text-primary-text whitespace-pre-wrap break-words overflow-hidden">{messagePreview}</p>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          className="sm:max-w-[520px] border-0 bg-tertiary-bg"
          onInteractOutside={(event) => {
            if (isPersonalizationPanelOpen) {
              event.preventDefault();
              return;
            }
            const target = event.target as Node | null;
            if (
              target &&
              (personalizationRef.current?.contains(target) ||
                previewPanelRef.current?.contains(target) ||
                (target instanceof HTMLElement &&
                  (target.closest(".variable-suggestions-portal") ||
                    target.closest(".draft-picker-panel"))))
            ) {
              event.preventDefault();
            }
          }}
          onFocusOutside={(event) => {
            if (isPersonalizationPanelOpen) {
              event.preventDefault();
              return;
            }
            const target = event.target as Node | null;
            if (
              target &&
              (personalizationRef.current?.contains(target) ||
                previewPanelRef.current?.contains(target) ||
                (target instanceof HTMLElement &&
                  (target.closest(".variable-suggestions-portal") ||
                    target.closest(".draft-picker-panel"))))
            ) {
              event.preventDefault();
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>Send Bulk DMs</DialogTitle>
            <DialogDescription>
              Send DMs to multiple recipients at once.
              {status && (
                <span className="ml-1 text-muted-foreground">
                  ({status.total_daily_remaining}/{status.total_daily_limit} remaining today)
                </span>
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4 mt-2">
            <AccountSelector
              accounts={accounts}
              value={senderXId}
              onValueChange={setSenderXId}
              disabled={isPending}
            />

            {/* Mode selector */}
            <div className="flex gap-2">
              <Button
                variant={mode === "manual" ? "default" : "outline"}
                onClick={() => switchMode("manual")}
              >
                Manual Handles
              </Button>
              <Button
                variant={mode === "csv" ? "default" : "outline"}
                onClick={() => switchMode("csv")}
              >
                CSV Upload
              </Button>
              {audiences.length > 0 && (
                <Button
                  variant={mode === "audience" ? "default" : "outline"}
                  onClick={() => switchMode("audience")}
                >
                  From Audience List
                </Button>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-sm font-medium mb-1.5 block">
                  Time Gap
                </label>
                <Select
                  value={String(timeGapMinutes)}
                  onValueChange={(value) => setTimeGapMinutes(Number(value))}
                  disabled={isPending}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select time gap" />
                  </SelectTrigger>
                  <SelectContent>
                    {TIME_GAP_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={String(option.value)}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">
                  Schedule
                </label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="secondary"
                      className="w-full justify-between border border-neutral-border bg-secondary-bg font-normal"
                      disabled={isPending}
                    >
                      <span className={scheduledAt ? "text-primary-text" : "text-muted-foreground"}>
                        {scheduleLabel}
                      </span>
                      <span className="text-xs text-muted-foreground">Local</span>
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-3" align="start">
                    <div className="flex flex-col gap-3">
                      <Calendar
                        mode="single"
                        selected={scheduledAt ?? undefined}
                        onSelect={updateScheduleDate}
                        disabled={(date) => {
                          if (!today) return false;
                          const startOfDay = new Date(today);
                          startOfDay.setHours(0, 0, 0, 0);
                          return date < startOfDay;
                        }}
                        initialFocus
                      />
                      <div className="flex items-center gap-2">
                        <Input
                          type="time"
                          value={scheduleTime}
                          onChange={(event) => updateScheduleTime(event.target.value)}
                          className="h-9 [color-scheme:dark] dark:[color-scheme:light] [&::-webkit-calendar-picker-indicator]:opacity-70"
                          disabled={!scheduledAt}
                        />
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => setScheduledAt(null)}
                          disabled={!scheduledAt}
                        >
                          Clear
                        </Button>
                      </div>
                      {scheduledAt && (
                        <p className="text-xs text-muted-foreground">
                          Scheduled for {format(scheduledAt, "PP p")} (Local).
                        </p>
                      )}
                      {scheduleTimeInvalid && (
                        <p className="text-xs text-destructive">
                          Scheduled time must be in the future.
                        </p>
                      )}
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
            </div>



            {/* Recipients input */}
            {mode === "manual" && (
              <div>
                <label className="text-sm font-medium mb-1.5 block">
                  Handles (comma or newline separated)
                </label>
                <Textarea
                  placeholder="user1, user2, user3..."
                  value={handlesText}
                  onChange={(e) => setHandlesText(e.target.value)}
                  rows={3}
                  disabled={isPending}
                />
                <div className="mt-2 flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 gap-1.5 text-xs"
                    onClick={enrichManualHandles}
                    disabled={isPending || !handlesText.trim()}
                  >
                    {isFetchingNames ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Users className="h-3 w-3" />
                    )}
                    Fetch Names
                  </Button>
                  {manualRecipients && manualRecipients.length > 0 && (
                    <span className="text-xs text-muted-foreground">
                      {manualRecipients.filter((r) => r.twitter_name).length}/{manualRecipients.length} names resolved
                    </span>
                  )}
                </div>
              </div>
            )}

            {mode === "csv" && (
              <div>
                <label className="text-sm font-medium mb-1.5 block">
                  Upload CSV
                </label>
                <p className="text-xs text-muted-foreground mb-2">
                  First column must be <code className="text-xs bg-secondary-bg px-1 rounded">handle</code>. Names are auto-fetched for personalization. Extra columns become additional variables.
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  onChange={handleCsvUpload}
                  className="hidden"
                />
                {csvData ? (
                  <div>
                    <div className="flex items-center gap-2 rounded-md border border-neutral-border bg-secondary-bg px-3 py-2">
                      <FileUp className="h-4 w-4 text-muted-foreground shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-primary-text truncate">{csvData.fileName}</p>
                        <p className="text-xs text-muted-foreground">
                          {csvData.rows.length} recipient{csvData.rows.length !== 1 ? "s" : ""}
                          {csvVariables.length > 0 && (
                            <> &middot; {csvVariables.length} custom field{csvVariables.length !== 1 ? "s" : ""}: {csvVariables.map((v) => v.label).join(", ")}</>
                          )}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 shrink-0"
                        onClick={() => { setCsvData(null); setPreviewIndex(0); }}
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    {isFetchingNames && mode === "csv" && (
                      <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Fetching names for personalization...</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <Button
                    variant="outline"
                    className="w-full gap-2"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isPending}
                  >
                    <FileUp className="h-4 w-4" />
                    Choose CSV File
                  </Button>
                )}
              </div>
            )}

            {mode === "audience" && (
              <div>
                <label className="text-sm font-medium mb-1.5 block">
                  Select Audience List
                </label>
                <Select
                  value={selectedAudienceId}
                  onValueChange={setSelectedAudienceId}
                  disabled={isPending}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose an audience list..." />
                  </SelectTrigger>
                  <SelectContent>
                    {audiences.map((a) => (
                      <SelectItem key={a.short_id} value={a.short_id}>
                        {a.audience_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                  {isFetchingAudience ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Loading audience members...</span>
                    </>
                  ) : null}
                  {audienceRecipients && audienceRecipients.length > 0 && (
                    <span>{audienceRecipients.length} loaded</span>
                  )}
                </div>
                {audienceFetchError && (
                  <p className="text-xs text-destructive mt-2">
                    {audienceFetchError}
                  </p>
                )}
              </div>
            )}

            {/* Message */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="text-sm font-medium">Message</label>
                {personalizationPanelEnabled ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={() => setShowPersonalizationPanel((v) => !v)}
                  >
                    {showPersonalizationPanel ? "Hide personalization" : "Open personalization"}
                  </Button>
                ) : null}
              </div>
              <VariableInput
                ref={variableInputRef}
                value={message}
                onChange={setMessage}
                placeholder="Hey {{first_name}}, just wanted to reach out..."
                disabled={isPending}
                className="rounded-md border border-neutral-border bg-secondary-bg"
                suggestions={allVariables.map((v) => ({
                  id: v.key,
                  label: v.key,
                  description: v.label,
                }))}
                canInsertVariable={(id) => {
                  const hasDefault = !!defaultValues[id]?.trim();
                  if (!hasDefault) {
                    setDefaultErrors((prev) => ({
                      ...prev,
                      [id]: "Default is compulsory.",
                    }));
                  }
                  return hasDefault;
                }}
              />
            </div>

            {/* Unknown variable warning */}
            {invalidVariables.length > 0 && (
              <p className="text-sm text-destructive">
                Variables must be single words using letters, numbers, or underscores. Invalid:{" "}
                {invalidVariables.map((v) => `{{${v}}}`).join(", ")}.
              </p>
            )}

            {unknownVariables.length > 0 && (
              <p className="text-sm text-destructive">
                Unknown variable{unknownVariables.length !== 1 ? "s" : ""}: {unknownVariables.map((v) => `{{${v}}}`).join(", ")}. Check your spelling or upload a CSV with matching columns.
              </p>
            )}

            {isQuotaExhausted && (
              <p className="text-sm text-destructive">
                Daily DM limit reached. Try again tomorrow.
              </p>
            )}

            {sendableAccounts.length === 0 && (
              <p className="text-sm text-destructive">
                {status?.needs_reconnect
                  ? "Your X DM token has expired. Reconnect your account to create bulk DM jobs again."
                  : "No connected X account with DM access. Connect an account to send bulk DMs."}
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
                  disabled={isSendDisabled}
                  className="gap-2"
                >
                  {isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Send Bulk DMs
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <DraftPickerDialog
        open={draftPickerOpen}
        onOpenChange={setDraftPickerOpen}
        onSelect={(draft) => setMessage(draft.message)}
      />
    </>
  );
}
