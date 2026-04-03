import { Suspense } from "react";
import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";
import DirectoryResultsView from "@/features/directory/components/DirectoryResultsView";
import { SubscriptionGatedPage } from "@/features/subscriptions/components/SubscriptionGatedPage";
import { MockCRMPage } from "@/features/subscriptions/components/MockCRMPage";
import { Loader2 } from "@/components/icons";

export const metadata: Metadata = {
  title: "All People | Web3 Directory",
  description:
    "Explore and filter thousands of Web3 people. Find accounts by role, narrative, followers, and smart followers.",
  alternates: {
    canonical: `${APP_URL}/directory/all`,
  },
  openGraph: {
    url: `${APP_URL}/directory/all`,
  },
};

export default function DirectoryAllPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-light-primary" />
        </div>
      }
    >
      <SubscriptionGatedPage mockContent={<MockCRMPage />}>
        <DirectoryResultsView />
      </SubscriptionGatedPage>
    </Suspense>
  );
}
