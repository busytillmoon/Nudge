import { CampaignsProvider } from "@/features/followers-analytics/components/campaigns-context";
import { NuqsAdapter } from 'nuqs/adapters/next/app'
import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";

const domain = APP_URL;

export const metadata: Metadata = {
  title: "Followers analytics | Your Dopamyn Account & Settings",
  description: "View and manage your Dopamyn profile. Track your earnings, referrals, leaderboard rank, and update your wallet addresses.",
  alternates: {
    canonical: `${domain}/data-room/follower-analytics`,
  },
  openGraph: {
    url: `${domain}/data-room/follower-analytics`,
  },
};

export default function FollowerAnalyticsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <NuqsAdapter>
      <CampaignsProvider>
        {children}
      </CampaignsProvider>
    </NuqsAdapter>
  )
}
