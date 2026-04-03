"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useUser } from "@/lib/auth/context/user-context";
import { useTwitterDatabaseSync } from "@/hooks/useTwitterDatabaseSync";
import { isAuthenticationErrorMessage } from "@/lib/auth-error";
import { Button } from "@/components/ui/button";
import {
  getSubscriptionPlans,
  createSubscriptionPayment,
  getSubscriptionStatus,
  type SubscriptionPlan,
} from "@/features/subscriptions/api";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "@/components/icons";

function formatDuration(duration: string): string {
  if (duration === "1month") return "1 Month";
  if (duration === "3months") return "3 Months";
  return duration;
}

function formatPrice(price: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(price);
}

export default function SubscriptionPage() {
  const { refreshUser } = useUser();
  const { isAuthenticated, login } = useTwitterDatabaseSync();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [status, setStatus] = useState<{ is_active: boolean; dopamyn_plan_tier: string | null; subscription_expires_at: string | null } | null>(null);
  const [loading, setLoading] = useState(true);
  const [subscribingPlanId, setSubscribingPlanId] = useState<string | null>(null);

  const success = searchParams.get("success");
  const cancelled = searchParams.get("cancel");

  useEffect(() => {
    if (success === "1") {
      toast({ title: "Payment successful", description: "Your subscription has been activated." });
      refreshUser();
      window.history.replaceState({}, "", "/subscription");
    }
    if (cancelled === "1") {
      toast({ title: "Payment cancelled", description: "You can subscribe anytime.", variant: "destructive" });
      window.history.replaceState({}, "", "/subscription");
    }
  }, [success, cancelled, toast, refreshUser]);

  useEffect(() => {
    if (!isAuthenticated) return;

    async function load() {
      try {
        const [plansData, statusData] = await Promise.all([
          getSubscriptionPlans(),
          getSubscriptionStatus().catch(() => null),
        ]);
        setPlans(plansData);
        if (statusData) setStatus(statusData);
      } catch (e) {
        const message = e instanceof Error ? e.message : "Please try again.";
        if (isAuthenticationErrorMessage(message)) {
          setPlans([]);
          setStatus(null);
          return;
        }
        toast({
          title: "Failed to load plans",
          description: message,
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [isAuthenticated, toast]);

  const handleSubscribe = async (planId: string) => {
    setSubscribingPlanId(planId);
    try {
      const { invoice_url } = await createSubscriptionPayment(planId);
      if (invoice_url) {
        window.location.href = invoice_url;
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : "Please try again.";
      if (isAuthenticationErrorMessage(message)) {
        toast({
          title: "Account connection required",
          description: "Please reconnect your 𝕏 account in Settings, then try again.",
        });
        setSubscribingPlanId(null);
        return;
      }
      toast({
        title: "Failed to create payment",
        description: message,
        variant: "destructive",
      });
      setSubscribingPlanId(null);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen-minus-header flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-xl font-semibold text-primary-text mb-2">Sign in to subscribe</h1>
          <p className="text-secondary-text mb-4">Connect with Twitter to access Basic plans.</p>
          <Button onClick={login}>Sign in</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen-minus-header rounded-2xl bg-secondary-bg px-4 py-8 sm:px-6 sm:py-10">
      <div>
        <h1 className="text-2xl font-heading font-bold text-primary-text mb-2">Upgrade Your Plan</h1>
        <p className="text-secondary-text mb-8">
          Unlock advanced analytics, priority support, and exclusive tools.
        </p>

        {status?.is_active && (
          <div className="mb-6 p-4 rounded-lg bg-green/10 border border-green/30 text-green">
            <p className="font-medium">You have an active Basic subscription</p>
            {status.dopamyn_plan_tier && status.subscription_expires_at && (
              <p className="text-sm opacity-90">
                Expires: {new Date(status.subscription_expires_at).toLocaleDateString()}
              </p>
            )}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-secondary-text" />
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {plans.map((plan) => (
              <div
                key={plan.plan_id}
                className="p-6 rounded-xl border border-subtle-border bg-primary-card hover:border-primary-border transition-colors"
              >
                <h2 className="text-lg font-heading font-semibold text-primary-text">
                  {plan.description || formatDuration(plan.duration)}
                </h2>
                <p className="mt-2 text-2xl font-heading font-bold text-primary-text">
                  {formatPrice(plan.price_usd, plan.currency)}
                </p>
                <p className="mt-1 text-sm text-secondary-text">
                  {formatDuration(plan.duration)} Basic access
                </p>
                <Button
                  className="mt-4 w-full"
                  variant="primary"
                  disabled={!!subscribingPlanId || status?.is_active}
                  onClick={() => handleSubscribe(plan.plan_id)}
                >
                  {subscribingPlanId === plan.plan_id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : status?.is_active ? (
                    "Active"
                  ) : (
                    "Subscribe"
                  )}
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
