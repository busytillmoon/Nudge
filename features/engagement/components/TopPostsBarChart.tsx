"use client";

import { useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import Dropdown from "@/components/dropdown-2";
import { BarChart2 } from "@/components/icons";
import { getMockTopPosts, type TTopPost } from "../mock-api";

type MetricKey = "views" | "likes" | "engagementRate";

const METRIC_OPTIONS: { value: MetricKey; label: string }[] = [
  { value: "views", label: "Views" },
  { value: "likes", label: "Likes" },
  { value: "engagementRate", label: "Eng. rate" },
];

const DROPDOWN_OPTIONS = METRIC_OPTIONS.map((o) => ({
  value: o.value,
  label: o.label,
}));

const BAR_GRAY = "var(--tertiary-text)";
const AVERAGE_LINE_COLOR = "var(--red)";

interface ChartDataPoint {
  index: number;
  postId: string;
  value: number;
  label: string;
  bodyPreview: string;
  payload?: ChartDataPoint;
}

function buildChartData(posts: TTopPost[], metricKey: MetricKey): ChartDataPoint[] {
  if (!posts?.length) return [];
  const sorted = [...posts].sort((a, b) => {
    const valA = metricKey === "engagementRate" ? a.engagementRate : metricKey === "views" ? a.views : a.likes;
    const valB = metricKey === "engagementRate" ? b.engagementRate : metricKey === "views" ? b.views : b.likes;
    return valB - valA;
  });
  return sorted.map((p, i) => {
    const value = metricKey === "engagementRate" ? p.engagementRate : metricKey === "views" ? p.views : p.likes;
    const point: ChartDataPoint = {
      index: i + 1,
      postId: p.id,
      value,
      label: `${i + 1}`,
      bodyPreview: (p.bodyPreview?.slice(0, 50) ?? "") + (p.bodyPreview && p.bodyPreview.length > 50 ? "…" : ""),
    };
    return { ...point, payload: point };
  });
}

function formatNumber(num: number, isRate = false): string {
  if (isRate) return num.toFixed(1) + "%";
  if (num >= 1000000) return (num / 1000000).toFixed(1) + "M";
  if (num >= 1000) return (num / 1000).toFixed(1) + "K";
  return num.toString();
}

function ChartTooltipContent({
  active,
  payload,
  metricLabel,
  isRate,
}: {
  active?: boolean;
  payload?: readonly unknown[];
  metricLabel: string;
  isRate: boolean;
}) {
  if (!active || !payload?.length) return null;
  const first = payload[0] as { payload?: ChartDataPoint; value?: number };
  const p = first?.payload;
  const value = first?.value;
  if (!p) return null;
  return (
    <div
      className="rounded-lg border px-3 py-2 shadow-lg text-sm min-w-[180px]"
      style={{
        backgroundColor: "var(--secondary-bg)",
        borderColor: "var(--neutral-border)",
        color: "var(--primary-text)",
      }}
    >
      <div className="font-medium text-primary-text truncate max-w-[240px]">
        Post {p.index}
        {p.bodyPreview ? ` · ${p.bodyPreview}` : ""}
      </div>
      <div className="text-secondary-text mt-0.5">
        {metricLabel}:{" "}
        <span className="font-medium text-primary-text tabular-nums">
          {formatNumber(value ?? 0, isRate)}
        </span>
      </div>
    </div>
  );
}

export function TopPostsBarChart() {
  const [metric, setMetric] = useState<MetricKey>("views");
  const posts = useMemo(() => getMockTopPosts(), []);

  const chartData = useMemo(
    () => buildChartData(posts, metric),
    [posts, metric]
  );

  const average = useMemo(() => {
    if (!chartData.length) return 0;
    const sum = chartData.reduce((acc, d) => acc + d.value, 0);
    return metric === "engagementRate" ? sum / chartData.length : Math.round(sum / chartData.length);
  }, [chartData, metric]);

  const yDomain = useMemo(() => {
    if (!chartData.length) return undefined;
    const max = Math.max(...chartData.map((d) => d.value), 1);
    const headroom = metric === "engagementRate"
      ? Math.max(2, max * 0.2)
      : Math.max(max * 0.18, 10);
    return [0, max + headroom] as [number, number];
  }, [chartData, metric]);

  const metricLabel = METRIC_OPTIONS.find((o) => o.value === metric)?.label ?? metric;
  const isRate = metric === "engagementRate";

  if (!posts.length) return null;

  return (
    <div className="rounded-lg border border-neutral-border bg-secondary-bg overflow-hidden mb-4">
      <div className="flex flex-wrap items-center justify-between gap-4 px-4 pt-4 pb-2">
        <h3 className="text-sm font-medium text-primary-text">Performance by metric</h3>
        <Dropdown
          value={metric}
          onValueChange={(v) => setMetric(v as MetricKey)}
          options={DROPDOWN_OPTIONS}
          placeholder="Metric"
          icon={BarChart2}
          className="w-[140px] min-w-[140px]"
        />
      </div>
      <div className="h-[240px] w-full px-4 pb-4 overflow-visible">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 8, right: 24, left: 50, bottom: 28 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--neutral-border)"
              vertical
              horizontal
            />
            <XAxis
              dataKey="label"
              tick={{ fill: "var(--secondary-text)", fontSize: 11 }}
              axisLine={{ stroke: "var(--neutral-border)" }}
              tickLine={false}
            />
            <YAxis
              domain={yDomain}
              allowDataOverflow
              tick={{ fill: "var(--secondary-text)", fontSize: 11 }}
              tickFormatter={(v) => formatNumber(v, isRate)}
              axisLine={{ stroke: "var(--neutral-border)" }}
              tickLine={{ stroke: "var(--neutral-border)" }}
            />
            <Tooltip
              content={
                <ChartTooltipContent
                  metricLabel={metricLabel}
                  isRate={isRate}
                />
              }
              cursor={{ fill: "var(--neutral-border)", opacity: 0.3 }}
              isAnimationActive={false}
            />
            <ReferenceLine
              y={average}
              stroke={AVERAGE_LINE_COLOR}
              strokeWidth={1.5}
              strokeDasharray="4 4"
              label={{
                value: `${formatNumber(average, isRate)} avg`,
                position: "left",
                fill: AVERAGE_LINE_COLOR,
                fontSize: 11,
                fontWeight: 600,
                offset: 8,
              }}
            />
            <Bar
              dataKey="value"
              fill={BAR_GRAY}
              radius={[4, 4, 0, 0]}
              maxBarSize={36}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
