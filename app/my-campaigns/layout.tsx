import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";

const domain = APP_URL ;

export const metadata: Metadata = {
  title: "My Campaigns",
  description: "Manage your campaigns and track your participation. View created campaigns, received campaigns, and monitor your campaign performance.",
  alternates: {
    canonical: `${domain}/my-campaigns`,
  },
  openGraph: {
    url: `${domain}/my-campaigns`,
  },
};

export default function MyCampaignsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

