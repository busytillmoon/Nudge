"use client";

import { Card } from "@/components/ui/card";
import { ChartDataPoint } from "@/app/types";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { formatNumber } from "@/lib/utils";

interface ActivityChartsProps {
  activityData: {
    posts_over_time: ChartDataPoint[];
    replies_over_time: ChartDataPoint[];
  };
}

export function ActivityCharts({ activityData }: ActivityChartsProps) {
  // Format dates for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Posts Over Time */}
      <Card className="bg-secondary-bg border-neutral-border">
        <div className="p-4">
          <h3 className="text-lg font-semibold text-primary-text mb-4">
            Posts Over Time
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={activityData.posts_over_time}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--neutral-border)" />
              <XAxis
                dataKey="date"
                tick={{ fill: "var(--secondary-text)", fontSize: 12 }}
                tickFormatter={formatDate}
                angle={-45}
                textAnchor="end"
                height={80}
              />
              <YAxis
                tick={{ fill: "var(--secondary-text)", fontSize: 12 }}
                tickFormatter={(value) => value.toString()}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--secondary-bg)",
                  border: "1px solid var(--neutral-border)",
                  borderRadius: "8px",
                  color: "var(--primary-text)",
                }}
                formatter={(value: number | undefined) => [value ?? 0, "Posts"]}
                labelFormatter={(label) => formatDate(label)}
              />
              <Bar
                dataKey="value"
                fill="#00D992"
                radius={[8, 8, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Replies Over Time */}
      <Card className="bg-secondary-bg border-neutral-border">
        <div className="p-4">
          <h3 className="text-lg font-semibold text-primary-text mb-4">
            Replies Over Time
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={activityData.replies_over_time}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--neutral-border)" />
              <XAxis
                dataKey="date"
                tick={{ fill: "var(--secondary-text)", fontSize: 12 }}
                tickFormatter={formatDate}
                angle={-45}
                textAnchor="end"
                height={80}
              />
              <YAxis
                tick={{ fill: "var(--secondary-text)", fontSize: 12 }}
                tickFormatter={(value) => value.toString()}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--secondary-bg)",
                  border: "1px solid var(--neutral-border)",
                  borderRadius: "8px",
                  color: "var(--primary-text)",
                }}
                formatter={(value: number | undefined) => [value ?? 0, "Replies"]}
                labelFormatter={(label) => formatDate(label)}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#005BBF"
                strokeWidth={2}
                dot={{ fill: "#005BBF", r: 3 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}

