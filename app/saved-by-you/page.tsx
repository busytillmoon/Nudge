import { Suspense } from "react";
import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";
import { Loader2 } from "@/components/icons";
import { SavedByYouClient } from "./SavedByYouClient";

export const metadata: Metadata = {
  title: "Saved Audiences | Dopamyn",
  description:
    "View and manage your saved audience lists on Dopamyn — segment followers, track dynamic lists, and launch campaigns directly from your saved audiences.",
  alternates: {
    canonical: `${APP_URL}/saved-by-you`,
  },
  openGraph: {
    url: `${APP_URL}/saved-by-you`,
  },
};

export default function SavedByYouPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-light-primary" />
        </div>
      }
    >
      <SavedByYouClient />
    </Suspense>
  );
}
