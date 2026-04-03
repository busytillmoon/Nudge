import { Suspense } from "react";
import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";
import { Loader2 } from "@/components/icons";
import { ForYouClient } from "./ForYouClient";

export const metadata: Metadata = {
  title: "For You | Dopamyn",
  description:
    "Your personalised Dopamyn dashboard — track your Dope Score, manage competitors, build audience lists, and launch campaigns tailored to your growth.",
  alternates: {
    canonical: `${APP_URL}/for-you`,
  },
  openGraph: {
    url: `${APP_URL}/for-you`,
  },
};

export default function ForYouPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[50vh]">
          <Loader2 className="w-6 h-6 text-red animate-spin" />
        </div>
      }
    >
      <ForYouClient />
    </Suspense>
  );
}
