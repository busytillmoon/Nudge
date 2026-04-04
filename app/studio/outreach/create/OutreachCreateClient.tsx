"use client";

import { useMemo, useState } from "react";
import KolListBuilder from "@/components/KolListBuilder";
import { Stepper } from "@/components/stepper";
import { calculateServiceFee, calculateTotalWithFee, getServiceFeeLabel } from "@/lib/constants";
import {
  BotIcon,
  ChevronLeft,
  ChevronRight,
  PencilIcon,
  Sparkles,
  Users,
} from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

type Recipient = {
  handle: string;
  profile_image_url?: string;
  name?: string;
};

const CREATE_STEPS = [
  { title: "Audience & Message", shortTitle: "Audience" },
  { title: "Pricing & Launch", shortTitle: "Pricing" },
] as const;

const OUTREACH_PRICE_PER_RECIPIENT = 0.2;

const MESSAGE_TEMPLATES = [
  {
    id: "direct-intro",
    title: "Direct intro",
    description: "A short introduction for relevant creators or partners.",
    body:
      "Hey {{handle}}, love the work you're doing around {{topic}}. We're opening a focused campaign and thought you could be a strong fit. Open to a quick look?",
  },
  {
    id: "beta-invite",
    title: "Beta invite",
    description: "Invite people into an early campaign or product push.",
    body:
      "Hi {{handle}}, we're inviting a small group into our next outreach wave for {{product}}. If you're interested, I can share the brief and expected outcomes.",
  },
  {
    id: "collab-angle",
    title: "Collab angle",
    description: "Lead with a value exchange instead of a generic pitch.",
    body:
      "Hey {{handle}}, reaching out because your audience overlaps with the people we're trying to reach for {{campaign}}. We'd love to explore a simple collab if the angle feels relevant to you.",
  },
] as const;

function normalizeRecipients(list: Array<string | Recipient>): Recipient[] {
  return list.map((item) =>
    typeof item === "string"
      ? { handle: item.replace(/^@+/, "").trim() }
      : {
          handle: item.handle.replace(/^@+/, "").trim(),
          profile_image_url: item.profile_image_url,
          name: item.name,
        }
  );
}

function buildAiDraft(prompt: string) {
  const normalizedPrompt = prompt.trim();
  const topic = normalizedPrompt.length > 0 ? normalizedPrompt : "your current focus";

  return `Hey {{handle}}, reaching out because your work seems closely aligned with ${topic}. We're putting together a targeted outreach campaign and thought this could be relevant for you. If you're open, I can share the brief and next steps.`;
}

function RecipientPreview({ recipients }: { recipients: Recipient[] }) {
  if (recipients.length === 0) {
    return (
      <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-subtle-border bg-secondary-bg/50 px-6 py-10 text-center">
        <Users className="mb-4 h-12 w-12 text-tertiary-text" />
        <p className="text-base font-medium text-primary-text">No recipients added yet</p>
        <p className="mt-2 max-w-sm text-sm leading-6 text-secondary-text">
          Use the add flow to import saved lists, paste manual handles, or upload a CSV just like
          the campaign KOL picker.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-subtle-border bg-primary-card">
      <div className="flex items-center justify-between border-b border-subtle-border px-4 py-3">
        <div>
          <p className="text-sm font-medium text-primary-text">Selected recipients</p>
          <p className="text-xs text-secondary-text">
            {recipients.length.toLocaleString()} account{recipients.length === 1 ? "" : "s"} ready
          </p>
        </div>
        <Badge variant="subtle" className="px-3 py-1 text-xs">
          Audience locked for Step 1
        </Badge>
      </div>

      <div className="grid gap-3 p-4 sm:grid-cols-2">
        {recipients.slice(0, 6).map((recipient) => {
          const displayHandle = recipient.handle.replace(/^@+/, "");
          return (
            <article
              key={recipient.handle}
              className="flex items-center gap-3 rounded-xl border border-subtle-border bg-secondary-bg px-3 py-3"
            >
              {recipient.profile_image_url ? (
                <img
                  src={recipient.profile_image_url}
                  alt={displayHandle}
                  className="h-10 w-10 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-full border border-subtle-border bg-primary-card text-sm font-semibold text-secondary-text">
                  {displayHandle.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-primary-text">
                  {recipient.name || `@${displayHandle}`}
                </p>
                <p className="truncate text-xs text-secondary-text">@{displayHandle}</p>
              </div>
            </article>
          );
        })}
      </div>

      {recipients.length > 6 ? (
        <div className="border-t border-subtle-border px-4 py-3 text-sm text-secondary-text">
          +{(recipients.length - 6).toLocaleString()} more recipients selected
        </div>
      ) : null}
    </div>
  );
}

function OutreachCreateClient() {
  const [isAudienceDialogOpen, setIsAudienceDialogOpen] = useState(false);
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [composerMode, setComposerMode] = useState<"templates" | "ai" | "manual">(
    "templates"
  );
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [aiPrompt, setAiPrompt] = useState("");
  const [message, setMessage] = useState("");
  const [currentStep, setCurrentStep] = useState(1);

  const selectedTemplate = useMemo(
    () => MESSAGE_TEMPLATES.find((template) => template.id === selectedTemplateId) ?? null,
    [selectedTemplateId]
  );
  const recipientCount = recipients.length;
  const outreachSubtotal = recipientCount * OUTREACH_PRICE_PER_RECIPIENT;
  const serviceFee = calculateServiceFee(outreachSubtotal);
  const totalAmount = calculateTotalWithFee(outreachSubtotal);

  const canContinue = recipients.length > 0 && message.trim().length > 0;

  return (
    <>
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="blue" className="gap-1.5 px-3 py-1 text-xs">
            <Sparkles className="h-3.5 w-3.5" />
            Outreach builder
          </Badge>
          <h1 className="mt-5 font-heading text-3xl font-semibold tracking-[-0.04em] text-primary-text sm:text-4xl">
            Build your outreach audience and message
          </h1>
          <p className="mt-3 text-sm leading-7 text-secondary-text sm:text-base">
            Step 1 pairs recipient selection on the left with a message composer on the right.
            Step 2 will handle pricing and launch.
          </p>
        </div>

        <div className="mt-8">
          <Stepper
            currentStep={currentStep}
            setCurrentStep={(step) => {
              if (step <= currentStep) {
                setCurrentStep(step);
              }
            }}
            steps={[...CREATE_STEPS]}
          />
        </div>

        {currentStep === 1 ? (
          <div className="mt-10 grid gap-6 lg:grid-cols-[1.05fr_1.2fr]">
            <section className="rounded-[28px] border border-subtle-border bg-primary-card p-5 shadow-[var(--surface-shadow-sm)] sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-heading text-2xl font-semibold text-primary-text">
                    Audience
                  </h2>
                  <p className="mt-2 max-w-md text-sm leading-6 text-secondary-text">
                    Add recipients from saved lists, manual handles, CSV imports, or the existing
                    KOL search flow.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    onClick={() => setIsAudienceDialogOpen(true)}
                    className="rounded-2xl px-5"
                  >
                    Add
                  </Button>
                  {recipients.length > 0 ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsAudienceDialogOpen(true)}
                      className="rounded-2xl px-4"
                    >
                      <PencilIcon className="h-4 w-4" />
                      Edit
                    </Button>
                  ) : null}
                </div>
              </div>

              <div className="mt-6">
                <RecipientPreview recipients={recipients} />
              </div>
            </section>

            <section className="rounded-[28px] border border-subtle-border bg-primary-card p-5 shadow-[var(--surface-shadow-sm)] sm:p-6">
              <div>
                <h2 className="font-heading text-2xl font-semibold text-primary-text">
                  Message
                </h2>
                <p className="mt-2 text-sm leading-6 text-secondary-text">
                  Start from a template, generate a draft with AI, or write manually, then refine
                  the final outreach message below.
                </p>
              </div>

              <Tabs
                value={composerMode}
                onValueChange={(value) =>
                  setComposerMode(value as "templates" | "ai" | "manual")
                }
                className="mt-6"
              >
                <TabsList className="h-auto rounded-full border border-subtle-border bg-secondary-bg p-1">
                  <TabsTrigger value="templates" className="rounded-full px-4">
                    Templates
                  </TabsTrigger>
                  <TabsTrigger value="ai" className="rounded-full px-4">
                    AI Assist
                  </TabsTrigger>
                  <TabsTrigger value="manual" className="rounded-full px-4">
                    Write Manually
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="templates" className="mt-5 space-y-3">
                  {MESSAGE_TEMPLATES.map((template) => (
                    <button
                      key={template.id}
                      type="button"
                      onClick={() => {
                        setSelectedTemplateId(template.id);
                        setMessage(template.body);
                      }}
                      className={`w-full rounded-2xl border px-4 py-4 text-left transition-colors ${
                        selectedTemplateId === template.id
                          ? "border-red bg-secondary-bg"
                          : "border-subtle-border bg-secondary-bg/60 hover:bg-secondary-bg"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-sm font-medium text-primary-text">{template.title}</p>
                          <p className="mt-1 text-sm leading-6 text-secondary-text">
                            {template.description}
                          </p>
                        </div>
                        {selectedTemplateId === template.id ? (
                          <Badge variant="red" className="px-2.5 py-1 text-xs">
                            Selected
                          </Badge>
                        ) : null}
                      </div>
                    </button>
                  ))}
                  {selectedTemplate ? (
                    <div className="rounded-2xl border border-subtle-border bg-secondary-bg/60 p-4 text-sm leading-6 text-secondary-text">
                      {selectedTemplate.body}
                    </div>
                  ) : null}
                </TabsContent>

                <TabsContent value="ai" className="mt-5 space-y-4">
                  <div className="rounded-2xl border border-subtle-border bg-secondary-bg/60 p-4">
                    <div className="mb-3 flex items-center gap-2">
                      <BotIcon className="h-4 w-4 text-blue" />
                      <p className="text-sm font-medium text-primary-text">Generate a first draft</p>
                    </div>
                    <Input
                      value={aiPrompt}
                      onChange={(event) => setAiPrompt(event.target.value)}
                      placeholder="Example: direct intro for AI founders building autonomous agents"
                    />
                    <p className="mt-2 text-xs text-secondary-text">
                      Describe the audience or angle, then generate a draft into the final message
                      box below.
                    </p>
                    <Button
                      type="button"
                      onClick={() => setMessage(buildAiDraft(aiPrompt))}
                      disabled={aiPrompt.trim().length === 0}
                      className="mt-4 rounded-2xl px-5"
                    >
                      Generate AI Draft
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value="manual" className="mt-5">
                  <div className="rounded-2xl border border-subtle-border bg-secondary-bg/60 p-4 text-sm leading-6 text-secondary-text">
                    Start from scratch and write the exact message you want every selected recipient
                    to receive.
                  </div>
                </TabsContent>
              </Tabs>

              <div className="mt-6">
                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor="outreach-message"
                    className="text-sm font-medium text-primary-text"
                  >
                    Final outreach message
                  </label>
                  <span className="text-xs text-secondary-text">
                    {message.trim().length.toLocaleString()} characters
                  </span>
                </div>
                <Textarea
                  id="outreach-message"
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="Write or refine the message that will be sent to this audience."
                  className="mt-2 min-h-[220px] rounded-2xl border-subtle-border bg-secondary-bg/70 p-4 leading-7"
                />
              </div>
            </section>
          </div>
        ) : (
          <section
            aria-label="Outreach pricing step"
            className="mt-10 rounded-[28px] border border-subtle-border bg-primary-card p-6 shadow-[var(--surface-shadow-sm)] sm:p-8"
          >
            <div className="max-w-3xl">
              <p className="font-heading text-4xl font-semibold tracking-[-0.04em] text-primary-text">
                You will reach{" "}
                <span className="text-blue">{recipientCount.toLocaleString()}</span> accounts
              </p>
              <p className="mt-3 text-sm leading-6 text-secondary-text">
                Cost breakdown for the audience you selected in Step 1.
              </p>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <article className="rounded-2xl border border-subtle-border bg-secondary-bg/60 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-secondary-text">
                  Total recipients
                </p>
                <p className="mt-3 font-heading text-3xl font-semibold tracking-[-0.03em] text-primary-text">
                  {recipientCount.toLocaleString()}
                </p>
              </article>

              <article className="rounded-2xl border border-subtle-border bg-secondary-bg/60 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-secondary-text">
                  Price per recipient
                </p>
                <p className="mt-3 font-heading text-3xl font-semibold tracking-[-0.03em] text-primary-text">
                  ${OUTREACH_PRICE_PER_RECIPIENT.toFixed(2)}
                </p>
              </article>

              <article className="rounded-2xl border border-subtle-border bg-secondary-bg/60 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-secondary-text">
                  Outreach total
                </p>
                <p className="mt-3 font-heading text-3xl font-semibold tracking-[-0.03em] text-primary-text">
                  ${outreachSubtotal.toFixed(2)}
                </p>
              </article>

              <article className="rounded-2xl border border-blue/20 bg-blue-bg/40 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-secondary-text">
                  Service fee ({getServiceFeeLabel()})
                </p>
                <p className="mt-3 font-heading text-3xl font-semibold tracking-[-0.03em] text-primary-text">
                  ${serviceFee.toFixed(2)}
                </p>
              </article>
            </div>

            <div className="mt-6 rounded-[24px] border border-subtle-border bg-primary-bg/60 p-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-primary-text">Whole total amount</p>
                  <p className="mt-1 text-sm leading-6 text-secondary-text">
                    Outreach total plus the {getServiceFeeLabel()} platform service fee.
                  </p>
                </div>
                <p className="font-heading text-4xl font-semibold tracking-[-0.04em] text-primary-text">
                  ${totalAmount.toFixed(2)}
                </p>
              </div>
            </div>
          </section>
        )}

        <div className="mt-8 flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => setCurrentStep((step) => Math.max(1, step - 1))}
            disabled={currentStep === 1}
            className="rounded-2xl px-5"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </Button>

          <Button
            type="button"
            onClick={() => setCurrentStep((step) => Math.min(2, step + 1))}
            disabled={currentStep === 1 ? !canContinue : true}
            className="rounded-2xl px-5"
          >
            {currentStep === 2 ? "Start Campaign" : "Continue"}
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Dialog open={isAudienceDialogOpen} onOpenChange={setIsAudienceDialogOpen}>
        <DialogContent
          className="max-h-[85vh] max-w-6xl overflow-y-auto rounded-2xl border border-subtle-border bg-primary-bg p-0"
          onEscapeKeyDown={(event) => event.preventDefault()}
          onPointerDownOutside={(event) => event.preventDefault()}
          onInteractOutside={(event) => event.preventDefault()}
        >
          <DialogHeader className="border-b border-subtle-border px-6 py-4">
            <DialogTitle>Build your outreach audience</DialogTitle>
            <DialogDescription>
              Import saved lists, manual handles, or CSV recipients into this outreach campaign.
            </DialogDescription>
          </DialogHeader>

          <KolListBuilder
            mode="eligibility"
            existingList={recipients}
            onApply={(kols) => {
              setRecipients(normalizeRecipients(kols as Array<string | Recipient>));
            }}
            onClose={() => setIsAudienceDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

export { OutreachCreateClient };
