import { Suspense } from "react";
import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";
import { Loader2 } from "@/components/icons";
import { MyEarningsClient } from "./MyEarningsClient";

export const metadata: Metadata = {
  title: "My Earnings | Dopamyn",
  description:
    "Track your Dopamyn earnings — referral rewards, campaign payouts, and transaction history all in one place.",
  alternates: {
    canonical: `${APP_URL}/my-earnings`,
  },
  openGraph: {
    url: `${APP_URL}/my-earnings`,
  },
};

export default function MyEarningsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-light-primary" />
        </div>
      }
    >
      <MyEarningsClient />
    </Suspense>
  );
}
