"use client";

import type { LucideIcon } from "@/components/icons";

interface ReportPlaceholderStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
}

export function ReportPlaceholderState({
  icon: Icon,
  title,
  description,
}: ReportPlaceholderStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="mb-4 rounded-full bg-subtle-bg p-4">
        <Icon className="h-8 w-8 text-tertiary-text" />
      </div>
      <h3 className="mb-2 text-lg font-heading font-semibold text-primary-text">
        {title}
      </h3>
      <p className="max-w-md text-sm text-secondary-text">{description}</p>
    </div>
  );
}
