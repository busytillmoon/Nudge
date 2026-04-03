import { Suspense } from "react";
import { BrandsClient } from "@/features/studio/components/BrandsClient";
import { Loader2 } from "@/components/icons";
import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Studio Campaign Hosts | Dopamyn",
  description:
    "Explore campaign hosts on Dopamyn — participation and rewards distributed.",
  alternates: { canonical: `${APP_URL}/studio/brands` },
};

export default function StudioBrandsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center min-h-screen pt-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary-text" />
        </div>
      }
    >
      <BrandsClient />
    </Suspense>
  );
}
