import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";
const domain = APP_URL ;

export const metadata: Metadata = {
  title: "Profile",
  description: "View your Twitter profile and wallet information on Dopamyn.",
  alternates: {
    canonical: `${domain}/profile`,
  },
  openGraph: {
    url: `${domain}/profile`,
  },
};

export default function ProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

