"use client";

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

function formatLabel(name: string): string {
  return name
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

const SEGMENT_COLORS = [
  "#8B5CF6", // Violet
  "#F59E0B", // Amber
  "#F97316", // Orange
  "#3B82F6", // Blue
  "#10B981", // Emerald
  "#EC4899", // Pink
];

interface DonutChartProps {
  /** Data for donut: { "Europe": 765, "Others": 200 } or { "KOLs": 100, "High Value": 50 } etc. */
  data: Record<string, number> | null;
  /** Chart title, e.g. "Top geography", "Category", "Value accounts" */
  title?: string;
  /** When false, the title is not rendered (for use when title is shown elsewhere) */
  showTitle?: boolean;
}

/** Convert to percentage, sort by value desc. */
function transformToChartData(
  data: Record<string, number>
): { name: string; value: number; color: string }[] {
  const total = Object.values(data).reduce((sum, v) => sum + v, 0);
  if (total === 0) return [];

  return Object.entries(data)
    .map(([name, value]) => ({
      name: formatLabel(name),
      value: Math.round((value / total) * 100),
    }))
    .sort((a, b) => {
      const aIsOthers = a.name.toLowerCase() === "others";
      const bIsOthers = b.name.toLowerCase() === "others";
      if (aIsOthers && !bIsOthers) return 1;
      if (!aIsOthers && bIsOthers) return -1;
      if (aIsOthers && bIsOthers) return 0;
      return b.value - a.value;
    })
    .map((item, index) => ({
      ...item,
      color: SEGMENT_COLORS[index % SEGMENT_COLORS.length],
    }));
}

export function DonutChart({
  data,
  title = "Chart",
  showTitle = true,
}: DonutChartProps) {
  if (!data || Object.keys(data).length === 0) {
    return null;
  }

  const chartData = transformToChartData(data);

  return (
    <div className="flex flex-col w-[264px] min-w-[264px] shrink-0">
      {showTitle && (
        <span className="mb-3 text-sm text-secondary-text">
          {title}
        </span>
      )}
      <div className="flex items-center gap-12 w-full">
        {/* Donut chart - left, full circle centered */}
        <div className="relative flex-shrink-0 w-[96px] h-[96px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={30}
                outerRadius={44}
                paddingAngle={1}
                dataKey="value"
                stroke="transparent"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const arcColor = payload[0]?.payload?.color ?? "var(--tertiary-bg)";
                  return (
                    <div
                      className="rounded-lg px-3 py-2"
                      style={{
                        backgroundColor: arcColor,
                        color: "var(--tertiary-bg)",
                        fontSize: "12px",
                        border: "none",
                      }}
                    >
                      {payload[0]?.name}: {payload[0]?.value ?? 0}%
                    </div>
                  );
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Legend - right - fixed width prevents layout shift when data changes */}
        <div className="flex w-[120px] min-w-[120px] shrink-0 flex-col gap-2.5 overflow-hidden">
          {chartData.map((entry) => (
            <div
              key={entry.name}
              className="flex items-center gap-2.5 text-sm"
            >
              <div
                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: entry.color }}
              />
              <span className="text-primary-text truncate min-w-0">
                {entry.name}
              </span>
              <span className="text-secondary-text font-semibold tabular-nums flex-shrink-0">
                {entry.value}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
