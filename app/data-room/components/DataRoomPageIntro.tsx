"use client";

import { PageHeader } from "@/components/ui/page-header";

interface DataRoomPageIntroProps {
  title: string;
  subtitle: string;
}

export function DataRoomPageIntro({ title, subtitle }: DataRoomPageIntroProps) {
  return (
    <section className="section-heading">
      <PageHeader
        title={title}
        description={subtitle}
        size="md"
        className="mb-0"
      />
    </section>
  );
}
