export type AgentDmRecipient = {
  handle: string;
  displayName?: string | null;
  firstName?: string | null;
  profileImageUrl?: string | null;
  company?: string | null;
  region?: string | null;
  isVerified?: boolean;
  primaryTag?: string | null;
  tags?: string[];
  followers?: number | null;
  smartFollowers?: number | null;
  averageViews?: number | null;
};

export type AgentDmDraftBatch = {
  batchId: string;
  sourceType: "followers" | "directory";
  sourceHandle: string;
  objective: string;
  tone?: string | null;
  warning?: string | null;
  messageTemplate: string;
  recipients: AgentDmRecipient[];
  createdAt: string;
};

const NON_PERSON_FIRST_NAME_TOKENS = new Set([
  "admin",
  "agency",
  "ai",
  "alpha",
  "analyst",
  "builder",
  "ceo",
  "community",
  "crypto",
  "cto",
  "defi",
  "dev",
  "developer",
  "engineer",
  "founder",
  "fund",
  "growth",
  "kol",
  "labs",
  "marketing",
  "official",
  "project",
  "protocol",
  "research",
  "studio",
  "team",
  "trader",
  "vc",
  "ventures",
]);

export const DM_PERSONALIZATION_DEFAULTS: Record<string, string> = {
  first_name: "there",
};

export function deriveRecipientFirstName(
  displayName?: string | null,
  handle?: string | null
): string | null {
  const rawDisplayName = displayName?.trim();
  if (!rawDisplayName) return null;

  const normalizedHandle = handle?.trim().replace(/^@+/, "").toLowerCase() ?? "";
  const normalizedDisplayName = rawDisplayName.replace(/^@+/, "").toLowerCase();
  const looksHandleLike =
    rawDisplayName === rawDisplayName.toLowerCase() || rawDisplayName.includes("_");
  if (
    normalizedHandle &&
    normalizedDisplayName === normalizedHandle &&
    looksHandleLike
  ) {
    return null;
  }

  const tokens = rawDisplayName
    .replace(/\([^)]*\)/g, " ")
    .split(/\s+/)
    .map((token) => token.trim().replace(/^[^A-Za-z]+|[^A-Za-z'-]+$/g, ""))
    .filter(Boolean);

  const candidate = tokens[0];
  if (!candidate) return null;
  if (candidate.includes("_")) return null;
  if (!/^[A-Za-z][A-Za-z'-]*$/.test(candidate)) return null;
  if (candidate.length > 2 && candidate === candidate.toUpperCase()) return null;
  if (NON_PERSON_FIRST_NAME_TOKENS.has(candidate.toLowerCase())) return null;

  return candidate;
}

export function buildDmPersonalizationRecord(
  recipient: AgentDmRecipient
): Record<string, string> {
  const twitterName = recipient.displayName?.trim() || recipient.handle;
  const firstName =
    recipient.firstName?.trim() ||
    deriveRecipientFirstName(recipient.displayName, recipient.handle);

  return {
    author_handle: recipient.handle,
    twitter_name: twitterName,
    ...(firstName ? { first_name: firstName } : {}),
  };
}
