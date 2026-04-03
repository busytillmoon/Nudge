import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";

const domain = APP_URL;

export const metadata: Metadata = {
  title: "Profile DNA",
  description:
    "Read your merged Profile DNA with project context, readiness categories, and profile intelligence in one page.",
  alternates: {
    canonical: `${domain}/profile-dna`,
  },
  openGraph: {
    url: `${domain}/profile-dna`,
  },
};

export default function ProfileDnaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
