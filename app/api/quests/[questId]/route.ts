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
async function fetchTweetData(tweetId: string): Promise<{ author: string; body: string } | null> {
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
          .replace(/<[^>]*>/g, ' ') // Remove HTML tags
          .replace(/\s+/g, ' ') // Normalize whitespace
          .trim();
        
        // Extract author handle from author_name
        let authorHandle = 'unknown';
        if (oembedData.author_name) {
          const match = oembedData.author_name.match(/@(\w+)/);
          if (match && match[1]) {
            authorHandle = match[1];
          } else {
            authorHandle = oembedData.author_name.replace('@', '').trim();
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

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ questId: string }> }
) {
  try {
    const { questId } = await params;
    const url = `${EXTERNAL_API_BASE}/quests/${questId}`;

    // Get Authorization header from the request
    const authHeader = request.headers.get("authorization");

    const headers: Record<string, string> = {
      Accept: "application/json",
      "Content-Type": "application/json",
    };

    if (authHeader) {
      headers["Authorization"] = authHeader;
    }

    const response = await fetch(url, {
      method: "GET",
      headers,
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Failed to fetch quest details:", error);
    return NextResponse.json(
      { error: "Failed to fetch quest details" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ questId: string }> }
) {
  try {
    const { questId } = await params;
    const body = await request.json();

    const hasAddonsPayload = body?.addons !== undefined;
    const dmServiceEnabled = hasDmServiceAddon(body?.addons);
    const hasEligibilityPayload =
      body.eligibility_type !== undefined ||
      body.eligibleKolListData !== undefined;
    const hasEligibleKolListAudience =
      (body.reward_system === "first_come" || body.reward_system === "raffle") &&
      body.eligibility_type === "kol_list" &&
      Array.isArray(body.eligibleKolListData) &&
      body.eligibleKolListData.length > 0;

    if (
      hasAddonsPayload &&
      dmServiceEnabled &&
      hasEligibilityPayload &&
      !hasEligibleKolListAudience
    ) {
      return NextResponse.json(
        {
          error:
            "DM service add-on is currently available only for campaigns with an Eligible KOL list.",
        },
        { status: 400 }
      );
    }

    if (hasAddonsPayload) {
      body.addons = dmServiceEnabled ? ["dm_service"] : [];
    }

    if (body.creator_x_handle !== undefined) {
      body.creator_x_handle = normalizeXHandle(body.creator_x_handle);
    }

    // Process tasks to add original_tweet_handle and original_tweet_body for reply/quote_tweet/retweet tasks
    if (body.tasks && Array.isArray(body.tasks)) {
      await Promise.all(
        body.tasks.map(async (task: any) => {
          if (task.task_type === "custom") {
            const normalizedFields = normalizeCustomRequiredFields(task);
            task.task_custom_config = {
              ...(task.task_custom_config &&
              typeof task.task_custom_config === "object"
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
          // and don't already have the original_tweet fields
          if (
            (task.task_type === "reply" || task.task_type === "quote_tweet" || task.task_type === "reply_or_quote" || task.task_type === "retweet") &&
            task.task_tweet_id &&
            (!task.original_tweet_handle || !task.original_tweet_body)
          ) {
            try {
              const tweetData = await fetchTweetData(task.task_tweet_id);
              if (tweetData) {
                task.original_tweet_handle = tweetData.author;
                task.original_tweet_body = tweetData.body;
              }
            } catch (error) {
              console.error(`Failed to fetch tweet data for task ${task.task_id || 'unknown'}:`, error);
              // Continue without the fields if fetch fails
            }
          }
        })
      );
    }

    const response = await fetch(`${EXTERNAL_API_BASE}/quests/${questId}`, {
      method: "PATCH",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Failed to update quest:", error);
    return NextResponse.json(
      { error: "Failed to update quest" },
      { status: 500 }
    );
  }
}
