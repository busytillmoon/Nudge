import { describe, expect, it } from "vitest";
import { getEndsInCountdown } from "@/features/campaign/countdown";

describe("campaign countdown", () => {
  it("[campaigns-ends-in-countdown-hours-and-minutes] returns hour and minute countdown for active campaigns", () => {
    const nowMs = Date.parse("2026-03-25T10:00:00.000Z");
    const endDate = new Date(
      nowMs + 2 * 60 * 60 * 1000 + 15 * 60 * 1000,
    ).toISOString();

    expect(getEndsInCountdown(endDate, nowMs)).toBe("2h 15m");
  });

  it("[campaigns-ends-in-countdown-minutes-and-seconds] returns minute and second countdown near campaign end", () => {
    const nowMs = Date.parse("2026-03-25T10:00:00.000Z");
    const endDate = new Date(nowMs + 5 * 60 * 1000 + 30 * 1000).toISOString();

    expect(getEndsInCountdown(endDate, nowMs)).toBe("5m 30s");
  });

  it("[campaigns-ends-in-countdown-ended-state] returns ended when the campaign deadline has passed", () => {
    const nowMs = Date.parse("2026-03-25T10:00:00.000Z");
    const endDate = new Date(nowMs - 1000).toISOString();

    expect(getEndsInCountdown(endDate, nowMs)).toBe("Ended");
  });
});
