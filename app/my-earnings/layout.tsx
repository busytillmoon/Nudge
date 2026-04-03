import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";
const domain = APP_URL ;

export const metadata: Metadata = {
  title: " My Earnings | Your Referral & Campaign Earnings",
  description: "Track your earnings from referrals and campaign completions. View detailed breakdowns of referral rewards, campaign earnings, and transaction history.",
  alternates: {
    canonical: `${domain}/my-earnings`,
  },
  openGraph: {
    url: `${domain}/my-earnings`,
  },
};

export default function MyEarningsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

