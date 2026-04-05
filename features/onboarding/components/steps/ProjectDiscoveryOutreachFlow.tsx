"use client";

import { type ReactNode, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getServiceFeeLabel } from "@/lib/constants";
import { TransactionModal } from "@/features/campaign/components/transaction-modal";
import { useUser } from "@/lib/auth/context/user-context";
import { useOnboardingDmCampaignLauncher } from "@/features/onboarding/hooks/useOnboardingDmCampaignLauncher";
import { useToast } from "@/hooks/use-toast";
import {
  calculateOutreachBudgetSummary,
  findOutreachTemplate,
  normalizeOutreachBudget,
  OUTREACH_BUDGET_PRESETS,
  OUTREACH_MESSAGE_TEMPLATES,
  OUTREACH_PRICE_PER_DM,
  type OutreachMessageTemplateId,
} from "@/features/outreach/model";

interface ProjectDiscoveryOutreachFlowProps {
  handle: string;
  accountCount?: number | null;
}

type SelectedTemplateState =
  | { kind: "preset"; templateId: OutreachMessageTemplateId }
  | { kind: "custom" }
  | null;

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatCount(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function AssistantBubble({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="animate-in fade-in-0 slide-in-from-bottom-4 duration-500">
      <div className="flex gap-3">
        <Avatar className="mt-0.5 h-10 w-10 border border-subtle-border bg-primary-card">
          <AvatarFallback className="bg-primary-card p-0">
            <img
              src="/icons/nudge/nudge-mark.svg"
              alt="Nudge"
              width={24}
              height={24}
              className="h-6 w-6"
            />
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-primary-text">Nudge</p>
          {children}
        </div>
      </div>
    </div>
  );
}

function UserBubble({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="animate-in fade-in-0 slide-in-from-right-4 duration-500 flex justify-end">
      <div className="max-w-[460px] rounded-[28px] border border-subtle-border bg-secondary-bg px-4 py-3 shadow-[var(--shadow-xs)]">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-tertiary-text">
          You
        </p>
        <div className="mt-2 text-sm leading-6 text-primary-text">{children}</div>
      </div>
    </div>
  );
}

export function ProjectDiscoveryOutreachFlow({
  handle,
  accountCount,
}: ProjectDiscoveryOutreachFlowProps) {
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useUser();
  const dmCampaignLauncher = useOnboardingDmCampaignLauncher();
  const [isPlannerOpen, setIsPlannerOpen] = useState(false);
  const [selectedBudget, setSelectedBudget] = useState<number | null>(null);
  const [customBudget, setCustomBudget] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState<SelectedTemplateState>(null);
  const [customTemplateBody, setCustomTemplateBody] = useState("");

  const budgetSummary = useMemo(
    () => (selectedBudget ? calculateOutreachBudgetSummary(selectedBudget) : null),
    [selectedBudget]
  );
  const selectedPresetTemplate = useMemo(
    () =>
      selectedTemplate?.kind === "preset"
        ? findOutreachTemplate(selectedTemplate.templateId)
        : null,
    [selectedTemplate]
  );
  const trimmedCustomTemplateBody = customTemplateBody.trim();
  const selectedTemplateLabel =
    selectedTemplate?.kind === "custom"
      ? "Custom message"
      : selectedPresetTemplate?.title ?? null;
  const selectedTemplateBody =
    selectedTemplate?.kind === "custom"
      ? trimmedCustomTemplateBody
      : selectedPresetTemplate?.body ?? null;
  const hasWallet = Boolean(
    user?.evm_wallet?.trim() ||
      user?.solana_wallet?.trim() ||
      user?.celo_wallet?.trim() ||
      user?.algorand_wallet?.trim()
  );
  const reachableProfiles = budgetSummary
    ? accountCount
      ? Math.min(accountCount, budgetSummary.recipientCount)
      : budgetSummary.recipientCount
    : 0;

  const applyBudget = (value: number) => {
    const normalized = normalizeOutreachBudget(value);
    if (normalized < OUTREACH_PRICE_PER_DM) {
      return;
    }

    setSelectedBudget(normalized);
    setCustomBudget(normalized.toFixed(2));
  };

  const handleCustomBudgetApply = () => {
    const parsed = Number(customBudget);
    if (!Number.isFinite(parsed)) {
      return;
    }

    applyBudget(parsed);
  };

  const handleSelectPresetTemplate = (templateId: OutreachMessageTemplateId) => {
    setSelectedTemplate({ kind: "preset", templateId });
  };

  const handleCustomTemplateChange = (value: string) => {
    setCustomTemplateBody(value);
  };

  const handleSelectCustomTemplate = () => {
    if (!trimmedCustomTemplateBody) {
      return;
    }

    setSelectedTemplate({ kind: "custom" });
  };

  const handleConnectWallet = () => {
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(
        "wallet_return_path",
        `${window.location.pathname}${window.location.search}`
      );
    }

    router.push("/add-wallets");
  };

  const handleLaunchCampaign = () => {
    if (!budgetSummary || !selectedTemplateBody) {
      return;
    }

    void dmCampaignLauncher.launchCampaign({
      handle,
      budgetAmount: budgetSummary.subtotal,
      messageTemplate: selectedTemplateBody,
      recipientCount: reachableProfiles,
    });
  };

  const handleSaveAsDraft = () => {
    if (!budgetSummary || !selectedTemplateBody) {
      return;
    }

    try {
      const draft = {
        handle,
        budgetAmount: budgetSummary.subtotal,
        serviceFee: budgetSummary.serviceFee,
        totalAmount: budgetSummary.totalAmount,
        recipientCount: reachableProfiles,
        messageTemplate: selectedTemplateBody,
        templateLabel: selectedTemplateLabel,
        savedAt: new Date().toISOString(),
      };

      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          "dopamyn.outreach-draft",
          JSON.stringify(draft)
        );
      }

      toast({
        title: "Draft saved",
        description: "Your outreach plan is saved. Pick it up any time from Home.",
      });

      router.push("/home");
    } catch {
      toast({
        title: "Couldn't save draft",
        description: "Please try again or launch the campaign directly.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-5">
      <AssistantBubble>
        <p className="mt-1 text-[15px] leading-7 text-primary-text">
          If you want to target these ICP profiles next, outreach is priced at{" "}
          <span className="font-semibold text-primary-text">{formatCurrency(OUTREACH_PRICE_PER_DM)}</span>{" "}
          per DM.
        </p>
        <div className="mt-4 rounded-[24px] border border-subtle-border bg-primary-card/80 p-4">
          <div className="flex flex-wrap gap-2">
            <Badge variant="blue">Outreach planner</Badge>
            {accountCount ? (
              <Badge variant="subtle">~{formatCount(accountCount)} ICP matches ready</Badge>
            ) : (
              <Badge variant="yellow">Match count still syncing</Badge>
            )}
          </div>
          <p className="mt-3 text-sm leading-6 text-secondary-text">
            Pick an outreach spend, choose a message template, then I&apos;ll guide you
            to the next step.
          </p>
          {!isPlannerOpen ? (
            <div className="mt-4">
              <Button type="button" onClick={() => setIsPlannerOpen(true)} className="rounded-2xl px-5">
                Start outreach planning
              </Button>
            </div>
          ) : null}
        </div>
      </AssistantBubble>

      {isPlannerOpen ? (
        <AssistantBubble>
          <p className="mt-1 text-[15px] leading-7 text-primary-text">
            How much do you want to spend on outreach?
          </p>
          <div className="mt-4 rounded-[24px] border border-subtle-border bg-primary-card/80 p-4">
            <div className="flex flex-wrap gap-2">
              {OUTREACH_BUDGET_PRESETS.map((amount) => {
                const isSelected = selectedBudget === amount;
                return (
                  <button
                    key={amount}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => applyBudget(amount)}
                    className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                      isSelected
                        ? "border-red bg-red text-inverse-text"
                        : "border-subtle-border bg-secondary-bg text-primary-text hover:bg-primary-card"
                    }`}
                  >
                    {formatCurrency(amount)}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <Input
                inputMode="decimal"
                value={customBudget}
                onChange={(event) => setCustomBudget(event.target.value)}
                placeholder="Custom budget in USD"
                aria-label="Custom outreach budget"
                className="rounded-2xl border-subtle-border bg-secondary-bg/70"
              />
              <Button
                type="button"
                variant="outline"
                onClick={handleCustomBudgetApply}
                disabled={normalizeOutreachBudget(Number(customBudget || "0")) < OUTREACH_PRICE_PER_DM}
                className="rounded-2xl px-5"
              >
                Apply budget
              </Button>
            </div>

            {budgetSummary ? (
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <article className="rounded-2xl border border-subtle-border bg-secondary-bg/70 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-secondary-text">
                    Outreach spend
                  </p>
                  <p className="mt-2 text-2xl font-heading font-semibold text-primary-text">
                    {formatCurrency(budgetSummary.subtotal)}
                  </p>
                </article>
                <article className="rounded-2xl border border-subtle-border bg-secondary-bg/70 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-secondary-text">
                    Estimated DMs
                  </p>
                  <p className="mt-2 text-2xl font-heading font-semibold text-primary-text">
                    {formatCount(reachableProfiles)}
                  </p>
                </article>
                <article className="rounded-2xl border border-blue/20 bg-blue-bg/35 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-secondary-text">
                    Total with {getServiceFeeLabel()} service fee
                  </p>
                  <p className="mt-2 text-2xl font-heading font-semibold text-primary-text">
                    {formatCurrency(budgetSummary.totalAmount)}
                  </p>
                </article>
              </div>
            ) : null}
          </div>
        </AssistantBubble>
      ) : null}

      {budgetSummary ? (
        <>
          <UserBubble>
            <p>I want to spend {formatCurrency(budgetSummary.subtotal)} on outreach.</p>
          </UserBubble>

          <AssistantBubble>
            <p className="mt-1 text-[15px] leading-7 text-primary-text">
              Pick a preset template message for this ICP campaign, or write your own.
            </p>
            <div className="mt-4 space-y-3 rounded-[24px] border border-subtle-border bg-primary-card/80 p-4">
              {OUTREACH_MESSAGE_TEMPLATES.map((template) => {
                const isSelected =
                  selectedTemplate?.kind === "preset" &&
                  selectedTemplate.templateId === template.id;
                return (
                  <button
                    key={template.id}
                    type="button"
                    onClick={() => handleSelectPresetTemplate(template.id)}
                    className={`w-full rounded-[22px] border px-4 py-4 text-left transition-colors ${
                      isSelected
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
                      {isSelected ? (
                        <Badge variant="red" className="px-2.5 py-1 text-xs">
                          Selected
                        </Badge>
                      ) : null}
                    </div>
                    <p className="mt-3 text-sm leading-6 text-secondary-text">{template.body}</p>
                  </button>
                );
              })}

              <div
                className={`rounded-[22px] border p-4 transition-colors ${
                  selectedTemplate?.kind === "custom"
                    ? "border-red bg-secondary-bg"
                    : "border-subtle-border bg-secondary-bg/60"
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-primary-text">Write your own</p>
                    <p className="mt-1 text-sm leading-6 text-secondary-text">
                      Enter a custom outreach message. Use <code>{"{{handle}}"}</code> anywhere
                      you want the recipient handle injected.
                    </p>
                  </div>
                  {selectedTemplate?.kind === "custom" ? (
                    <Badge variant="red" className="px-2.5 py-1 text-xs">
                      Selected
                    </Badge>
                  ) : null}
                </div>
                <Textarea
                  value={customTemplateBody}
                  onChange={(event) => handleCustomTemplateChange(event.target.value)}
                  aria-label="Custom message template"
                  placeholder="Hey {{handle}}, we'd love to tell you about our next campaign."
                  className="mt-4 min-h-[140px] rounded-[20px] border-subtle-border bg-primary-card/80"
                />
                <div className="mt-4 flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleSelectCustomTemplate}
                    disabled={!trimmedCustomTemplateBody}
                    className="rounded-2xl px-5"
                  >
                    Use custom message
                  </Button>
                </div>
              </div>
            </div>
          </AssistantBubble>
        </>
      ) : null}

      {selectedTemplateBody && selectedTemplateLabel && budgetSummary ? (
        <>
          <UserBubble>
            <p>
              {selectedTemplate?.kind === "custom"
                ? "Use my custom message."
                : `Use the ${selectedTemplateLabel} template.`}
            </p>
          </UserBubble>

          <AssistantBubble>
            <p className="mt-1 text-[15px] leading-7 text-primary-text">
              Your outreach plan is ready.
            </p>
            <div className="mt-4 rounded-[24px] border border-subtle-border bg-primary-card/80 p-4">
              <div className="flex flex-wrap gap-2">
                <Badge variant="green">{formatCount(reachableProfiles)} DMs planned</Badge>
                <Badge variant="subtle">{selectedTemplateLabel}</Badge>
                {!hasWallet ? <Badge variant="yellow">Wallet needed to launch</Badge> : null}
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <article className="rounded-2xl border border-subtle-border bg-secondary-bg/70 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-secondary-text">
                    Outreach spend
                  </p>
                  <p className="mt-2 text-2xl font-heading font-semibold text-primary-text">
                    {formatCurrency(budgetSummary.subtotal)}
                  </p>
                </article>
                <article className="rounded-2xl border border-subtle-border bg-secondary-bg/70 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-secondary-text">
                    Service fee
                  </p>
                  <p className="mt-2 text-2xl font-heading font-semibold text-primary-text">
                    {formatCurrency(budgetSummary.serviceFee)}
                  </p>
                </article>
                <article className="rounded-2xl border border-blue/20 bg-blue-bg/35 p-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-secondary-text">
                    Total amount
                  </p>
                  <p className="mt-2 text-2xl font-heading font-semibold text-primary-text">
                    {formatCurrency(budgetSummary.totalAmount)}
                  </p>
                </article>
              </div>

              <div className="mt-5 rounded-2xl border border-subtle-border bg-secondary-bg/70 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-secondary-text">
                  Template message
                </p>
                <p className="mt-2 text-sm leading-6 text-secondary-text">
                  {selectedTemplateBody}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                {!hasWallet ? (
                  <Button
                    type="button"
                    onClick={handleConnectWallet}
                    className="rounded-2xl px-5"
                  >
                    Connect wallet
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={handleLaunchCampaign}
                    disabled={dmCampaignLauncher.isSubmitting}
                    className="rounded-2xl px-5"
                  >
                    Launch campaign
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedBudget(null)}
                  className="rounded-2xl px-5"
                >
                  Change budget
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleSaveAsDraft}
                  className="rounded-2xl px-5"
                >
                  Skip and save as draft
                </Button>
              </div>
            </div>
          </AssistantBubble>
        </>
      ) : null}

      <TransactionModal
        isOpen={dmCampaignLauncher.isTransactionModalOpen}
        onClose={dmCampaignLauncher.closeTransactionModal}
        steps={dmCampaignLauncher.transactionSteps}
        error={dmCampaignLauncher.transactionError}
        onRetry={dmCampaignLauncher.retryLaunch}
      />
    </div>
  );
}
