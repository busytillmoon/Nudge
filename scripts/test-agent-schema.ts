/**
 * Unit test for the agent tool's filter preprocessing logic.
 *
 * Tests that common LLM mistakes are silently corrected before Zod validation.
 * Run with: npx tsx scripts/test-agent-schema.ts
 */

// ---------------------------------------------------------------------------
// Copy of the preprocessing logic (mirrors lib/agent/tools/search-directory.ts)
// We inline it here so this script has zero imports / no Next.js dependency
// ---------------------------------------------------------------------------

const FIELD_ID_ALIASES: Record<string, string> = {
  followers_count: "followers",
  follower_count: "followers",
  following_count: "followings_count",
  followings: "followings_count",
  quality: "quality_score",
  score_quality: "quality_score",
  avg_views_7d: "average_views_7day",
  avg_views_30d: "average_views_30day",
  avg_views: "average_views_30day",
  tweets_30d: "total_tweets_30day",
  engagements_30d: "total_engagements_30day",
  tag: "tags",
  profession_type: "profession",
  professions: "profession",
  roles: "role",
  companies: "company",
  locations: "location",
  departments: "department",
  projects: "project",
  narratives: "narrative",
  type: "entity_type",
  account_type: "entity_type",
};

function preprocessFilter(raw: unknown): unknown {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw;
  const obj = { ...(raw as Record<string, unknown>) };

  if (obj["field"] !== undefined && obj["fieldId"] === undefined) {
    obj["fieldId"] = obj["field"];
    delete obj["field"];
  }

  if (typeof obj["fieldId"] === "string") {
    const alias = FIELD_ID_ALIASES[obj["fieldId"]];
    if (alias) obj["fieldId"] = alias;
  }

  if (obj["kind"] === "categorical") {
    if (obj["values"] === undefined && obj["value"] !== undefined) {
      const rawVal = obj["value"];
      if (typeof rawVal === "string") {
        obj["values"] = rawVal.split(",").map((s) => s.trim()).filter(Boolean);
      } else if (Array.isArray(rawVal)) {
        obj["values"] = rawVal;
      }
      delete obj["value"];
    } else if (typeof obj["values"] === "string") {
      obj["values"] = (obj["values"] as string)
        .split(",").map((s) => s.trim()).filter(Boolean);
    }
  }

  return obj;
}

// ---------------------------------------------------------------------------
// Test runner
// ---------------------------------------------------------------------------

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (e: any) {
    console.log(`  ✗ ${name}`);
    console.log(`    → ${e.message}`);
    failed++;
  }
}

function sortedJSON(val: unknown): string {
  if (Array.isArray(val)) return `[${val.map(sortedJSON).join(",")}]`;
  if (val && typeof val === "object") {
    const sorted = Object.keys(val as object)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${sortedJSON((val as any)[k])}`);
    return `{${sorted.join(",")}}`;
  }
  return JSON.stringify(val);
}

function expect(actual: unknown) {
  return {
    toEqual(expected: unknown) {
      const a = sortedJSON(actual);
      const e = sortedJSON(expected);
      if (a !== e) throw new Error(`Expected ${e}\n    Got     ${a}`);
    },
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

console.log("\nAgent filter preprocessing tests\n");

test("passes valid filter unchanged", () => {
  const input = { kind: "categorical", fieldId: "tags", operator: "includes_any", values: ["vc"] };
  expect(preprocessFilter(input)).toEqual(input);
});

test("maps `field` → `fieldId`", () => {
  const input = { kind: "categorical", field: "tags", operator: "includes_any", values: ["vc"] };
  expect(preprocessFilter(input)).toEqual(
    { kind: "categorical", fieldId: "tags", operator: "includes_any", values: ["vc"] }
  );
});

test("maps comma string `value` → `values` array for categorical", () => {
  const input = { kind: "categorical", fieldId: "tags", operator: "includes_any", value: "founder,crypto" };
  expect(preprocessFilter(input)).toEqual(
    { kind: "categorical", fieldId: "tags", operator: "includes_any", values: ["founder", "crypto"] }
  );
});

test("maps `field` AND fixes `value` → `values` together (the exact LLM bug from event stream)", () => {
  const input = { kind: "categorical", field: "tags", operator: "includes_any", value: "founder,crypto" };
  expect(preprocessFilter(input)).toEqual(
    { kind: "categorical", fieldId: "tags", operator: "includes_any", values: ["founder", "crypto"] }
  );
});

test("maps fieldId alias: followers_count → followers", () => {
  const input = { kind: "numeric", fieldId: "followers_count", operator: "gte", value: 5000 };
  expect(preprocessFilter(input)).toEqual(
    { kind: "numeric", fieldId: "followers", operator: "gte", value: 5000 }
  );
});

test("maps fieldId alias: follower_count → followers", () => {
  const input = { kind: "numeric", fieldId: "follower_count", operator: "lte", value: 50000 };
  expect(preprocessFilter(input)).toEqual(
    { kind: "numeric", fieldId: "followers", operator: "lte", value: 50000 }
  );
});

test("maps fieldId alias: locations → location", () => {
  const input = { kind: "categorical", fieldId: "locations", operator: "includes_any", values: ["USA"] };
  expect(preprocessFilter(input)).toEqual(
    { kind: "categorical", fieldId: "location", operator: "includes_any", values: ["USA"] }
  );
});

test("maps field + followers_count alias together", () => {
  const input = { kind: "numeric", field: "followers_count", operator: "gte", value: 5000 };
  expect(preprocessFilter(input)).toEqual(
    { kind: "numeric", fieldId: "followers", operator: "gte", value: 5000 }
  );
});

test("handles `values` as a string (splits by comma)", () => {
  const input = { kind: "categorical", fieldId: "tags", operator: "includes_any", values: "vc,founder" };
  expect(preprocessFilter(input)).toEqual(
    { kind: "categorical", fieldId: "tags", operator: "includes_any", values: ["vc", "founder"] }
  );
});

test("does not modify numeric filters (keeps value as-is)", () => {
  const input = { kind: "numeric", fieldId: "quality_score", operator: "gte", value: 70 };
  expect(preprocessFilter(input)).toEqual(input);
});

test("does not touch non-object input", () => {
  expect(preprocessFilter("string")).toEqual("string");
  expect(preprocessFilter(null)).toEqual(null);
  expect(preprocessFilter([1, 2])).toEqual([1, 2]);
});

// Simulate the exact LLM payload from the failed event stream
test("handles the exact LLM payload that failed in production", () => {
  const llmFilters = [
    { kind: "categorical", field: "tags", operator: "includes_any", value: "founder,crypto" },
    { kind: "categorical", field: "entity_type", operator: "includes_any", value: "person" },
    { kind: "numeric", field: "followers_count", operator: "gte", value: 5000 },
    { kind: "numeric", field: "followers_count", operator: "lte", value: 50000 },
    { kind: "categorical", field: "location", operator: "includes_any", value: "USA,Canada" },
  ];

  const processed = llmFilters.map(preprocessFilter);

  expect(processed).toEqual([
    { kind: "categorical", fieldId: "tags", operator: "includes_any", values: ["founder", "crypto"] },
    { kind: "categorical", fieldId: "entity_type", operator: "includes_any", values: ["person"] },
    { kind: "numeric", fieldId: "followers", operator: "gte", value: 5000 },
    { kind: "numeric", fieldId: "followers", operator: "lte", value: 50000 },
    { kind: "categorical", fieldId: "location", operator: "includes_any", values: ["USA", "Canada"] },
  ]);
});

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------

console.log(`\n${passed + failed} tests: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
