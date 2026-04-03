import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";

const domain = APP_URL ;

export const metadata: Metadata = {
  title: "My Profile | Redirecting to Profile Summary",
  description:
    "My Profile now resolves to the unified Profile Summary page for Project DNA and profile intelligence.",
  alternates: {
    canonical: `${domain}/profile-summary`,
  },
  openGraph: {
    url: `${domain}/profile-summary`,
  },
};

export default function MyProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
