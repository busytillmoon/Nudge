import { Suspense } from "react";
import type { Metadata } from "next";
import { Loader2 } from "@/components/icons";
import { APP_URL } from "@/lib/constants";
import DirectoryCompaniesView from "@/features/directory/components/DirectoryCompaniesView";
import { SubscriptionGatedPage } from "@/features/subscriptions/components/SubscriptionGatedPage";
import { MockCRMPage } from "@/features/subscriptions/components/MockCRMPage";

export const metadata: Metadata = {
  title: "Employees of Web3 Companies | Dopamyn",
  description:
    "Browse people grouped by the companies they currently work for, with live role and narrative filters from the Web3 directory.",
  alternates: {
    canonical: `${APP_URL}/directory/companies`,
  },
  openGraph: {
    url: `${APP_URL}/directory/companies`,
  },
};

export default function DirectoryCompaniesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-light-primary" />
        </div>
      }
    >
      <SubscriptionGatedPage mockContent={<MockCRMPage />}>
        <DirectoryCompaniesView />
      </SubscriptionGatedPage>
    </Suspense>
  );
}
