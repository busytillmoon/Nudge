// Environment variables
export const DOMAIN = process.env.NEXT_PUBLIC_APP_URL || "https://dopamyn.fun";

export const BASE_URL =
  process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

// API Configuration
// Using Next.js API routes for server-side security
export const API_BASE_URL = "/api";

export const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://app.dopamyn.fun";

// Keep old name for backward compatibility
export const CREDBUZZ_API_URL =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL ||
  "http://localhost:8000";

export const CREDBUZZ_ACCOUNT = process.env.NEXT_PUBLIC_CREDBUZZ_ACCOUNT!;

export const OWNER_SOLANA_ADDRESS =
  process.env.NEXT_PUBLIC_OWNER_SOLANA_ADDRESS!;

export const SOLANA_USDC_MINT = process.env.NEXT_PUBLIC_SOLANA_USDC_MINT!;

// Campaign Configuration
let SERVICE_FEE_PERCENT = 0.1;
let MIN_REWARD_POOL = 10;
let MIN_REWARD_PER_WINNER = 0.2;
let MIN_REWARD_PER_TASK = 0.1;
let MIN_REWARD_PER_DAY = 10;
let MIN_REWARD_PER_4HOURS = 10;
let MIN_DM_REWARD_PER_ACTION = 0.2; // Minimum USDC reward per DM/reply action (relaxed to 0 in dev)
export const MIN_DM_REWARD_DISPLAY = 0.2; // Production floor shown in UI — never overridden by env
const enviroment = process.env.NEXT_PUBLIC_ENVIRONMENT || "production";
if (enviroment === "development") {
  SERVICE_FEE_PERCENT = .10; // 10% service fee (0.10 = 10%, set to 0 for no fee)
  MIN_REWARD_POOL = 0; // Minimum reward pool in USDC
  MIN_REWARD_PER_WINNER = 0; // Base minimum reward per winner in USDC
  MIN_REWARD_PER_TASK = 0; // Minimum additional reward per task per user in USDC
  MIN_REWARD_PER_DAY = 0; // DOLLAR
  MIN_REWARD_PER_4HOURS = 0; // DOLLAR
  MIN_DM_REWARD_PER_ACTION = 0;
}

//for dev testing
// export const SERVICE_FEE_PERCENT = 0; // 10% service fee (0.10 = 10%, set to 0 for no fee)
// export const MIN_REWARD_POOL = 0; // Minimum reward pool in USDC
// export const MIN_REWARD_PER_WINNER = 0; // Base minimum reward per winner in USDC
// export const MIN_REWARD_PER_TASK = 0; // Minimum additional reward per task per user in USDC
// export const MIN_REWARD_PER_DAY = 0; // DOLLAR
// export const MIN_REWARD_PER_4HOURS = 0; // DOLLAR

// Referral / earnings configuration
// Minimum pending USD per token before referral rewards can be claimed
export const MIN_REFERRAL_CLAIM_USD = 1.0;

// AI Content Lab Configuration
// Set to false to disable AI content generation and directly redirect to X
export const ENABLE_AI_CONTENT_LAB = true;
export const ENABLE_AI_ASSIST_TAB = false;
// Helper functions for service fee calculations
export const calculateServiceFee = (amount: number): number => {
  return amount * SERVICE_FEE_PERCENT;
};

export const calculateTotalWithFee = (amount: number): number => {
  return amount * (1 + SERVICE_FEE_PERCENT);
};

export const getServiceFeeLabel = (): string => {
  return `${(SERVICE_FEE_PERCENT * 100).toFixed(0)}%`;
};

/**
 * Privy React SDK validates `appId` as a string of exactly 25 characters.
 * When `.env.local` is missing `NEXT_PUBLIC_PRIVY_APP_ID`, local dev would pass `""` and crash.
 * This placeholder satisfies the length check so the app can boot; set a real app ID from
 * https://dashboard.privy.io for working wallet flows.
 */
export const PRIVY_APP_ID_DEV_PLACEHOLDER = "cldev_localhost_plc_xxxxx";

export function resolvePrivyAppId(
  envValue: string | undefined,
  nodeEnv: string | undefined,
): string {
  const trimmed = envValue?.trim() ?? "";
  if (trimmed.length === 25) return trimmed;
  if (nodeEnv === "development" && trimmed === "") {
    return PRIVY_APP_ID_DEV_PLACEHOLDER;
  }
  return trimmed;
}

export function isPrivyAppIdWellFormed(appId: string): boolean {
  return typeof appId === "string" && appId.length === 25;
}

export {
  SERVICE_FEE_PERCENT,
  MIN_REWARD_POOL,
  MIN_REWARD_PER_WINNER,
  MIN_REWARD_PER_TASK,
  MIN_REWARD_PER_DAY,
  MIN_REWARD_PER_4HOURS,
  MIN_DM_REWARD_PER_ACTION,
};
