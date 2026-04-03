"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ConnectDmButton,
  DmHistoryTable,
  JobsTable,
  SendDmDialog,
  BulkDmDialog,
  DraftMessagesPanel,
  DmEventsPanel,
} from "@/features/xdm/components";
import { useXdmStatus, useDisconnectAccount, useRateLimitStatus } from "@/features/xdm/api";
import { useAudiencesList } from "@/features/audiences/api";
import { useToast } from "@/hooks/use-toast";
import {
  BarChart3,
  ChevronDown,
  Clock,
  Loader2,
  Send,
  ShieldCheck,
  Trash2,
  Users,
} from "@/components/icons";
import type { XdmAccount } from "@/features/xdm/types";

const DISPLAY_RATE_WINDOW_LIMIT = 15;

function AccountCard({ account, onDisconnect, isDisconnecting }: {
  account: XdmAccount;
  onDisconnect: (xId: string) => void;
  isDisconnecting: boolean;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border bg-card p-4">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <span className="font-medium">@{account.x_handle}</span>
          <Badge
            variant="outline"
            className={
              account.needs_reconnect
                ? "text-amber-500 border-amber-500/30"
                : account.dm_connected
                  ? "text-green-400 border-green-400/30"
                  : "text-muted-foreground"
            }
          >
            {account.needs_reconnect
              ? "Reconnect required"
              : account.dm_connected
                ? "Active"
                : "Inactive"}
          </Badge>
        </div>
        <span className="text-xs text-muted-foreground">
          {account.needs_reconnect
            ? account.status_message || "Reconnect this account to resume DM sending."
            : `${account.daily_remaining}/${account.daily_limit} DMs remaining today${account.daily_sent > 0 ? ` (${account.daily_sent} sent)` : ""}`}
        </span>
      </div>
      <Button
        variant="ghost"
        onClick={() => onDisconnect(account.x_id)}
        disabled={isDisconnecting}
        className="text-muted-foreground hover:text-destructive"
      >
        {isDisconnecting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Trash2 className="h-4 w-4" />
        )}
      </Button>
    </div>
  );
}

function ConnectedProfileAvatar({ handle }: { handle: string }) {
  const [imageError, setImageError] = useState(false);
  const avatarSrc = handle
    ? `https://unavatar.io/x/${encodeURIComponent(handle)}?fallback=false`
    : "";

  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-subtle-border bg-primary-card">
      {!imageError && avatarSrc ? (
        <img
          src={avatarSrc}
          alt=""
          className="h-full w-full object-cover"
          onError={() => setImageError(true)}
        />
      ) : (
        <span className="text-xs font-semibold text-secondary-text">
          {handle.charAt(0).toUpperCase()}
        </span>
      )}
    </span>
  );
}

function ConnectedProfilesDropdown({
  accounts,
}: {
  accounts: XdmAccount[];
}) {
  const primaryAccount =
    accounts.find((account) => account.dm_connected && !account.needs_reconnect) ??
    accounts.find((account) => account.dm_connected) ??
    accounts[0];

  return (
    <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-end">
      <ConnectDmButton
        showStatusBadge={false}
        connectLabel="Connect X account"
        reconnectLabel="Reconnect X account"
        connectedButtonLabel="Connect Another"
      />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="dropdown" className="h-auto min-h-12 gap-3 px-3 py-2">
            <ConnectedProfileAvatar handle={primaryAccount?.x_handle ?? ""} />
            <span className="min-w-0 text-left">
              <span className="block truncate text-sm font-medium text-primary-text">
                @{primaryAccount?.x_handle ?? "unknown"}
              </span>
              <span className="block text-xs font-medium text-secondary-text">
                {primaryAccount?.needs_reconnect
                  ? "Reconnect required"
                  : primaryAccount?.dm_connected
                    ? "Connected"
                    : "Inactive"}
              </span>
            </span>
            <ChevronDown className="h-4 w-4 text-tertiary-text" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-[340px] rounded-2xl border border-subtle-border bg-primary-card p-2"
        >
          <div className="px-2 py-1.5">
            <p className="text-xs font-medium uppercase tracking-wide text-tertiary-text">
              Connected profiles
            </p>
          </div>
          <DropdownMenuSeparator className="mx-0 my-1 bg-subtle-border" />
          <div className="flex flex-col gap-2 p-1">
            {accounts.map((account) => (
              <div
                key={account.x_id}
                className="rounded-xl border border-subtle-border bg-secondary-bg px-3 py-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <ConnectedProfileAvatar handle={account.x_handle} />

                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-primary-text">
                        @{account.x_handle}
                      </p>
                      <p className="mt-1 text-xs text-secondary-text">
                        {account.needs_reconnect
                          ? account.status_message || "Reconnect this account to resume DM sending."
                          : `${account.daily_remaining.toLocaleString()}/${account.daily_limit.toLocaleString()} DMs remaining today`}
                      </p>
                    </div>
                  </div>
                  <Badge variant={account.needs_reconnect ? "yellow" : account.dm_connected ? "green" : "subtle"}>
                    {account.needs_reconnect
                      ? "Reconnect"
                      : account.dm_connected
                        ? "Ready"
                        : "Inactive"}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export default function XdmPage() {
  const { data: status } = useXdmStatus();
  const { data: rateLimitData, isFetching: isRateLimitFetching } = useRateLimitStatus();
  const { data: audiencesData } = useAudiencesList();
  const { mutate: disconnectAccount, isPending: isDisconnecting, variables: disconnectingId } = useDisconnectAccount();
  const { toast } = useToast();
  const [sendDmOpen, setSendDmOpen] = useState(false);
  const [bulkDmOpen, setBulkDmOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("send");

  const audiences =
    audiencesData?.audiences?.map((a) => ({
      short_id: a.short_id,
      audience_name: a.audience_name,
    })) ?? [];

  const isConnected = status?.dm_connected ?? false;
  const accounts = status?.accounts ?? [];
  const hasAccounts = accounts.length > 0;
  const tabTriggerClassName =
    "h-7 rounded-full px-3.5 text-sm font-medium whitespace-nowrap text-secondary-text hover:text-primary-text data-[state=active]:bg-secondary-bg data-[state=active]:text-red data-[state=active]:shadow-none";
  const activeAccountsCount = accounts.filter((account) => account.dm_connected && !account.needs_reconnect).length;
  const reconnectAccountsCount = accounts.filter((account) => account.needs_reconnect).length;
  const inactiveAccountsCount = accounts.filter((account) => !account.dm_connected && !account.needs_reconnect).length;
  const rateLimitSnapshots = (rateLimitData ?? []).map((rl) => {
    const account = accounts.find((item) => item.x_id === rl.sender_x_id);
    const resetDate = rl.current_window.resets_at
      ? new Date(rl.current_window.resets_at.replace(" ", "T") + "Z")
      : null;
    const rawLimit = rl.current_window.limit;
    const rawRemaining = rl.current_window.remaining;
    const windowAlreadyReset = resetDate
      ? resetDate < new Date() && rawRemaining >= rawLimit
      : false;
    const used = Math.max(rawLimit - rawRemaining, 0);
    const limit = rawLimit > 0
      ? Math.min(rawLimit, DISPLAY_RATE_WINDOW_LIMIT)
      : rawLimit;
    const remaining = windowAlreadyReset
      ? limit
      : Math.max(limit - used, 0);
    const utilizationPercent = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;

    return {
      senderXId: rl.sender_x_id,
      handle: account?.x_handle ?? rl.sender_x_id,
      remaining,
      limit,
      queued: rl.queued_messages,
      utilizationPercent,
      resetLabel: windowAlreadyReset ? "Window refreshed" : "Next reset",
      resetDisplay: resetDate ? resetDate.toLocaleString() : "Unavailable",
      needsReconnect: account?.needs_reconnect ?? false,
    };
  });
  const totalRemaining = rateLimitSnapshots.length > 0
    ? rateLimitSnapshots.reduce((sum, snapshot) => sum + snapshot.remaining, 0)
    : (status?.total_daily_remaining ?? 0);
  const totalLimit = rateLimitSnapshots.length > 0
    ? rateLimitSnapshots.reduce((sum, snapshot) => sum + snapshot.limit, 0)
    : (status?.total_daily_limit ?? 0);
  const totalQueued = rateLimitSnapshots.reduce((sum, snapshot) => sum + snapshot.queued, 0);
  const totalSent = status?.total_daily_sent ?? 0;
  const quotaUsedPercent = totalLimit > 0
    ? Math.min(100, Math.round(((totalLimit - totalRemaining) / totalLimit) * 100))
    : 0;

  const handleDisconnect = (xId: string) => {
    disconnectAccount(xId, {
      onSuccess: () => {
        toast({
          title: "Account disconnected",
          description: "The X account has been disconnected from DM service.",
        });
      },
      onError: (error) => {
        toast({
          title: "Failed to disconnect",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  };

  return (
    <div className="flex max-w-5xl flex-col gap-6 p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold">X DM Service</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your X direct messaging integration.
          </p>
        </div>
        {hasAccounts ? (
          <ConnectedProfilesDropdown
            accounts={accounts}
          />
        ) : (
          <ConnectDmButton />
        )}
      </div>

      {isConnected ? (
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="w-full"
        >
          <div className="max-w-full overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <TabsList className="table-chip inline-flex h-auto min-w-fit items-center gap-0.5 rounded-full border border-[var(--table-chip-border)] bg-[var(--table-chip-bg)] p-0.5 text-secondary-text shadow-[var(--table-chip-shadow)]">
              <TabsTrigger value="send" className={tabTriggerClassName}>
                Send DM
              </TabsTrigger>
              <TabsTrigger value="chat" className={tabTriggerClassName}>
                Chat
              </TabsTrigger>
              <TabsTrigger value="drafts" className={tabTriggerClassName}>
                Draft Messages
              </TabsTrigger>
              <TabsTrigger value="accounts" className={tabTriggerClassName}>
                Accounts ({accounts.length})
              </TabsTrigger>
              <TabsTrigger value="history" className={tabTriggerClassName}>
                History
              </TabsTrigger>
              <TabsTrigger value="jobs" className={tabTriggerClassName}>
                Bulk Jobs
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="send" className="mt-4">
            <div className="grid gap-4">
              <div className="flex flex-col gap-3">
                <div className="grid gap-3 lg:grid-cols-2">
                  <section className="rounded-xl border border-subtle-border bg-primary-card p-4">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-subtle-border bg-secondary-bg text-blue">
                      <Send className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-lg font-heading font-medium text-primary-text">
                      Send Single DM
                    </h3>
                    <p className="mt-2 text-sm text-secondary-text">
                      Reach one target fast with a focused message flow for direct follow-ups, warm introductions, or quick manual sends.
                    </p>
                    <Button
                      variant="primary"
                      onClick={() => setSendDmOpen(true)}
                      className="mt-4 w-full justify-between"
                    >
                      <span>Open single-send</span>
                      <Send className="h-4 w-4" />
                    </Button>
                  </section>

                  <section className="rounded-xl border border-subtle-border bg-primary-card p-4">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-subtle-border bg-secondary-bg text-green">
                      <Users className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-lg font-heading font-medium text-primary-text">
                      Send Bulk DMs
                    </h3>
                    <p className="mt-2 text-sm text-secondary-text">
                      Launch audience-based sends using the same connected accounts and rate controls already configured in this workspace.
                    </p>
                    <Button
                      variant="primary"
                      onClick={() => setBulkDmOpen(true)}
                      className="mt-4 w-full justify-between"
                    >
                      <span>Open bulk-send</span>
                      <Users className="h-4 w-4" />
                    </Button>
                  </section>
                </div>

                <section className="rounded-2xl border border-subtle-border bg-secondary-bg p-4">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="text-lg font-heading font-medium text-primary-text">
                        Send DM Watch
                      </h2>
                      <p className="text-sm text-secondary-text">
                        Track sent volume, remaining capacity, queue depth, and the next reset window across connected accounts.
                      </p>
                    </div>
                    {isRateLimitFetching && (
                      <div className="inline-flex items-center gap-2 rounded-full border border-subtle-border bg-secondary-bg px-3 py-2 text-sm text-secondary-text">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Refreshing
                      </div>
                    )}
                  </div>

                  <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-xl border border-subtle-border bg-primary-card px-3 py-3">
                      <div className="flex items-center gap-2 text-tertiary-text">
                        <BarChart3 className="h-4 w-4" />
                        <span className="text-xs font-medium uppercase tracking-wide">Remaining</span>
                      </div>
                      <p className="mt-2 text-lg font-heading font-medium text-primary-text">
                        {totalRemaining.toLocaleString()}
                        {totalLimit > 0 ? `/${totalLimit.toLocaleString()}` : ""}
                      </p>
                      <p className="mt-1 text-xs text-secondary-text">
                        {totalLimit > 0
                          ? `${quotaUsedPercent}% used`
                          : "Waiting for live rate window data"}
                      </p>
                    </div>

                    <div className="rounded-xl border border-subtle-border bg-primary-card px-3 py-3">
                      <div className="flex items-center gap-2 text-tertiary-text">
                        <Send className="h-4 w-4" />
                        <span className="text-xs font-medium uppercase tracking-wide">Sent today</span>
                      </div>
                      <p className="mt-2 text-lg font-heading font-medium text-primary-text">
                        {totalSent.toLocaleString()}
                      </p>
                      <p className="mt-1 text-xs text-secondary-text">
                        Across all connected sender accounts
                      </p>
                    </div>

                    <div className="rounded-xl border border-subtle-border bg-primary-card px-3 py-3">
                      <div className="flex items-center gap-2 text-tertiary-text">
                        <ShieldCheck className="h-4 w-4" />
                        <span className="text-xs font-medium uppercase tracking-wide">Accounts ready</span>
                      </div>
                      <p className="mt-2 text-lg font-heading font-medium text-primary-text">
                        {activeAccountsCount.toLocaleString()}
                      </p>
                      <p className="mt-1 text-xs text-secondary-text">
                        {reconnectAccountsCount > 0
                          ? `${reconnectAccountsCount.toLocaleString()} need reconnect`
                          : inactiveAccountsCount > 0
                            ? `${inactiveAccountsCount.toLocaleString()} inactive`
                            : "All connected accounts ready"}
                      </p>
                    </div>

                    <div className="rounded-xl border border-subtle-border bg-primary-card px-3 py-3">
                      <div className="flex items-center gap-2 text-tertiary-text">
                        <Clock className="h-4 w-4" />
                        <span className="text-xs font-medium uppercase tracking-wide">Queue</span>
                      </div>
                      <p className="mt-2 text-lg font-heading font-medium text-primary-text">
                        {totalQueued.toLocaleString()}
                      </p>
                      <p className="mt-1 text-xs text-secondary-text">
                        {rateLimitSnapshots.length > 0
                          ? `${rateLimitSnapshots.length.toLocaleString()} active windows tracked`
                          : "No queued messages right now"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col gap-2">
                    {rateLimitSnapshots.length > 0 ? rateLimitSnapshots.map((snapshot) => (
                      <div
                        key={snapshot.senderXId}
                        className="rounded-xl border border-subtle-border bg-primary-card p-3"
                      >
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="text-base font-medium text-primary-text">
                                @{snapshot.handle}
                              </p>
                              <Badge variant={snapshot.needsReconnect ? "yellow" : "green"}>
                                {snapshot.needsReconnect ? "Reconnect required" : "Active"}
                              </Badge>
                            </div>
                            <p className="mt-1 text-sm text-secondary-text">
                              {snapshot.remaining.toLocaleString()} of {snapshot.limit.toLocaleString()} sends available
                            </p>
                          </div>
                          <div className="grid grid-cols-2 gap-4 lg:text-right">
                            <div>
                              <p className="text-xs font-medium uppercase tracking-wide text-tertiary-text">
                                Queued
                              </p>
                              <p className="mt-1 text-base font-medium text-primary-text">
                                {snapshot.queued.toLocaleString()}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs font-medium uppercase tracking-wide text-tertiary-text">
                                {snapshot.resetLabel}
                              </p>
                              <p className="mt-1 text-base font-medium text-primary-text">
                                {snapshot.resetDisplay}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="mt-3">
                          <div className="flex items-center justify-between text-xs text-tertiary-text">
                            <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                              <span>Window utilization</span>
                              <span>Rate window resets every 15 minutes.</span>
                            </span>
                            <span className="shrink-0">{snapshot.utilizationPercent}% used</span>
                          </div>
                          <div className="mt-2 h-2 rounded-full bg-secondary-bg">
                            <div
                              className={snapshot.utilizationPercent === 0 ? "h-2 rounded-full bg-secondary-bg" : "h-2 rounded-full bg-blue"}
                              style={{ width: `${snapshot.utilizationPercent === 0 ? 100 : snapshot.utilizationPercent}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    )) : (
                      <div className="rounded-xl border border-subtle-border bg-primary-card p-4">
                        <p className="text-sm font-medium text-primary-text">
                          No live rate-limit windows are active yet.
                        </p>
                        <div className="mt-3 grid gap-3 sm:grid-cols-3">
                          <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-tertiary-text">
                              Sent today
                            </p>
                            <p className="mt-1 text-lg font-heading font-medium text-primary-text">
                              {totalSent.toLocaleString()}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-tertiary-text">
                              Remaining
                            </p>
                            <p className="mt-1 text-lg font-heading font-medium text-primary-text">
                              {totalRemaining.toLocaleString()}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-tertiary-text">
                              Daily limit
                            </p>
                            <p className="mt-1 text-lg font-heading font-medium text-primary-text">
                              {totalLimit.toLocaleString()}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              </div>

            </div>
          </TabsContent>

          <TabsContent value="chat" className="mt-4">
            <DmEventsPanel isActive={activeTab === "chat"} />
          </TabsContent>

          <TabsContent value="drafts" className="mt-4">
            <DraftMessagesPanel />
          </TabsContent>

          <TabsContent value="accounts" className="mt-4">
            <div className="flex flex-col gap-3">
              {accounts.map((account) => (
                <AccountCard
                  key={account.x_id}
                  account={account}
                  onDisconnect={handleDisconnect}
                  isDisconnecting={isDisconnecting && disconnectingId === account.x_id}
                />
              ))}
              {accounts.length === 0 && (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No accounts connected. Click &quot;Connect Another&quot; to add an account.
                </p>
              )}
            </div>
          </TabsContent>

          <TabsContent value="history" className="mt-4">
            <DmHistoryTable />
          </TabsContent>

          <TabsContent value="jobs" className="mt-4">
            <JobsTable />
          </TabsContent>
        </Tabs>
      ) : (
        <div className="rounded-lg border bg-card p-8 text-center">
          <p className="mb-4 text-muted-foreground">
            {status?.needs_reconnect
              ? "Your X DM token has expired. Reconnect your account to resume sending messages."
              : "Connect your X account with DM permissions to start sending messages."}
          </p>
          <ConnectDmButton />
        </div>
      )}

      <SendDmDialog open={sendDmOpen} onOpenChange={setSendDmOpen} />
      <BulkDmDialog
        open={bulkDmOpen}
        onOpenChange={setBulkDmOpen}
        audiences={audiences}
      />
    </div>
  );
}
