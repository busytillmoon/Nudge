"use client";

import { OnboardingFlow } from "@/features/onboarding/components/OnboardingFlow";
import { useEffect } from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTwitterAuth } from "@/lib/auth/context/auth-context";
import { Button } from "@/components/ui/button";

export default function OnboardingLabPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useTwitterAuth();
  const [runKey, setRunKey] = useState(0);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/");
    }
  }, [isAuthenticated, isLoading, router]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-primary-bg">
        <div className="text-secondary-text">Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="relative">
      <div className="fixed bottom-6 right-6 z-30">
        <Button variant="secondary" size="sm" className="rounded-full" onClick={() => setRunKey((v) => v + 1)}>
          Restart flow
        </Button>
      </div>
      <OnboardingFlow key={runKey} testMode />
    </div>
  );
}
