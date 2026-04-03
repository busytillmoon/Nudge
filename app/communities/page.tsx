import { Suspense } from "react";
import { Loader2 } from "@/components/icons";
import { CommunitiesClient } from "../../features/community/components/client";
import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";
const domain = APP_URL ;

export const metadata: Metadata = {
  title: "Communities",
  description: "Join Web3 communities and connect with like-minded creators and projects on Dopamyn.",
  alternates: {
    canonical: `${domain}/communities`,
  },
  openGraph: {
    url: `${domain}/communities`,
  },
};

export default function CommunitiesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-brand-400" />
        </div>
      }
    >
      <CommunitiesClient />
    </Suspense>
  );
}
