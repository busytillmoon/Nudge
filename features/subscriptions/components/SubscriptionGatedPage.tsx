"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useSubscriptionGate } from "../hooks/useSubscriptionGate";
import { SubscriptionGateOverlay } from "./SubscriptionGateOverlay";
import { SubscriptionLoadingCard } from "./SubscriptionLoadingCard";
import { SubscriptionPreviewSurface } from "./SubscriptionPreviewSurface";
import { useUser } from "@/lib/auth/context/user-context";
import { Sparkles, PartyPopper, ArrowRight } from "@/components/icons";
import { Button } from "@/components/ui/button";
import * as DialogPrimitive from "@radix-ui/react-dialog";

interface SubscriptionGatedPageProps {
  children: React.ReactNode;
  mockContent: React.ReactNode;
}

const SUBSCRIPTION_CHECKING_STATE = {
  title: "Checking your subscription status",
  description:
    "If your plan is active, we'll unlock this page right away. Otherwise, we'll show the available plans next.",
};

export function SubscriptionGatedPage({
  children,
  mockContent,
}: SubscriptionGatedPageProps) {
  const { isSubscribed, isLoading } = useSubscriptionGate();
  const { refreshUser } = useUser();
  const searchParams = useSearchParams();
  const [hasMounted, setHasMounted] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  // Handle return from payment gateway
  const success = searchParams.get("success");
  useEffect(() => {
    if (success === "1") {
      setShowSuccess(true);
      refreshUser();
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [success, refreshUser]);

  if (!hasMounted || isLoading) {
    return (
      <div className="min-h-[calc(100vh-56px)] bg-primary-bg px-4 py-10 md:px-6 md:py-12">
        <SubscriptionLoadingCard
          title={SUBSCRIPTION_CHECKING_STATE.title}
          description={SUBSCRIPTION_CHECKING_STATE.description}
        />
      </div>
    );
  }

  // Success overlay after payment
  if (showSuccess) {
    return (
      <>
        {children}
        <SuccessOverlay onClose={() => setShowSuccess(false)} />
      </>
    );
  }

  if (!isSubscribed) {
    return (
      <div className="relative">
        <SubscriptionPreviewSurface>{mockContent}</SubscriptionPreviewSurface>

        {dismissed ? (
          /* Banner to reopen overlay */
          <div className="fixed inset-x-0 bottom-6 flex justify-center z-40 pointer-events-none">
            <div className="pointer-events-auto flex items-center gap-3 px-5 py-3 rounded-full bg-primary-card border border-subtle-border shadow-lg">
              <Sparkles className="w-4 h-4 text-red shrink-0" />
              <span className="text-sm text-primary-text font-medium">
                Subscribe to unlock this feature
              </span>
              <Button
                
                variant="default"
                className="ml-1"
                onClick={() => setDismissed(false)}
              >
                View Plans
              </Button>
            </div>
          </div>
        ) : (
          <SubscriptionGateOverlay onClose={() => setDismissed(true)} />
        )}
      </div>
    );
  }

  return <>{children}</>;
}

// ---------------------------------------------------------------------------
// Success Overlay — shown after payment completes
// ---------------------------------------------------------------------------

function SuccessOverlay({ onClose }: { onClose: () => void }) {
  const FEATURES = [
    "Common Audience analysis",
    "CRM & directory access",
    "Competitor tracking",
    "Priority support",
  ];

  return (
    <DialogPrimitive.Root open={true} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content className="fixed left-[50%] top-[50%] z-50 translate-x-[-50%] translate-y-[-50%] w-[92vw] max-w-[440px] rounded-xl border border-subtle-border bg-primary-card shadow-2xl p-8 text-center data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95">
          <DialogPrimitive.Title className="sr-only">
            Subscription activated
          </DialogPrimitive.Title>
          <DialogPrimitive.Description className="sr-only">
            Review the premium features unlocked by your active subscription.
          </DialogPrimitive.Description>
          {/* Confetti-style icon */}
          <div className="mx-auto w-16 h-16 rounded-full bg-green/10 flex items-center justify-center mb-5">
            <PartyPopper className="w-8 h-8 text-green" />
          </div>

          <h2 className="text-xl font-bold text-primary-text mb-2">
            You&apos;re all set!
          </h2>
          <p className="text-sm text-secondary-text mb-6">
            Your subscription is now active. Here&apos;s what you&apos;ve unlocked:
          </p>

          {/* Unlocked features */}
          <div className="text-left space-y-2 mb-6">
            {FEATURES.map((feature) => (
              <div key={feature} className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-red shrink-0" />
                <span className="text-sm text-primary-text">{feature}</span>
              </div>
            ))}
          </div>

          <Button className="w-full" onClick={onClose}>
            Get Started <ArrowRight className="w-4 h-4 ml-1" />
          </Button>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
