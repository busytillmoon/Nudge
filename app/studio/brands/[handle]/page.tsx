import { Suspense } from "react";
import { BrandEngagementClient } from "@/features/studio/components/BrandEngagementClient";
import { Loader2 } from "@/components/icons";
import type { Metadata } from "next";

type Props = { params: Promise<{ handle: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params;
  return {
    title: `Brand @${handle} | Studio | Dopamyn`,
    description: `Engagement and posts for @${handle} on Dopamyn.`,
  };
}

export default async function StudioBrandHandlePage({ params }: Props) {
  const { handle } = await params;
  return (
    <Suspense
      fallback={
        <div className="flex justify-center min-h-screen pt-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary-text" />
        </div>
      }
    >
      <BrandEngagementClient handle={handle} />
    </Suspense>
  );
}
