"use client";

import { useMemo, useState } from "react";
import { useMyPosts } from "../api";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
  Label,
  LabelList,
} from "recharts";
import Dropdown from "@/components/dropdown-2";
import { Loader2, BarChart2 } from "@/components/icons";
import type { UserTweet } from "../types";

type MetricKey = "view_count" | "bookmark_count" | "like_count" | "reply_count";

const METRIC_OPTIONS: { value: MetricKey; label: string }[] = [
  { value: "view_count", label: "Views" },
  { value: "bookmark_count", label: "Bookmarks" },
  { value: "like_count", label: "Likes" },
  { value: "reply_count", label: "Comments" },
];

const DROPDOWN_OPTIONS = METRIC_OPTIONS.map((o) => ({
  value: o.value,
  label: o.label,
}));

const BAR_GRAY = "var(--tertiary-text)";
const BAR_BOOSTED = "var(--red)"; // primary brand color for boosted posts
const AVERAGE_LINE_COLOR = "var(--red)"; // Dopamyn brand color for avg line

/** Pulsing glow filter for boosted bars – animate blur for a breathing glow */
const BAR_GLOW_FILTER = (
  <filter id="bar-glow" x="-50%" y="-50%" width="200%" height="200%">
    <feGaussianBlur in="SourceGraphic" result="blur">
      <animate
        attributeName="stdDeviation"
        values="2;6;2"
        dur="2s"
        repeatCount="indefinite"
      />
    </feGaussianBlur>
    <feMerge>
      <feMergeNode in="blur" />
      <feMergeNode in="SourceGraphic" />
    </feMerge>
  </filter>
);

interface ChartDataPoint {
  index: number;
  tweet_id: string;
  value: number;
  isBoosted: boolean;
  label: string;
  bodyPreview: string;
  /** Cost per 1000 impressions; null when cost not available from API */
  cpm: number | null;
  /** Self-reference so Recharts LabelList receives our data via payload */
  payload?: ChartDataPoint;
}

function buildChartData(
  tweets: UserTweet[],
  metricKey: MetricKey
): ChartDataPoint[] {
  if (!tweets || !Array.isArray(tweets) || tweets.length === 0) {
    return [];
  }
  const sorted = [...tweets].sort(
    (a, b) => {
      const timeA = a.tweet_create_time ? new Date(a.tweet_create_time).getTime() : 0;
      const timeB = b.tweet_create_time ? new Date(b.tweet_create_time).getTime() : 0;
      return timeA - timeB;
    }
  );
  return sorted.map((tweet, i) => {
    const isBoosted = tweet.is_boosted || (tweet.campaigns?.length ?? 0) > 0;
    const cost = tweet.boost_cost ?? tweet.campaigns?.[0]?.campaign_cost ?? null;
    const impressions = tweet.view_count ?? 0;
    const cpm =
      isBoosted && cost != null && impressions > 0
        ? (cost / impressions) * 1000
        : null;
    const point: ChartDataPoint = {
      index: i + 1,
      tweet_id: tweet.tweet_id,
      value: Number(tweet[metricKey]),
      isBoosted,
      label: `${i + 1}`,
      bodyPreview:
        (tweet.body?.slice(0, 50)?.replace(/\n/g, " ") ?? "") +
        (tweet.body && tweet.body.length > 50 ? "…" : ""),
      cpm,
    };
    // Recharts Bar passes entry.payload to LabelList; ensure payload is the data point
    return { ...point, payload: point };
  });
}

function formatNumber(num: number): string {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + "M";
  if (num >= 1000) return (num / 1000).toFixed(1) + "K";
  return num.toString();
}

/** CPM label: 3 decimals if < 0.01, 2 if < 1, 1 otherwise */
function formatCpm(cpm: number): string {
  if (cpm < 0.01) return cpm.toFixed(3);
  if (cpm < 1) return cpm.toFixed(2);
  return cpm.toFixed(1);
}

const BAR_DEFAULT_OPACITY = 0.82;

/** Custom bar shape: lower opacity by default; glow on boosted; inject filter def once (first bar) */
function renderBarShape(props: unknown) {
  const p = props as { x?: number; y?: number; width?: number; height?: number; fill?: string; payload?: ChartDataPoint };
  const { x = 0, y = 0, width = 0, height = 0, fill } = p;
  const payload = p.payload;
  const isBoosted = payload?.isBoosted ?? false;
  const isFirstBar = payload?.index === 1;
  const rect = (
    <rect
      x={x}
      y={y}
      width={width}
      height={height}
      fill={fill}
      opacity={BAR_DEFAULT_OPACITY}
      rx={4}
      ry={4}
      filter={isBoosted ? "url(#bar-glow)" : undefined}
    />
  );
  if (isFirstBar) {
    return (
      <g>
        <defs>{BAR_GLOW_FILTER}</defs>
        {rect}
      </g>
    );
  }
  return rect;
}

/** Hover state: same color as bar at 100% opacity (no gray override) */
function renderActiveBarShape(props: unknown) {
  const p = props as { x?: number; y?: number; width?: number; height?: number; fill?: string; payload?: ChartDataPoint };
  const { x = 0, y = 0, width = 0, height = 0, fill } = p;
  const payload = p.payload;
  const isBoosted = payload?.isBoosted ?? false;
  return (
    <rect
      x={x}
      y={y}
      width={width}
      height={height}
      fill={fill}
      opacity={1}
      rx={4}
      ry={4}
      filter={isBoosted ? "url(#bar-glow)" : undefined}
    />
  );
}

/** Factory: custom label for boosted bars using chartData lookup by index (Recharts may not pass full payload) */
function makeBoostedTopLabel(chartData: ChartDataPoint[]) {
  return function BoostedTopLabel(props: Record<string, unknown> & { index?: number; payload?: ChartDataPoint }) {
    const index = Number(props.index ?? 0);
    const point = chartData[index];
    const payload = point ?? (props.payload as ChartDataPoint | undefined);
    const x = Number(props.x ?? 0);
    const y = Number(props.y ?? 0);
    const width = Number(props.width ?? 0);
    if (!payload?.isBoosted) return <g />;
    const cx = x + width / 2;
    const iconSize = Math.min(24, Math.max(12, Math.floor(width * 0.75)));
    const filterId = `dopamyn-badge-glow-${payload.index}`;
    const textSize = 9;
    const gap = 3;
    // Number on top (smaller text to match icon), icon below
    const cpmBaselineY = y - iconSize - gap - textSize;
    const badgeY = y - iconSize;
    return (
      <g className="pointer-events-none">
        <defs>
          <filter id={filterId} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="1" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {/* CPM number above – smaller font so proportional to icon */}
        <text
          x={cx}
          y={cpmBaselineY}
          textAnchor="middle"
          fill="var(--secondary-text)"
          fontSize={textSize}
          fontWeight={600}
        >
          {payload.cpm != null ? `$${formatCpm(payload.cpm)}` : "Boosted"}
        </text>
        {/* Dopamyn icon below the number */}
        <image
          href="/dopamyn_icon.svg"
          x={cx - iconSize / 2}
          y={badgeY}
          width={iconSize}
          height={iconSize}
          filter={`url(#${filterId})`}
        />
      </g>
    );
  };
}

/** Custom tooltip using global colors, no harsh background */
function ChartTooltipContent({
  active,
  payload,
  metricLabel,
  formatNumberFn,
}: {
  active?: boolean;
  payload?: readonly unknown[];
  label?: string | number;
  metricLabel: string;
  formatNumberFn: (n: number) => string;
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
        {metricLabel}: <span className="font-medium text-primary-text tabular-nums">{formatNumberFn(value ?? 0)}</span>
      </div>
    </div>
  );
}

type PostEngagementsTabProps = {
  /** When provided (e.g. studio/brands/[handle]), show posts for this handle */
  handle?: string;
};

export function PostEngagementsTab({ handle }: PostEngagementsTabProps = {}) {
  const { data, isLoading, error } = useMyPosts(handle);
  const [metric, setMetric] = useState<MetricKey>("view_count");

  const chartData = useMemo(() => {
    if (!data || !data.tweets || !Array.isArray(data.tweets) || data.tweets.length === 0) {
      return [];
    }
    const built = buildChartData(data.tweets, metric);
    // Log chart data so you can verify isBoosted/cpm are sent to the chart
    console.log("[PostEngagementsTab] chartData for chart:", built.length, "points", {
      sample: built.slice(0, 3),
      boostedCount: built.filter((d) => d.isBoosted).length,
      withCpm: built.filter((d) => d.cpm != null).length,
      full: built.map((d) => ({ index: d.index, value: d.value, isBoosted: d.isBoosted, cpm: d.cpm })),
    });
    return built;
  }, [data, metric]);

  const average = useMemo(() => {
    if (!chartData.length) return 0;
    const sum = chartData.reduce((acc, d) => acc + d.value, 0);
    return Math.round(sum / chartData.length);
  }, [chartData]);

  /** Cap y-axis with headroom so tallest bar stays below top and CPM label isn't clipped */
  const yDomain = useMemo(() => {
    if (!chartData.length) return undefined;
    const max = Math.max(...chartData.map((d) => d.value), 1);
    const headroom = Math.max(max * 0.18, max * 0.05 + 10);
    return [0, max + headroom] as [number, number];
  }, [chartData]);

  const metricLabel =
    METRIC_OPTIONS.find((o) => o.value === metric)?.label ?? metric;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-secondary-text" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-red text-sm">Failed to load posts. Please try again.</p>
      </div>
    );
  }

  if (!data?.tweets?.length) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <p className="text-secondary-text text-sm mb-2">No posts found</p>
        <p className="text-tertiary-text text-xs">
          Your recent posts will appear here for the chart.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-neutral-border bg-secondary-bg overflow-hidden">
      {/* Title and dropdown inside chart section */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-4 pt-4 pb-2">
        <h2 className="text-base font-semibold text-primary-text">
          Engagements on your Last 30 posts
        </h2>
        <Dropdown
          value={metric}
          onValueChange={(v) => setMetric(v as MetricKey)}
          options={DROPDOWN_OPTIONS}
          placeholder="Metric"
          icon={BarChart2}
          className="w-[160px] min-w-[160px]"
        />
      </div>

      <p className="text-xs text-secondary-text px-4 pb-2">
        Check your post's performance against the average of your last 30 posts.
      </p>

      <div className="h-[380px] w-full px-4 pb-4 overflow-visible">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 24, right: 24, left: 16, bottom: 32 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--neutral-border)"
              vertical
              horizontal
            />
            <XAxis
              dataKey="label"
              hide
              axisLine={{ stroke: "var(--neutral-border)" }}
              tickLine={false}
            />
            <YAxis
              domain={yDomain}
              allowDataOverflow
              tick={{ fill: "var(--secondary-text)", fontSize: 11 }}
              tickFormatter={(v) => formatNumber(v)}
              axisLine={{ stroke: "var(--neutral-border)" }}
              tickLine={{ stroke: "var(--neutral-border)" }}
              label={{
                value: metricLabel,
                angle: -90,
                position: "insideLeft",
                fill: "var(--secondary-text)",
                fontSize: 11,
                style: { textAnchor: "middle" },
              }}
            />
            {/* Tooltip disabled – no hover “selection window” on this chart */}
            <Tooltip content={<ChartTooltipContent metricLabel={metricLabel} formatNumberFn={formatNumber} />} cursor={false} isAnimationActive={false} />
            <ReferenceLine
              y={average}
              stroke={AVERAGE_LINE_COLOR}
              strokeWidth={1.5}
              strokeDasharray="4 4"
              label={{
                value: `${formatNumber(average)} avg`,
                position: "left",
                fill: AVERAGE_LINE_COLOR,
                fontSize: 12,
                fontWeight: 600,
                offset: 8,
              }}
            />
            <Bar
              dataKey="value"
              radius={[4, 4, 0, 0]}
              maxBarSize={48}
              shape={renderBarShape}
              activeBar={renderActiveBarShape}
            >
              {/* Badge + CPM above boosted bars; use chartData lookup by index (Recharts may not pass full payload) */}
              {/* @ts-expect-error Recharts LabelList content props type is strict */}
              <LabelList content={makeBoostedTopLabel(chartData)} position="top" offset={8} />
              {chartData.map((entry, index) => (
                <Cell
                  key={`cell-${entry.tweet_id}-${index}`}
                  fill={entry.isBoosted ? BAR_BOOSTED : BAR_GRAY}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* "Latest tweet" text on the right of the chart area */}
      <div className="flex justify-end pr-8 pb-2">
        <span className="text-xs text-secondary-text">Latest tweet</span>
      </div>
    </div>
  );
}
