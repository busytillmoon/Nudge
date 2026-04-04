"use client";

import { X } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  PageHeader,
  PageHeaderIconChip,
} from "@/components/ui/page-header";
import {
  DopamynSettingsPage,
  type DopamynSettingsPageTabId,
} from "@/features/settings/components/DopamynSettings";
import { useRouter, useSearchParams } from "next/navigation";
import { syncSidebarCollapsed } from "@/lib/sidebar-state";

function getDefaultSettingsTab(
  tabParam: string | null,
): DopamynSettingsPageTabId {
  if (
    tabParam === "general" ||
    tabParam === "subscription" ||
    tabParam === "connectors" ||
    tabParam === "privacy"
  ) {
    return tabParam;
  }

  if (tabParam === "sessions") {
    return "privacy";
  }

  if (tabParam === "subscriptions") {
    return "subscription";
  }

  if (
    tabParam === "account" ||
    tabParam === "profile" ||
    tabParam === "transactions" ||
    tabParam === "capabilities"
  ) {
    return "general";
  }

  return "general";
}

export default function SettingsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const defaultTab = getDefaultSettingsTab(searchParams.get("tab"));
  const closeSettings = () => {
    syncSidebarCollapsed(false);

    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }

    router.push("/");
  };

  return (
    <div
      className="fixed inset-0 z-50 overlay-scrim-soft backdrop-blur-sm"
      data-testid="settings-overlay"
    >
      <button
        type="button"
        aria-label="Close settings"
        className="absolute inset-0"
        onClick={closeSettings}
      />

      <div className="relative z-10 flex h-full w-full items-center justify-center overflow-hidden p-4 sm:p-5 lg:p-6">
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-overlay-title"
          className="floating-surface relative flex h-[calc(100vh-6rem)] max-h-[760px] w-full max-w-[1080px] flex-col overflow-hidden rounded-[32px] border border-card-border"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="border-b border-subtle-border px-5 py-4 sm:px-8 sm:py-5">
            <PageHeader
              title={
                <span
                  id="settings-overlay-title"
                  className="flex items-center gap-2.5"
                >
                  <PageHeaderIconChip
                    iconSrc="/dopamynsymbols/gear.svg"
                    className="bg-red-bg text-red"
                  />
                  Settings
                </span>
              }
              className="mb-0"
              reserveDescriptionSpace={false}
              action={
                <Button
                  type="button"
                  variant="tertiary"
                  size="icon"
                  aria-label="Close settings panel"
                  className="rounded-full"
                  onClick={closeSettings}
                >
                  <X className="h-4 w-4" />
                </Button>
              }
            />
          </div>

          <div className="min-h-0 flex-1 overflow-hidden px-5 pb-5 pt-4 sm:px-8 sm:pb-6 sm:pt-5">
            <DopamynSettingsPage defaultTab={defaultTab} />
          </div>
        </section>
      </div>
    </div>
  );
}
