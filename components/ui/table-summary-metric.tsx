import type { ReactNode } from "react";

interface TableSummaryMetricProps {
  value: ReactNode;
  label: ReactNode;
}

export function TableSummaryMetric({ value, label }: TableSummaryMetricProps) {
  return (
    <span className="text-[13px] font-normal text-secondary-text">
      <span className="font-semibold text-secondary-text">{value}</span>{" "}
      {label}
    </span>
  );
}
