import { Suspense } from "react";
import { CreatorsClient } from "@/features/studio/components/CreatorsClient";
import { Loader2 } from "@/components/icons";
import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Studio Participants | Dopamyn",
  description:
    "Explore campaign participants on Dopamyn — stats, participation, and rewards earned.",
  alternates: { canonical: `${APP_URL}/studio/creators` },
};

export default function StudioCreatorsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center min-h-screen pt-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary-text" />
        </div>
      }
    >
      <CreatorsClient />
    </Suspense>
  );
}
