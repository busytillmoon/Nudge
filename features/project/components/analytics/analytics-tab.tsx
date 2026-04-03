"use client";

import { useState } from "react";
import { AnalyticsData } from "../../types";
import { GeographyBreakdown } from "./geography-breakdown";
import { SmartAccountsMetrics } from "./smart-accounts-metrics";
import { EngagementMetrics } from "./engagement-metrics";
import { ActivityCharts } from "./activity-charts";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

interface AnalyticsTabProps {
  analytics: AnalyticsData;
}

export function AnalyticsTab({ analytics }: AnalyticsTabProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<AnalyticsData["period"]>(
    analytics.period
  );

  return (
    <div className="space-y-8">
      {/* Time Period Selector */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-primary-text">Account Analytics</h2>
        <ToggleGroup
          type="single"
          value={selectedPeriod}
          onValueChange={(value) => {
            if (value) {
              setSelectedPeriod(value as AnalyticsData["period"]);
            }
          }}
          className="bg-secondary-bg border border-neutral-border rounded-lg p-1"
        >
          <ToggleGroupItem
            value="7d"
            aria-label="7 days"
            className="data-[state=on]:bg-primary-bg data-[state=on]:text-primary-text"
          >
            7D
          </ToggleGroupItem>
          <ToggleGroupItem
            value="2w"
            aria-label="2 weeks"
            className="data-[state=on]:bg-primary-bg data-[state=on]:text-primary-text"
          >
            2W
          </ToggleGroupItem>
          <ToggleGroupItem
            value="4w"
            aria-label="4 weeks"
            className="data-[state=on]:bg-primary-bg data-[state=on]:text-primary-text"
          >
            4W
          </ToggleGroupItem>
          <ToggleGroupItem
            value="3m"
            aria-label="3 months"
            className="data-[state=on]:bg-primary-bg data-[state=on]:text-primary-text"
          >
            3M
          </ToggleGroupItem>
          <ToggleGroupItem
            value="1y"
            aria-label="1 year"
            className="data-[state=on]:bg-primary-bg data-[state=on]:text-primary-text"
          >
            1Y
          </ToggleGroupItem>
        </ToggleGroup>
      </div>

      {/* Engagement Metrics */}
      <EngagementMetrics analytics={analytics} />

      {/* Activity Charts */}
      <ActivityCharts activityData={analytics.activity_data} />

      {/* Geography Breakdown */}
      <GeographyBreakdown geography={analytics.geography} />

      {/* Smart Accounts Metrics */}
      <SmartAccountsMetrics smartAccounts={analytics.smart_accounts} />
    </div>
  );
}

