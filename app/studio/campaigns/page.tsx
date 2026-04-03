import { Suspense } from "react";
import { QuestsClient } from "@/features/campaign/components/quests-client";
import { Loader2 } from "@/components/icons";
import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Dopamyn Campaigns | Discover Reward Tasks & Earn Instantly",
  description: "Discover live and upcoming creator campaigns on Dopamyn — complete tasks, earn on-chain rewards, and grow your influence. Transparent, fast, and gamified campaigns for Web3 communities.",
  alternates: {
    canonical: `${APP_URL}/studio/campaigns`,
  },
  openGraph: {
    url: `${APP_URL}/studio/campaigns`,
  },
};

export default function QuestsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-light-primary" />
        </div>
      }
    >
      <QuestsClient />
    </Suspense>
  );
}
