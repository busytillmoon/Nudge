"use client";

import { useState } from "react";
import { Sparkles } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { SubscriptionGateOverlay } from "./SubscriptionGateOverlay";
import { SubscriptionPreviewSurface } from "./SubscriptionPreviewSurface";

interface GatedTabContentProps {
  children: React.ReactNode;
  isGated: boolean;
}

export function GatedTabContent({ children, isGated }: GatedTabContentProps) {
  const [showOverlay, setShowOverlay] = useState(false);

  if (!isGated) return <>{children}</>;

  return (
    <div className="relative min-h-[300px]">
      <SubscriptionPreviewSurface>
        {children}
      </SubscriptionPreviewSurface>

      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-center p-6 rounded-xl bg-primary-card border border-subtle-border shadow-lg">
          <Sparkles className="w-8 h-8 text-red mx-auto mb-3" />
          <p className="text-sm font-medium text-primary-text mb-1">
            Premium Feature
          </p>
          <p className="text-xs text-secondary-text mb-4">
            Subscribe to unlock this feature.
          </p>
          <Button  onClick={() => setShowOverlay(true)}>
            Subscribe
          </Button>
        </div>
      </div>

      {showOverlay && (
        <SubscriptionGateOverlay onClose={() => setShowOverlay(false)} />
      )}
    </div>
  );
}
