import { convertToNumber } from "@/lib/helper";

export type FilterSuggestionContext = {
  fieldId?: string | null;
  label?: string | null;
  placeholder?: string | null;
};

export type FilterInputSuggestion = {
  value: string;
  label: string;
};

function normalizeContext(context: FilterSuggestionContext): string {
  return `${context.fieldId ?? ""} ${context.label ?? ""}`
    .toLowerCase()
    .replace(/[_()-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function formatCompactNumber(value: number): string {
  if (value >= 1_000_000_000) return `${stripTrailingZeroes(value / 1_000_000_000)}B`;
  if (value >= 1_000_000) return `${stripTrailingZeroes(value / 1_000_000)}M`;
  if (value >= 1_000) return `${stripTrailingZeroes(value / 1_000)}K`;
  return stripTrailingZeroes(value);
}

function stripTrailingZeroes(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1).replace(/\.0$/, "");
}

function dedupeSuggestions(suggestions: FilterInputSuggestion[]): FilterInputSuggestion[] {
  const seen = new Set<string>();
  const next: FilterInputSuggestion[] = [];

  for (const suggestion of suggestions) {
    const normalizedValue = suggestion.value.trim();
    if (!normalizedValue || seen.has(normalizedValue)) continue;
    seen.add(normalizedValue);
    next.push({ ...suggestion, value: normalizedValue });
  }

  return next;
}

function buildNumericSuggestions(values: number[]): FilterInputSuggestion[] {
  return dedupeSuggestions(
    values.map((value) => ({
      value: String(value),
      label: formatCompactNumber(value),
    }))
  );
}

function parsePlaceholderTokens(placeholder?: string | null): string[] {
  if (!placeholder) return [];

  return placeholder
    .replace(/e\.?g\.?/gi, "")
    .split(/[,/]| or /i)
    .map((token) => token.trim())
    .filter(Boolean)
    .filter((token) => !["any", "value", "min", "max"].includes(token.toLowerCase()));
}

function buildPlaceholderNumericSuggestions(placeholder?: string | null): FilterInputSuggestion[] {
  return dedupeSuggestions(
    parsePlaceholderTokens(placeholder)
      .map((token) => {
        const numericValue = convertToNumber(token.replace(/\s+/g, ""));
        if (!Number.isFinite(numericValue) || numericValue <= 0) return null;
        return {
          value: String(numericValue),
          label: token.toUpperCase(),
        } satisfies FilterInputSuggestion;
      })
      .filter((value): value is FilterInputSuggestion => Boolean(value))
  );
}

function buildPlaceholderTextSuggestions(placeholder?: string | null): FilterInputSuggestion[] {
  return dedupeSuggestions(
    parsePlaceholderTokens(placeholder).map((token) => ({
      value: token.replace(/^@/, ""),
      label: token.startsWith("@") ? token : token,
    }))
  );
}

export function getNumericInputSuggestions(
  context: FilterSuggestionContext
): FilterInputSuggestion[] {
  const normalized = normalizeContext(context);
  const placeholderSuggestions = buildPlaceholderNumericSuggestions(context.placeholder);

  if (normalized.includes("quality")) {
    return dedupeSuggestions([
      ...placeholderSuggestions,
      ...buildNumericSuggestions([25, 50, 75, 90, 100]),
    ]);
  }

  if (normalized.includes("score")) {
    return dedupeSuggestions([
      ...placeholderSuggestions,
      ...buildNumericSuggestions([100, 250, 500, 1000, 2500, 5000]),
    ]);
  }

  if (normalized.includes("smart followers") || normalized.includes("smart_followers")) {
    return dedupeSuggestions([
      ...placeholderSuggestions,
      ...buildNumericSuggestions([10, 25, 50, 100, 250, 500, 1000]),
    ]);
  }

  if (
    normalized.includes("followers") &&
    !normalized.includes("authors") &&
    !normalized.includes("following")
  ) {
    return dedupeSuggestions([
      ...placeholderSuggestions,
      ...buildNumericSuggestions([1000, 10000, 50000, 100000, 500000, 1000000]),
    ]);
  }

  if (normalized.includes("authors followed")) {
    return dedupeSuggestions([
      ...placeholderSuggestions,
      ...buildNumericSuggestions([1, 5, 10, 25, 50, 100]),
    ]);
  }

  if (normalized.includes("views")) {
    return dedupeSuggestions([
      ...placeholderSuggestions,
      ...buildNumericSuggestions([1000, 5000, 10000, 50000, 100000, 500000]),
    ]);
  }

  if (
    normalized.includes("engagement") ||
    normalized.includes("likes") ||
    normalized.includes("retweets") ||
    normalized.includes("replies")
  ) {
    return dedupeSuggestions([
      ...placeholderSuggestions,
      ...buildNumericSuggestions([100, 500, 1000, 5000, 10000, 50000]),
    ]);
  }

  if (normalized.includes("tweets")) {
    return dedupeSuggestions([
      ...placeholderSuggestions,
      ...buildNumericSuggestions([5, 10, 25, 50, 100, 250]),
    ]);
  }

  if (normalized.includes("following")) {
    return dedupeSuggestions([
      ...placeholderSuggestions,
      ...buildNumericSuggestions([100, 500, 1000, 5000, 10000]),
    ]);
  }

  if (
    normalized.includes("participants") ||
    normalized.includes("winners") ||
    normalized.includes("influencer") ||
    normalized.includes("vc count") ||
    normalized.includes("venture capitals") ||
    normalized.includes("projects count")
  ) {
    return dedupeSuggestions([
      ...placeholderSuggestions,
      ...buildNumericSuggestions([1, 5, 10, 25, 50, 100]),
    ]);
  }

  if (normalized.includes("reward")) {
    return dedupeSuggestions([
      ...placeholderSuggestions,
      ...buildNumericSuggestions([100, 500, 1000, 5000, 10000]),
    ]);
  }

  return dedupeSuggestions([
    ...placeholderSuggestions,
    ...buildNumericSuggestions([1, 10, 100, 1000, 10000]),
  ]);
}

export function getTextInputSuggestions(
  context: FilterSuggestionContext
): FilterInputSuggestion[] {
  const normalized = normalizeContext(context);
  const placeholderSuggestions = buildPlaceholderTextSuggestions(context.placeholder);

  if (normalized.includes("handle")) {
    return dedupeSuggestions([
      ...placeholderSuggestions,
      { value: "vitalikbuterin", label: "@vitalikbuterin" },
      { value: "a16zcrypto", label: "@a16zcrypto" },
      { value: "paradigm", label: "@paradigm" },
      { value: "base", label: "@base" },
    ]);
  }

  if (normalized.includes("name")) {
    return dedupeSuggestions([
      ...placeholderSuggestions,
      { value: "Vitalik", label: "Vitalik" },
      { value: "Paradigm", label: "Paradigm" },
      { value: "Base", label: "Base" },
      { value: "Solana", label: "Solana" },
    ]);
  }

  if (normalized.includes("company")) {
    return dedupeSuggestions([
      ...placeholderSuggestions,
      { value: "Paradigm", label: "Paradigm" },
      { value: "Coinbase", label: "Coinbase" },
      { value: "Base", label: "Base" },
      { value: "Polygon", label: "Polygon" },
    ]);
  }

  if (normalized.includes("role")) {
    return dedupeSuggestions([
      ...placeholderSuggestions,
      { value: "Founder", label: "Founder" },
      { value: "CTO", label: "CTO" },
      { value: "Product", label: "Product" },
      { value: "Research", label: "Research" },
    ]);
  }

  return placeholderSuggestions;
}
