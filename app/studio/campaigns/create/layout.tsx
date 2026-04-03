import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";

const domain = APP_URL ;

export const metadata: Metadata = {
  title: "Create Campaign | Launch Reward Tasks & Earn on Dopamyn",
  description: "Create a new Web3 campaign on Dopamyn. Set up quests, define rewards, and launch automated on-chain reward campaigns for your community.",
  alternates: {
    canonical: `${domain}/studio/campaigns/create`,
  },
  openGraph: {
    url: `${domain}/studio/campaigns/create`,
  },
};

export default function CreateCampaignLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

