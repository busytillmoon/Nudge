import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";

const domain = APP_URL;

export const metadata: Metadata = {
  title: "My Profile | AmbassadorFi",
  description:
    "View your profile, earnings snapshot, activity, referral link, and profile completion checklist.",
  alternates: {
    canonical: `${domain}/my-profile`,
  },
  openGraph: {
    url: `${domain}/my-profile`,
  },
};

export default function MyProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
