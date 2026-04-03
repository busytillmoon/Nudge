import { Loader2 } from "@/components/icons";
import { Suspense } from "react";
import { FollowersAnalyticsContent } from "./followers-analytics-content";
import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: "Follower Analytics | Dopamyn",
  description:
    "Analyse your follower base — segment by smart followers, influencers, VCs, and more. Build targeted audience lists for campaigns and outreach.",
  alternates: {
    canonical: `${APP_URL}/data-room/follower-analytics`,
  },
  openGraph: {
    url: `${APP_URL}/data-room/follower-analytics`,
  },
};

export default function FollowerAnalyticsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-primary-bg flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-8 h-8 animate-spin text-red" />
            <p className="text-secondary-text">
              Loading followers analytics...
            </p>
          </div>
        </div>
      }
    >
      <FollowersAnalyticsContent />
    </Suspense>
  );
}
