"use client";

import { X } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectChevronDown,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { BuilderNode, InspectorContentProps } from "../core/types";
import { AudienceHandlesPreview } from "./AudienceHandlesPreview";

function isPolicyNode(node: BuilderNode) {
  return node.kind === "policy.execution";
}

export function InspectorPanel({
  open,
  node,
  view,
  form,
  audiences,
  onFormPatch,
  onClose,
  onRunWorkflow,
  runPayloadHandles,
  setRunPayloadHandles,
  runCandidatesJson,
  setRunCandidatesJson,
  runPending,
  onSavePolicy,
  policyDirty,
  policySaving,
  embedded = false,
}: InspectorContentProps & { open: boolean; embedded?: boolean }) {
  return (
    <aside
      className={cn(
        embedded
          ? "h-full w-full bg-secondary-bg"
          : "absolute top-0 right-0 h-full w-[360px] border-l border-subtle-border bg-secondary-bg transition-transform duration-200 z-20",
        embedded
          ? ""
          : open
            ? "translate-x-0"
            : "translate-x-full pointer-events-none",
      )}
      aria-hidden={embedded ? false : !open}
    >
      {node && (
        <>
          <div className="p-4 border-b border-subtle-border flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-primary-text">{view.title}</h3>
              <p className="text-xs text-secondary-text mt-1">{view.description}</p>
            </div>
            <Button variant="ghost" size="icon-sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="p-4 space-y-4">
            {view.section === "audience" && (
              <>
                <Select
                  value={form.audience_source_kind}
                  onValueChange={(value) =>
                    onFormPatch({
                      audience_source_kind: value as "saved_list" | "manual_handles",
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                    <SelectChevronDown />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="saved_list">Saved-by-You list</SelectItem>
                    <SelectItem value="manual_handles">Manual handles</SelectItem>
                  </SelectContent>
                </Select>

                {form.audience_source_kind === "saved_list" ? (
                  <>
                    <Select
                      value={form.audience_id || "none"}
                      onValueChange={(value) =>
                        onFormPatch({
                          audience_id: value === "none" ? "" : value,
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Choose audience list" />
                        <SelectChevronDown />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No list selected</SelectItem>
                        {audiences.map((audience) => (
                          <SelectItem key={audience.short_id} value={audience.short_id}>
                            {audience.audience_name} ({audience.items_count})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-secondary-text">
                      {form.audience_id
                        ? "List selected. Recipients resolve fresh at run time."
                        : "Select a list to enable Saved-by-You audience mode."}
                    </p>
                    {form.audience_id && (
                      <AudienceHandlesPreview
                        audienceId={form.audience_id}
                        audiences={audiences}
                      />
                    )}
                  </>
                ) : (
                  <Textarea
                    value={form.manual_handles_text}
                    onChange={(event) =>
                      onFormPatch({
                        manual_handles_text: event.target.value,
                      })
                    }
                    className="min-h-28"
                    placeholder="@alice, @bob or newline separated"
                  />
                )}
              </>
            )}

            {view.section === "delivery" && (
              <div className="flex items-center justify-between rounded-md border border-subtle-border px-3 h-10 bg-primary-bg">
                <span className="text-sm text-primary-text">Send alerts to Telegram</span>
                <Switch
                  checked={form.telegram_alerts_enabled}
                  onCheckedChange={(value) =>
                    onFormPatch({ telegram_alerts_enabled: value })
                  }
                />
              </div>
            )}

            {view.section === "strategy" && (
              <Textarea
                value={form.message_template}
                onChange={(event) =>
                  onFormPatch({
                    message_template: event.target.value,
                  })
                }
                className="min-h-28"
                placeholder={
                  form.workflow_type === "mass_dm"
                    ? "Write DM template. Example: Hey {{name}} ..."
                    : "Write reply policy/context for assistant"
                }
              />
            )}

            {view.section === "policy" && (
              <>
                <Select
                  value={form.execution_mode}
                  onValueChange={(value) =>
                    onFormPatch({
                      execution_mode: value as "manual" | "semi_auto" | "full_auto",
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                    <SelectChevronDown />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manual">Manual</SelectItem>
                    <SelectItem value="semi_auto">Semi Auto</SelectItem>
                    <SelectItem value="full_auto">Full Auto</SelectItem>
                  </SelectContent>
                </Select>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-xs text-secondary-text">Global cap</label>
                    <Input
                      type="number"
                      min={1}
                      value={form.global_daily_cap}
                      onChange={(event) =>
                        onFormPatch({
                          global_daily_cap: Number(event.target.value || 1),
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-secondary-text">Workflow cap</label>
                    <Input
                      type="number"
                      min={1}
                      value={form.workflow_daily_cap}
                      onChange={(event) =>
                        onFormPatch({
                          workflow_daily_cap: Number(event.target.value || 1),
                        })
                      }
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs text-secondary-text">Confidence threshold</label>
                    <span className="text-xs font-medium text-primary-text">
                      {form.confidence_threshold.toFixed(2)}
                    </span>
                  </div>
                  <Slider
                    value={[form.confidence_threshold]}
                    min={0}
                    max={1}
                    step={0.01}
                    onValueChange={(value) =>
                      onFormPatch({
                        confidence_threshold: Number(value[0] || 0),
                      })
                    }
                  />
                </div>

                <div className="flex items-center justify-between rounded-md border border-subtle-border px-3 h-10 bg-primary-bg">
                  <span className="text-sm text-primary-text">Auto reply</span>
                  <Switch
                    checked={form.auto_reply_enabled}
                    onCheckedChange={(value) =>
                      onFormPatch({
                        auto_reply_enabled: value,
                      })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  {policyDirty ? (
                    <Badge variant="yellow">Unsaved policy changes</Badge>
                  ) : (
                    <Badge variant="green">Policy saved</Badge>
                  )}
                  <Button
                    
                    onClick={onSavePolicy}
                    disabled={!policyDirty || policySaving}
                  >
                    {policySaving ? "Saving..." : "Save Policy"}
                  </Button>
                </div>
              </>
            )}

            {view.section === "outcomes" && (
              <>
                {form.workflow_type === "mass_dm" ? (
                  <Textarea
                    value={runPayloadHandles}
                    onChange={(event) => setRunPayloadHandles(event.target.value)}
                    className="min-h-24"
                    placeholder="@handle1, @handle2 or newline separated"
                  />
                ) : (
                  <Textarea
                    value={runCandidatesJson}
                    onChange={(event) => setRunCandidatesJson(event.target.value)}
                    className="min-h-28 font-mono text-xs"
                    placeholder='[{"target_author_handle":"jack","target_tweet_id":"123"}]'
                  />
                )}
                <Button className="w-full" onClick={onRunWorkflow} disabled={runPending}>
                  {runPending ? "Running..." : "Run Workflow"}
                </Button>
              </>
            )}

            {isPolicyNode(node) && (
              <p className="text-xs text-secondary-text">
                Policy fields require explicit save. Other editor fields autosave.
              </p>
            )}
          </div>
        </>
      )}
    </aside>
  );
}
