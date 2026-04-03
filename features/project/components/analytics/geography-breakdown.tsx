"use client";

import { Card } from "@/components/ui/card";
import { GeographyData } from "../../types";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { formatNumber } from "@/lib/utils";

interface GeographyBreakdownProps {
  geography: GeographyData[];
}

const COLORS = [
  "#00D992",
  "#005BBF",
  "#DB4446",
  "#F1A720",
  "#9B59B6",
  "#E67E22",
  "#3498DB",
  "#95A5A6",
];

export function GeographyBreakdown({ geography }: GeographyBreakdownProps) {
  const sortedData = [...geography].sort(
    (a, b) => b.engagement_count - a.engagement_count
  );

  return (
    <Card className="bg-secondary-bg border-neutral-border">
      <div className="p-4">
        <h3 className="text-lg font-semibold text-primary-text mb-4">
          Geography Breakdown
        </h3>
        <ResponsiveContainer width="100%" height={400}>
          <BarChart data={sortedData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--neutral-border)" />
            <XAxis
              dataKey="country"
              angle={-45}
              textAnchor="end"
              height={80}
              tick={{ fill: "var(--secondary-text)", fontSize: 12 }}
            />
            <YAxis
              tick={{ fill: "var(--secondary-text)", fontSize: 12 }}
              tickFormatter={(value) => formatNumber(value)}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "var(--secondary-bg)",
                border: "1px solid var(--neutral-border)",
                borderRadius: "8px",
                color: "var(--primary-text)",
              }}
              formatter={(value: any) => {
                const numValue = typeof value === 'number' ? value : Number(value) || 0;
                return formatNumber(numValue);
              }}
              labelFormatter={(label) => String(label)}
            />
            <Bar dataKey="engagement_count" radius={[8, 8, 0, 0]}>
              {sortedData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={COLORS[index % COLORS.length]}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

