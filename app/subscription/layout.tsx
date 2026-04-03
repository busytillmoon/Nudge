import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Subscribe | VIP Plans | Dopamyn",
  description: "Upgrade to VIP for enhanced features. Pay with crypto via NOWPayments.",
  alternates: {
    canonical: `${APP_URL}/subscription`,
  },
};

export default function SubscriptionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
