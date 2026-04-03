import { NextRequest, NextResponse } from "next/server";
import {
  normalizeCustomTaskExpectedType,
  toLegacyCustomTaskInputType,
} from "@/lib/custom-task-fields";
import { normalizeXHandle } from "@/lib/x-handle";

const EXTERNAL_API_BASE =
  process.env.NEXT_PUBLIC_CREDBUZZ_API_URL ||
  "https://api.dopamyn.fun";

// Helper function to extract tweet ID from URL or return as-is
function extractTweetId(tweetIdOrUrl: string): string {
  // If it's a URL, extract the ID from it
  const urlMatch = tweetIdOrUrl.match(/\/status\/(\d+)/);
  if (urlMatch) {
    return urlMatch[1];
  }
  // Otherwise, assume it's already an ID
  return tweetIdOrUrl;
}

// Helper function to fetch tweet data from oEmbed API
async function fetchTweetData(
  tweetId: string
): Promise<{ author: string; body: string } | null> {
  try {
    const cleanTweetId = extractTweetId(tweetId);
    const oembedUrl = `https://publish.twitter.com/oembed?url=https://twitter.com/i/status/${cleanTweetId}&omit_script=true`;

    const oembedResponse = await fetch(oembedUrl, {
      headers: {
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(10000),
    });

    if (oembedResponse.ok) {
      const oembedData = await oembedResponse.json();

      if (oembedData.html) {
        // Extract tweet text from HTML
        const tweetText = oembedData.html
          .replace(/<[^>]*>/g, " ") // Remove HTML tags
          .replace(/\s+/g, " ") // Normalize whitespace
          .trim();

        // Extract author handle from author_url
        let authorHandle = "unknown";
        if (oembedData.author_url) {
          try {
            const url = new URL(oembedData.author_url);
            // Extract handle from pathname (e.g., /Dopamyn_fun)
            const pathMatch = url.pathname.match(/\/([^\/]+)$/);
            if (pathMatch && pathMatch[1]) {
              authorHandle = pathMatch[1];
            }
          } catch (error) {
            console.log("Failed to parse author_url:", error);
            // Fallback to author_name if URL parsing fails
            if (oembedData.author_name) {
              const match = oembedData.author_name.match(/@(\w+)/);
              if (match && match[1]) {
                authorHandle = match[1];
              } else {
                authorHandle = oembedData.author_name.replace("@", "").trim();
              }
            }
          }
        }

        if (tweetText) {
          return {
            author: authorHandle,
            body: tweetText,
          };
        }
      }
    }
  } catch (error) {
    console.log("Failed to fetch tweet data from oEmbed:", error);
  }

  return null;
}

// Criteria field mapping based on QuestCriteria Python model
// Maps each criteria type to the appropriate field name and structure
// This ensures we send the correct field based on criteria type:
// - count: for numeric thresholds (min_followers, etc.)
// - locations: for location arrays
// - value: for flexible values (timestamps, strings, booleans)
const CRITERIA_FIELD_MAPPING = {
  // Criteria that use 'count' field
  min_followers: { field: "count" },
  min_smart_followers: { field: "count" },
  verified_followers_count: { field: "count" },
  username_changes_count: { field: "count" },

  // Boolean criteria that use 'count' field (only sent when true)
  is_smart_account: { field: "count" },
  is_verified_account: { field: "count" },
  is_identity_verified: { field: "count" },

  // Criteria that use 'value' field
  location: { field: "value" },
  account_created_at: { field: "value" },
  account_source: { field: "value" },
  verified_since: { field: "value" },
  username_last_changed_at: { field: "value" },
  subscription_type: { field: "value" },
};

// Helper function to add criteria with proper field mapping
// Uses CRITERIA_FIELD_MAPPING to determine which field (count/locations/value) to use
// Automatically constructs the criteria object with the correct structure
function addCriteria(normalized: any, criteriaType: string, value: any) {
  const mapping =
    CRITERIA_FIELD_MAPPING[criteriaType as keyof typeof CRITERIA_FIELD_MAPPING];
  if (!mapping) {
    console.warn(`Unknown criteria type: ${criteriaType}`);
    return;
  }

  const criteriaObj: any = {
    criteria: criteriaType,
  };

  criteriaObj[mapping.field] = value;
  normalized.criteria.push(criteriaObj);
}

function normalizeCustomRequiredFields(task: any) {
  const normalizeFieldId = (value: unknown, fallback: number) => {
    if (typeof value === "number" && Number.isInteger(value) && value > 0) {
      return value;
    }

    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed.length > 0) {
        const numericMatch = trimmed.match(/\d+/);
        if (numericMatch) {
          const parsed = Number.parseInt(numericMatch[0], 10);
          if (Number.isInteger(parsed) && parsed > 0) {
            return parsed;
          }
        }
      }
    }

    return fallback;
  };

  const fromTaskCustomConfig = Array.isArray(task?.task_custom_config?.required_fields)
    ? task.task_custom_config.required_fields
    : [];
  const fromRequiredFields = Array.isArray(task?.required_fields)
    ? task.required_fields
    : [];
  const fromTaskQuestions = Array.isArray(task?.task_questions)
    ? task.task_questions
    : [];

  // Prefer the new required_fields shape. Fallback to legacy task_questions if needed.
  const baseRows =
    fromTaskCustomConfig.length > 0
      ? fromTaskCustomConfig
      : fromRequiredFields.length > 0
        ? fromRequiredFields
        : fromTaskQuestions.map((q: any, idx: number) => ({
          field_id: idx + 1,
          field_title: q?.question ?? "",
          field_subtitle: "",
          expected_type: normalizeCustomTaskExpectedType(q?.input_type),
        }));

  return baseRows
    .map((row: any, idx: number) => {
      const expected_type = normalizeCustomTaskExpectedType(
        row?.expected_type ?? row?.input_type
      );
      return {
        field_id: normalizeFieldId(row?.field_id, idx + 1),
        field_title:
          typeof row?.field_title === "string" ? row.field_title.trim() : "",
        field_subtitle:
          typeof row?.field_subtitle === "string" &&
            row.field_subtitle.trim().length > 0
            ? row.field_subtitle.trim()
            : undefined,
        doc_link:
          typeof row?.doc_link === "string" && row.doc_link.trim().length > 0
            ? row.doc_link.trim()
            : undefined,
        expected_type,
      };
    })
    .filter((row: any) => row.field_title.length > 0);
}

function hasDmServiceAddon(addons: unknown): boolean {
  if (Array.isArray(addons)) {
    return addons.some(
      (addon) =>
        typeof addon === "string" &&
        addon.trim().toLowerCase().replace(/-/g, "_") === "dm_service"
    );
  }

  if (addons && typeof addons === "object") {
    return !!(addons as { dm_service?: boolean }).dm_service;
  }

  return false;
}

function parseBackendErrorMessage(errorText: string): string | undefined {
  try {
    const parsed = JSON.parse(errorText);
    if (typeof parsed?.error === "string" && parsed.error.trim().length > 0) {
      return parsed.error;
    }
    if (typeof parsed?.message === "string" && parsed.message.trim().length > 0) {
      return parsed.message;
    }
    if (typeof parsed?.detail === "string" && parsed.detail.trim().length > 0) {
      return parsed.detail;
    }
  } catch {
    // Ignore JSON parse failures and use raw text fallback.
  }

  const trimmed = errorText.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

async function postCreateQuest(payload: any) {
  const response = await fetch(`${EXTERNAL_API_BASE}/quests/create`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(30000), // 30 second timeout
  });

  if (response.ok) {
    return {
      ok: true as const,
      status: response.status,
      data: await response.json(),
    };
  }

  return {
    ok: false as const,
    status: response.status,
    errorText: await response.text(),
  };
}

export async function POST(request: NextRequest) {
  const body = await request.json();

  // Normalize frontend camelCase -> backend snake_case and prune upload-only fields
  const normalized: any = {
    ...body,
    creator_x_handle: normalizeXHandle(body.creator_x_handle),
    // Remove file fields that are not sent to backend
    kolListFile: undefined,
    eligibleKolListFile: undefined,
    // Add criteria array if min_followers or min_smart_followers are present
    criteria: [],
    // kol_list_data populated below for both custom and FCFS KOL list flows
    kol_list_data: undefined,
    // Include raffle information
    is_raffle: body.is_raffle || false,
    // Ensure project_id is not included or is null/undefined
    project_id: undefined,
  };

  const dmServiceEnabled = hasDmServiceAddon(body?.addons);
  const hasEligibleKolListAudience =
    (body.reward_system === "first_come" || body.reward_system === "raffle") &&
    body.eligibility_type === "kol_list" &&
    Array.isArray(body.eligibleKolListData) &&
    body.eligibleKolListData.length > 0;

  if (dmServiceEnabled && !hasEligibleKolListAudience) {
    return NextResponse.json(
      {
        error:
          "DM service add-on is currently available only for campaigns with an Eligible KOL list.",
      },
      { status: 400 }
    );
  }

  normalized.addons = dmServiceEnabled ? ["dm_service"] : undefined;

  // Custom rewards: kolListData -> kol_list_data [{ handle, amount }]
  if (body.reward_system === "custom" && Array.isArray(body.kolListData)) {
    normalized.kol_list_data = body.kolListData.map((row: any) => {
      // Handle both string format (legacy) and object format (with profile_image_url, name, amount)
      const handle =
        typeof row === "string"
          ? row.replace(/^@+/, "")
          : (row?.handle || "").replace(/^@+/, "");
      return {
        handle,
        amount: Number(row?.amount ?? 0),
      };
    });
  }

  // FCFS with KOL list eligibility: eligibleKolListData -> kol_list_data with amount 0
  if (
    body.reward_system === "first_come" &&
    body.eligibility_type === "kol_list" &&
    Array.isArray(body.eligibleKolListData)
  ) {
    normalized.kol_list_data = body.eligibleKolListData.map((h: any) => {
      // Handle both string format (legacy) and object format (with profile_image_url, name)
      const handle =
        typeof h === "string"
          ? h.replace(/^@+/, "")
          : (h?.handle || "").replace(/^@+/, "");
      return {
        handle,
        amount: 0,
      };
    });
  }

  // Add count-based criteria
  if (body.min_followers && body.min_followers > 0) {
    addCriteria(normalized, "min_followers", body.min_followers);
  }
  if (body.min_smart_followers && body.min_smart_followers > 0) {
    addCriteria(normalized, "min_smart_followers", body.min_smart_followers);
  }

  // Add location-based targeting criteria
  if (
    body.target_locations &&
    Array.isArray(body.target_locations) &&
    body.target_locations.length > 0
  ) {
    addCriteria(normalized, "location", body.target_locations);
  }

  // Add account age criteria
  if (body.account_age && body.account_age > 0) {
    // Calculate timestamp for account creation cutoff (months ago from now)
    const now = new Date();
    const cutoffDate = new Date(
      now.getTime() - body.account_age * 30 * 24 * 60 * 60 * 1000
    ); // Approximate months to milliseconds
    const timestamp = cutoffDate.getTime();
    addCriteria(normalized, "account_created_at", timestamp);
  }

  // Add boolean criteria (only send if true, skip if false)
  if (body.is_smart_account === true) {
    addCriteria(normalized, "is_smart_account", 1);
  }
  if (body.is_verified_account === true) {
    addCriteria(normalized, "is_verified_account", 1);
  }

  // Set individual criteria fields to undefined after they've been used to construct the criteria array
  normalized.min_followers = undefined;
  normalized.min_smart_followers = undefined;
  normalized.target_locations = undefined;
  normalized.account_age = undefined;
  normalized.is_smart_account = undefined;
  normalized.is_verified_account = undefined;
  // Drop deprecated eligible list field if present
  normalized.eligible_kol_list = undefined;
  normalized.is_raffle = body.is_raffle || false;

  // Process tasks to add original_tweet_handle and original_tweet_body for reply/quote_tweet/retweet tasks
  if (normalized.tasks && Array.isArray(normalized.tasks)) {
    await Promise.all(
      normalized.tasks.map(async (task: any) => {
        if (task.task_type === "custom") {
          const normalizedFields = normalizeCustomRequiredFields(task);
          const normalizedTitle =
            typeof task.task_title === "string" ? task.task_title.trim() : "";
          const normalizedGuidelines =
            typeof task.task_description === "string" &&
              task.task_description.trim().length > 0
              ? task.task_description.trim()
              : typeof task.task_subtitle === "string" &&
                task.task_subtitle.trim().length > 0
                ? task.task_subtitle.trim()
                : undefined;

          task.task_title = normalizedTitle || "";
          task.task_description = normalizedGuidelines || task.task_title;
          task.task_subtitle = undefined;
          task.task_custom_config = {
            ...(task.task_custom_config && typeof task.task_custom_config === "object"
              ? task.task_custom_config
              : {}),
            required_fields: normalizedFields,
          };
          task.required_fields = undefined;
          task.task_questions = normalizedFields.map((field: any) => ({
            question: field.field_title,
            input_type: toLegacyCustomTaskInputType(field.expected_type),
          }));
        }

        task.task_follow_handle = normalizeXHandle(task.task_follow_handle);
        task.task_tweet_handle = normalizeXHandle(task.task_tweet_handle);

        // Process reply, quote_tweet, reply_or_quote, and retweet tasks that have a task_tweet_id
        if (
          (task.task_type === "reply" ||
            task.task_type === "quote_tweet" ||
            task.task_type === "reply_or_quote" ||
            task.task_type === "retweet") &&
          task.task_tweet_id
        ) {
          try {
            const tweetData = await fetchTweetData(task.task_tweet_id);
            if (tweetData) {
              task.original_tweet_handle = tweetData.author;
              task.original_tweet_body = tweetData.body;
            }
          } catch (error) {
            console.error(
              `Failed to fetch tweet data for task ${task.task_id || "unknown"
              }:`,
              error
            );
            // Continue without the fields if fetch fails
          }
        }
      })
    );
  }

  console.log(normalized, "normalized");
  try {
    const primaryResult = await postCreateQuest(normalized);

    if (primaryResult.ok) {
      return NextResponse.json(primaryResult.data);
    }

    console.error("Backend error response:", primaryResult.errorText);

    return NextResponse.json(
      {
        error:
          parseBackendErrorMessage(primaryResult.errorText) ||
          "Failed to create quest",
      },
      { status: primaryResult.status }
    );
  } catch (error) {
    console.error("Failed to create quest:", error);
    return NextResponse.json(
      { error: "Failed to create quest" },
      { status: 500 }
    );
  }
}
