"use client";

import EventsResultsView from "@/features/events/components/EventsResultsView";
import { MockCRMPage } from "@/features/subscriptions/components/MockCRMPage";
import { SubscriptionGatedPage } from "@/features/subscriptions/components/SubscriptionGatedPage";

export default function EventsPage() {
  return (
    <SubscriptionGatedPage mockContent={<MockCRMPage />}>
      <EventsResultsView />
    </SubscriptionGatedPage>
  );
}
