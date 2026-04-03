"use client";

import Link from "next/link";
import {
  ArrowRight,
  MessageSquare,
  Send,
} from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import {
  PageBody,
  PageScrollArea,
  PageSection,
  PageViewport,
} from "@/components/ui/page-shell";
import { ConnectDmButton } from "@/features/xdm/components";
import { useXdmStatus } from "@/features/xdm/api";

export function IntegrationsClient() {
  const { data: status } = useXdmStatus();

  const isConnected = status?.dm_connected ?? false;
  const needsReconnect = status?.needs_reconnect ?? false;
  const accounts = status?.accounts ?? [];

  const statusBadge = needsReconnect
    ? { label: "Action needed", variant: "yellow" as const }
    : isConnected
      ? { label: "Ready to send", variant: "green" as const }
      : { label: "Connect to start", variant: "blue" as const };

  return (
    <PageViewport>
      <PageSection>
        <PageHeader
          title="Integrations"
          description="Connect the tools that power outreach so your team can launch faster from one place."
          reserveDescriptionSpace={false}
        />
      </PageSection>

      <PageBody>
        <PageScrollArea>
          <div className="page-stack">
            <section className="section-surface">
              <div className="flex flex-col gap-5">
                <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                  <div className="flex gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-secondary-bg text-primary-text">
                      <MessageSquare className="h-5 w-5" />
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-heading font-medium text-primary-text">
                          𝕏 DM Service
                        </h2>
                        <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
                      </div>

                      <p className="mt-2 max-w-2xl text-sm text-secondary-text">
                        Send single or bulk X DMs, message watchlists, and manage accounts,
                        drafts, history, and limits in one workspace.
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-start xl:justify-end">
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <ConnectDmButton
                        showStatusBadge={false}
                        connectLabel="Connect X account"
                        reconnectLabel="Reconnect X account"
                        connectedButtonLabel="Add account"
                      />

                      <Button asChild variant="outline" className="gap-2">
                        <Link href="/studio/integrations/xdm">
                          {isConnected ? "Open workspace" : "View setup"}
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 border-t border-subtle-border pt-4 sm:grid-cols-3">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-medium uppercase tracking-wide text-tertiary-text">
                      Connected accounts
                    </span>
                    <span className="text-base font-heading font-medium text-primary-text">
                      {accounts.length}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-medium uppercase tracking-wide text-tertiary-text">
                      Sent today
                    </span>
                    <span className="text-base font-heading font-medium text-primary-text">
                      {status?.total_daily_sent ?? 0}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-medium uppercase tracking-wide text-tertiary-text">
                      Remaining today
                    </span>
                    <span className="text-base font-heading font-medium text-primary-text">
                      {isConnected
                        ? `${status?.total_daily_remaining ?? 0} / ${status?.total_daily_limit ?? 0}`
                        : "Connect to view"}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            <section className="section-surface">
              <div className="flex flex-col gap-5">
                <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                  <div className="flex gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-secondary-bg text-primary-text">
                      <Send className="h-5 w-5" />
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-heading font-medium text-primary-text">
                          TG DM Service
                        </h2>
                        <Badge variant="yellow">Coming soon</Badge>
                      </div>

                      <p className="mt-2 max-w-2xl text-sm text-secondary-text">
                        Telegram DM sending is coming soon. You will be able to connect
                        accounts and manage outreach from Studio.
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-start xl:justify-end">
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <Button variant="secondary" disabled className="gap-2">
                        Coming soon
                      </Button>

                      <Button variant="outline" disabled className="gap-2">
                        Workspace unavailable
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 border-t border-subtle-border pt-4 sm:grid-cols-3">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-medium uppercase tracking-wide text-tertiary-text">
                      Status
                    </span>
                    <span className="text-base font-heading font-medium text-primary-text">
                      Coming soon
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-medium uppercase tracking-wide text-tertiary-text">
                      Accounts
                    </span>
                    <span className="text-base font-heading font-medium text-primary-text">
                      Not available yet
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-medium uppercase tracking-wide text-tertiary-text">
                      Workspace
                    </span>
                    <span className="text-base font-heading font-medium text-primary-text">
                      In preview queue
                    </span>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </PageScrollArea>
      </PageBody>
    </PageViewport>
  );
}
