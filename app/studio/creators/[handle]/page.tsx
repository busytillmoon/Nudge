import { Suspense } from "react";
import { CreatorDetailClient } from "@/features/studio/components/CreatorDetailClient";
import { Loader2 } from "@/components/icons";
import type { Metadata } from "next";

type Props = { params: Promise<{ handle: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params;
  return {
    title: `Creator @${handle} | Studio | Dopamyn`,
    description: `Creator @${handle} — campaigns, participants, and rewards on Dopamyn.`,
  };
}

export default async function StudioCreatorHandlePage({ params }: Props) {
  const { handle } = await params;
  return (
    <Suspense
      fallback={
        <div className="flex justify-center min-h-screen pt-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary-text" />
        </div>
      }
    >
      <CreatorDetailClient handle={handle} />
    </Suspense>
  );
}
