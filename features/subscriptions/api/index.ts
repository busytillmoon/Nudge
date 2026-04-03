import { getClerkToken } from "@/lib/auth/clerk-token";

export type SubscriptionPlan = {
  id: number;
  plan_id: string;
  tier: string;
  duration: string;
  price_usd: number;
  currency: string;
  description?: string;
};

export type SubscriptionStatus = {
  dopamyn_plan_tier: string | null;
  subscription_expires_at: string | null;
  is_active: boolean;
};

export type CreatePaymentResponse = {
  payment_id: string;
  invoice_url: string;
};

async function fetchWithAuth(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const token = await getClerkToken();
  if (!token) {
    throw new Error("Not authenticated");
  }
  const headers: HeadersInit = {
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
    ...(options.headers as Record<string, string>),
  };
  return fetch(url, { ...options, headers });
}

async function throwIfNotOk(res: Response): Promise<void> {
  if (res.ok) return;
  const err = await res.json().catch(() => ({} as { error?: string; detail?: string }));
  if (res.status === 401 || res.status === 403) {
    throw new Error("Not authenticated");
  }
  throw new Error(err.error || err.detail || `HTTP ${res.status}`);
}

export async function getSubscriptionPlans(): Promise<SubscriptionPlan[]> {
  const res = await fetchWithAuth("/api/subscriptions/plans");
  await throwIfNotOk(res);
  const data = await res.json();
  return data.result ?? data;
}

export async function createSubscriptionPayment(
  planId: string,
  returnPath?: string
): Promise<CreatePaymentResponse> {
  const res = await fetchWithAuth("/api/subscriptions/create-payment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ plan_id: planId, return_path: returnPath }),
  });
  await throwIfNotOk(res);
  const data = await res.json();
  const result = data.result ?? data;
  return {
    payment_id: result.payment_id,
    invoice_url: result.invoice_url,
  };
}

export async function getSubscriptionStatus(): Promise<SubscriptionStatus> {
  const res = await fetchWithAuth("/api/subscriptions/status");
  await throwIfNotOk(res);
  const data = await res.json();
  return data.result ?? data;
}
