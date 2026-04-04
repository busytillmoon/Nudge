import { calculateServiceFee, calculateTotalWithFee } from "@/lib/constants";

export const OUTREACH_PRICE_PER_DM = 0.1;

export const OUTREACH_BUDGET_PRESETS = [50, 200, 1000, 2000] as const;

export const OUTREACH_MESSAGE_TEMPLATES = [
  {
    id: "direct-intro",
    title: "Direct intro",
    description: "A short introduction for relevant creators or partners.",
    body:
      "Hey {{handle}}, love the work you're doing. We're opening a focused campaign and thought you could be a strong fit. Open to a quick look?",
  },
  {
    id: "beta-invite",
    title: "Beta invite",
    description: "Invite people into an early campaign or product push.",
    body:
      "Hi {{handle}}, we're inviting a small group into our next outreach wave. If you're interested, I can share the brief and expected outcomes.",
  },
  {
    id: "collab-angle",
    title: "Collab angle",
    description: "Lead with a value exchange instead of a generic pitch.",
    body:
      "Hey {{handle}}, reaching out because your audience feels like a strong fit for who we're trying to reach. We'd love to explore a simple collab if the angle feels relevant to you.",
  },
] as const;

export type OutreachMessageTemplate = (typeof OUTREACH_MESSAGE_TEMPLATES)[number];
export type OutreachMessageTemplateId = OutreachMessageTemplate["id"];

export function findOutreachTemplate(templateId: string | null | undefined) {
  if (!templateId) {
    return null;
  }

  return OUTREACH_MESSAGE_TEMPLATES.find((template) => template.id === templateId) ?? null;
}

export function normalizeOutreachBudget(value: number) {
  if (!Number.isFinite(value)) {
    return 0;
  }

  const rounded = Math.round(value * 100) / 100;
  return rounded > 0 ? rounded : 0;
}

export function calculateOutreachBudgetSummary(budget: number) {
  const subtotal = normalizeOutreachBudget(budget);
  const recipientCount = Math.floor(subtotal / OUTREACH_PRICE_PER_DM);
  const serviceFee = calculateServiceFee(subtotal);
  const totalAmount = calculateTotalWithFee(subtotal);

  return {
    subtotal,
    recipientCount,
    serviceFee,
    totalAmount,
  };
}
