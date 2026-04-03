import { describe, expect, it } from "vitest";
import {
  buildIcpCoverageActions,
  buildIcpCoverageBlockers,
  buildIcpCoverageStats,
  type IcpCoverageSnapshot,
} from "@/features/profile-reports/demo-state";

describe("ICP coverage report model", () => {
  it("[icp-coverage-stats-default-snapshot] calculates the KPI rates and untouched account gap", () => {
    const stats = buildIcpCoverageStats();

    expect(stats.coverageRate).toBeCloseTo(4.9, 4);
    expect(stats.followerFitRate).toBeCloseTo(9.8, 4);
    expect(stats.contactCoverageRate).toBeCloseTo(24.49, 3);
    expect(stats.replyCoverageRate).toBeCloseTo(8.98, 3);
    expect(stats.engagementRate).toBeCloseTo(5.306, 3);
    expect(stats.untouchedAccounts).toBe(19020);
  });

  it("[icp-coverage-stats-clamp-invalid-rates] guards invalid inputs by clamping rates and untouched accounts", () => {
    const stressedSnapshot: IcpCoverageSnapshot = {
      segmentLabel: "Stress test segment",
      totalFollowers: 0,
      totalAddressableUsers: 40,
      warmAccounts: 50,
      contactedAccounts: 80,
      repliedAccounts: 90,
      engagedAccounts: 100,
      deltaPctPoints: 0,
    };

    const stats = buildIcpCoverageStats(stressedSnapshot);

    expect(stats.coverageRate).toBe(100);
    expect(stats.followerFitRate).toBe(0);
    expect(stats.contactCoverageRate).toBe(100);
    expect(stats.replyCoverageRate).toBe(100);
    expect(stats.engagementRate).toBe(100);
    expect(stats.untouchedAccounts).toBe(0);
  });

  it("[icp-coverage-actions-priority-and-steps] sorts actions by priority and normalizes step labels", () => {
    const actions = buildIcpCoverageActions();
    const priorities = actions.map((action) => action.priority);
    const sortedPriorities = [...priorities].sort((a, b) => b - a);

    expect(actions[0]?.id).toBe("warm-dm");
    expect(actions.map((action) => action.step)).toEqual(["01", "02", "03", "04", "05", "06"]);
    expect(priorities).toEqual(sortedPriorities);
  });

  it("[icp-coverage-blockers-derived-copy] formats blocker copy from the computed stats", () => {
    const blockers = buildIcpCoverageBlockers();

    expect(blockers).toEqual([
      "Only 24.5% of warm ICP accounts have a direct touch so far.",
      "Reply coverage is still 9%, which limits repeated exposure.",
      "19,020 target accounts still sit outside current reach.",
    ]);
  });
});
