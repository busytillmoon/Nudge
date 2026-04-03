"use client";

import { PhoneCall } from "@/components/icons";
import { PageHeader } from "@/components/ui/page-header";
import { ComingSoonState } from "@/components/ui/coming-soon-state";

export default function OngoingContactsPage() {
  return (
    <div className="page-stack">
      <PageHeader
        title="Ongoing Contacts"
        description="Track active outreach conversations and response health."
      />
      <section className="section-surface">
        <ComingSoonState description="Ongoing outreach threads with status and SLA tracking will appear here." icon={PhoneCall} />
      </section>
    </div>
  );
}

