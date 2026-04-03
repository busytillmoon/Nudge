import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";

const domain = APP_URL;

export const metadata: Metadata = {
  title: "Profile Summary | Redirecting to Profile DNA",
  description:
    "Legacy /profile-summary now resolves to the unified /profile-dna page.",
  alternates: {
    canonical: `${domain}/profile-dna`,
  },
  openGraph: {
    url: `${domain}/profile-dna`,
  },
};

export default function ProfileSummaryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}

