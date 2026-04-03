"use client";

import { Hourglass } from "@/components/icons";
import { PageHeader } from "@/components/ui/page-header";
import { ComingSoonState } from "@/components/ui/coming-soon-state";

export default function WaitingContactsPage() {
  return (
    <div className="page-stack">
      <PageHeader
        title="Waiting Contacts"
        description="Monitor pending replies and follow-up opportunities."
      />
      <section className="section-surface">
        <ComingSoonState description="Pending outreach and follow-up reminders will be shown in this queue." icon={Hourglass} />
      </section>
    </div>
  );
}

