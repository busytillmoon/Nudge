"use client";

import { Archive } from "@/components/icons";
import { PageHeader } from "@/components/ui/page-header";
import { ComingSoonState } from "@/components/ui/coming-soon-state";

export default function ArchivedContactsPage() {
  return (
    <div className="page-stack">
      <PageHeader
        title="Archived Contacts"
        description="Review completed outreach cycles and historical outcomes."
      />
      <section className="section-surface">
        <ComingSoonState description="Archived campaigns and completed conversations will be available here." icon={Archive} />
      </section>
    </div>
  );
}

