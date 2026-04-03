"use client";

import { DopamynSettings } from "@/features/settings/components/DopamynSettings";

interface SubscriptionGateOverlayProps {
  onClose?: () => void;
  loadingState?: {
    title: string;
    description: string;
  };
}

export function SubscriptionGateOverlay({
  onClose,
  loadingState,
}: SubscriptionGateOverlayProps) {
  return (
    <DopamynSettings
      mode="overlay"
      defaultTab="subscriptions"
      onClose={loadingState ? undefined : onClose}
      loadingState={loadingState}
      overlayBackdropClassName="bg-black/60"
    />
  );
}
