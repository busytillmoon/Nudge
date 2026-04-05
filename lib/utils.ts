import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function truncateAddress(
  address: string,
  startLength = 6,
  endLength = 4,
) {
  if (!address) return "";
  return `${address.slice(0, startLength)}...${address.slice(-endLength)}`;
}

export async function copyToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    console.error("Failed to copy text: ", err);
    return false;
  }
}

export function formatNumber(num: number, decimals: number = 1): string {
  if (num === 0) return "0";

  const absNum = Math.abs(num);
  const sign = num < 0 ? "-" : "";

  if (absNum >= 1e9) {
    return `${sign}${(absNum / 1e9).toFixed(decimals)}B`;
  } else if (absNum >= 1e6) {
    return `${sign}${(absNum / 1e6).toFixed(decimals)}M`;
  } else if (absNum >= 1e3) {
    return `${sign}${(absNum / 1e3).toFixed(decimals)}K`;
  } else {
    return `${sign}${absNum.toFixed(decimals)}`;
  }
}

/**
 * formatting the number and the unit together (like "5 days").
 *
 * @param unitName 'day' | 'hour' | 'mile' | 'kilogram'
 *
 * @example
 * formatPlural(2, "day") -> "2 days"
 */
export function formatPlural(value: number, unitName: string) {
  if (value <= 1) {
    return `${value} ${unitName}`;
  }

  return `${value} ${unitName}s`;
}

/**
 * Format small USD amounts gracefully.
 *
 * Examples:
 * - 12.345   -> "12.35"
 * - 0.5321   -> "0.532"
 * - 0.00234  -> "0.0023"
 * - 0.00034  -> "0.0003"
 * - 0.00001  -> "<0.0001"
 */
export function formatUsdAmount(value: number): string {
  const num = Number(value) || 0;
  const abs = Math.abs(num);

  if (abs === 0) return "0";

  const sign = num < 0 ? "-" : "";

  if (abs >= 1) {
    return `${sign}${abs.toFixed(2)}`;
  }

  if (abs >= 0.01) {
    return `${sign}${abs.toFixed(3)}`;
  }

  if (abs >= 0.0001) {
    return `${sign}${abs.toFixed(4)}`;
  }

  return `${sign}<0.0001`;
}

export function formatCompactNumber(num: number, decimals: number = 1): string {
  if (num === 0) return "0";

  const absNum = Math.abs(num);
  const sign = num < 0 ? "-" : "";

  if (absNum >= 1e12) {
    return `${sign}${(absNum / 1e12).toFixed(decimals)}T`;
  } else if (absNum >= 1e9) {
    return `${sign}${(absNum / 1e9).toFixed(decimals)}B`;
  } else if (absNum >= 1e6) {
    return `${sign}${(absNum / 1e6).toFixed(decimals)}M`;
  } else if (absNum >= 1e3) {
    return `${sign}${(absNum / 1e3).toFixed(decimals)}K`;
  } else {
    return `${sign}${absNum.toFixed(decimals)}`;
  }
}

export function truncateTweetId(
  tweetId: string | null | undefined,
  startLength = 6,
  endLength = 4,
) {
  if (!tweetId) return "-";
  return tweetId.slice(0, startLength) + "..." + tweetId.slice(-endLength);
}

export function truncateName(name: string, maxLength: number = 11): string {
  if (name.length <= maxLength) return name;
  return name.slice(0, maxLength) + "...";
}

/**
 * Generate transaction URL based on chain type and transaction hash
 * @param chain - The chain type ("base" or "solana")
 * @param txHash - The transaction hash
 * @returns The explorer URL for the transaction
 */
export function getTransactionUrl(chain: string, txHash: string): string {
  if (!txHash) return "";

  // Default to base if chain is not specified (for backward compatibility)
  if (!chain || chain === "base") {
    // Ensure hash has 0x prefix for Base
    const prefixedHash = txHash.startsWith("0x") ? txHash : `0x${txHash}`;
    return `https://basescan.org/tx/${prefixedHash}`;
  } else if (chain === "solana-devnet") {
    // Solana transaction hash doesn't need 0x prefix
    return `https://solscan.io/tx/${txHash}?cluster=devnet`;
  } else if (chain === "solana-mainnet" || chain === "solana") {
    // Solana transaction hash doesn't need 0x prefix
    return `https://solscan.io/tx/${txHash}`;
  } else if (chain === "hedera-testnet" || chain === "hedera") {
    const normalizedHash = txHash.startsWith("0x") ? txHash : `0x${txHash}`;
    return `https://hashscan.io/testnet/transaction/${normalizedHash}`;
  }

  // Fallback to base for unknown chain types
  const prefixedHash = txHash.startsWith("0x") ? txHash : `0x${txHash}`;
  return `https://basescan.org/tx/${prefixedHash}`;
}

/**
 * Check if the app is running in standalone mode (pwa)
 * @returns true if the app is running in standalone mode (pwa), false otherwise
 */
export function getIsPwa() {
  if (typeof window === "undefined") return false;

  return window.matchMedia("(display-mode: standalone)").matches;
}

/**
 * Detect the device type based on User-Agent
 * @returns 'iphone' | 'android' | 'desktop'
 */
export function getDeviceType(): "iphone" | "android" | "desktop" {
  if (typeof window === "undefined") return "desktop";

  const userAgent = window.navigator.userAgent.toLowerCase();

  if (/iphone|ipad|ipod/.test(userAgent)) {
    return "iphone";
  }

  if (/android/.test(userAgent)) {
    return "android";
  }

  // Default to desktop for all other cases
  return "desktop";
}

/**
 * create a query string from an object.
 * Values are NOT pre-encoded—URLSearchParams.toString() encodes them (avoids double-encoding e.g. founder/ceo).
 */
export function createQS(obj: Record<string, unknown>) {
  const entries = Object.entries(obj)
    .filter(([key, value]) => value !== undefined)
    .map(([key, value]) => [key, String(value)]);

  return new URLSearchParams(entries).toString();
}
createQS.fromUrlSearchParams = function (url: URLSearchParams) {
  return Object.fromEntries(url.entries()) as Record<string, string>;
};
createQS.fromUrl = function (url: string) {
  return createQS.fromUrlSearchParams(new URLSearchParams(url));
};

export function invariant(cond: unknown, msg: string = ""): asserts cond {
  if (!cond) {
    throw new Error("Assertion failed" + msg);
  }
}

export function openXProfile(handle: string) {
  window.open(`https://x.com/${handle}`, "_blank");
}

/**
 * @description
 * an exhaustive function that leverages the never type to produce a compile-time error if a switch/if-else chain doesn't handle all cases of a discriminated union:
 * 
 * @example
 * function handleTask(task: TTask) {
 *   switch (task.task_type) {
 *     case "follow": return ...;
 *     case "retweet": return ...;
 *     // If a new task_type is added to TTask but not handled here,
 *     // TypeScript errors on the default case:
 *     default: return exhaustive(task);
 *     //                         ^^^^ Type 'TTelegramJoin' is not assignable to type 'never'
 *   }                                                                                                                                                                                               │            
 * }
 */
export function exhaustive(value: never, message?: string): never {
  throw new Error(message ?? `Unhandled value: ${value}`);
}
export function noop(...args: unknown[]) {
  void args;
}

/** Vercel-style adjective-noun word lists for generateAnonymousDisplayName */
const ANONYMOUS_ADJECTIVES = [
  "happy", "brave", "swift", "cosy", "calm", "bold", "wise", "bright",
  "clear", "gentle", "lucky", "quick", "still", "wild", "warm", "cool",
] as const;
const ANONYMOUS_NOUNS = [
  "cloud", "tiger", "sunset", "river", "meadow", "forest", "ocean", "star",
  "wave", "stone", "dawn", "frost", "spark", "path", "grove", "mist",
] as const;

const ANON_DISPLAY_KEY = "dopamyn_anon_display";

/**
 * Generate a Vercel-style anonymous display name (e.g. "happy-cloud") when no handle is available.
 * Uses seed for determinism when provided; otherwise persists in sessionStorage per session.
 */
export function getAnonymousDisplayName(seed?: string): string {
  let idx: number;
  if (seed && typeof window !== "undefined") {
    const hash = seed.split("").reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 0);
    idx = Math.abs(hash);
  } else if (typeof window !== "undefined") {
    const stored = sessionStorage.getItem(ANON_DISPLAY_KEY);
    if (stored) return stored;
    idx = Math.floor(Math.random() * (ANONYMOUS_ADJECTIVES.length * ANONYMOUS_NOUNS.length));
  } else {
    idx = 0;
  }

  const adjIdx = idx % ANONYMOUS_ADJECTIVES.length;
  const nounIdx = Math.floor(idx / ANONYMOUS_ADJECTIVES.length) % ANONYMOUS_NOUNS.length;
  const name = `${ANONYMOUS_ADJECTIVES[adjIdx]}-${ANONYMOUS_NOUNS[nounIdx]}`;

  if (typeof window !== "undefined" && !seed) {
    sessionStorage.setItem(ANON_DISPLAY_KEY, name);
  }
  return name;
}
