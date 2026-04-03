import { describe, expect, it } from "vitest";
import { parseScheduleAllResultData } from "@/features/action-campaigns/api";

describe("parseScheduleAllResultData", () => {
  it("[schedule-all-result-data-strings] parses job id, scheduled count, and string recipient_handles", () => {
    const result = parseScheduleAllResultData({
      job_id: "job-abc",
      scheduled_count: 2,
      recipient_handles: ["alice", "@bob"],
    });
    expect(result).toEqual({
      job_id: "job-abc",
      scheduled_count: 2,
      recipient_handles: ["alice", "@bob"],
    });
  });

  it("[schedule-all-result-data-objects] maps object-shaped handles using author_handle", () => {
    const result = parseScheduleAllResultData({
      job_id: "j1",
      scheduled_count: 1,
      handles: [{ author_handle: "charlie" }],
    });
    expect(result.recipient_handles).toEqual(["charlie"]);
  });

  it("[schedule-all-result-data-empty-array] omits recipient_handles when the array is empty", () => {
    const result = parseScheduleAllResultData({
      job_id: "j1",
      scheduled_count: 3,
      recipient_handles: [],
    });
    expect(result.recipient_handles).toBeUndefined();
  });
});
