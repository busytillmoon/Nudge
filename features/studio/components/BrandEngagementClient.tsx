"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, ArrowLeft } from "@/components/icons";
import { getBrandByHandle } from "../api";
import { EngagementHeader } from "@/features/engagement/components/EngagementHeader";
import { PostEngagementsTab } from "@/features/engagement/components/PostEngagementsTab";

export function BrandEngagementClient({ handle }: { handle: string }) {
  const [brand, setBrand] = useState<Awaited<ReturnType<typeof getBrandByHandle>> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getBrandByHandle(handle)
      .then(setBrand)
      .catch(() => setBrand(null))
      .finally(() => setLoading(false));
  }, [handle]);

  if (loading) {
    return (
      <div className="flex justify-center min-h-screen pt-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary-text" />
      </div>
    );
  }

  if (!brand) {
    return (
      <div className="min-h-screen pt-6 mx-4">
        <p className="text-secondary-text">Brand not found.</p>
        <Link
          href="/studio/brands"
          className="inline-flex items-center gap-2 mt-4 text-primary-text hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back to brands
        </Link>
      </div>
    );
  }

  const brandProfile = {
    name: brand.profile?.name ?? brand.project_handle,
    profile_image_url: brand.profile?.profile_image_url ?? undefined,
  };

  // Use canonical brand handle from API so engagement APIs fetch this brand's data (not current user)
  const brandHandle = brand.project_handle;

  return (
    <div className="min-h-[calc(100vh-56px)] page-stack">
      <div>
        <EngagementHeader
          handle={brandHandle}
          brandProfile={brandProfile}
          backLink={{ href: "/studio/brands", label: "Back to brands" }}
        />
      </div>
      <div className="m-0 p-0">
        <PostEngagementsTab handle={brandHandle} />
      </div>
    </div>
  );
}
