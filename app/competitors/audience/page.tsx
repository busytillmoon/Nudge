import { Suspense } from "react";
import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";
import { Loader2 } from "@/components/icons";
import { CompetitorsAudienceClient } from "./CompetitorsAudienceClient";

export const metadata: Metadata = {
  title: "Competitors' Common Audience | Dopamyn",
  description:
    "Discover the overlapping audience between you and your competitors. Identify shared fans and common followers to target high-value accounts.",
  alternates: {
    canonical: `${APP_URL}/competitors/audience`,
  },
  openGraph: {
    url: `${APP_URL}/competitors/audience`,
  },
};

export default function CompetitorsAudiencePage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-light-primary" />
        </div>
      }
    >
      <CompetitorsAudienceClient />
    </Suspense>
  );
}
