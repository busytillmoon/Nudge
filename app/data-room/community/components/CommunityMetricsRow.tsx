"use client";

export interface MetricCard {
  value: string;
  label: string;
  /** Optional sub-label (e.g. "Higher than avg" for Bots) */
  subLabel?: string;
  /** Value color: default (black), red (weak/negative), green (good/positive) */
  valueColor?: "default" | "red" | "green";
}

interface CommunityMetricsRowProps {
  metrics: MetricCard[];
}

function getValueColorClass(color?: "default" | "red" | "green"): string {
  switch (color) {
    case "red":
      return "text-red";
    case "green":
      return "text-green";
    default:
      return "text-primary-text";
  }
}

export function CommunityMetricsRow({ metrics }: CommunityMetricsRowProps) {
  if (!metrics.length) return null;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mt-6">
      {metrics.map((m) => (
        <div
          key={m.label}
          className="flex flex-col items-center py-3 px-4 border border-subtle-border rounded-lg"
        >
          <p
            className={`text-base font-bold tabular-nums ${getValueColorClass(m.valueColor)}`}
          >
            {m.value}
          </p>
          <p className="text-sm text-tertiary-text mt-1 text-center">
            {m.label}
          </p>
          {m.subLabel && (
            <p className="text-sm text-tertiary-text mt-0.5 text-center">
              {m.subLabel}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
