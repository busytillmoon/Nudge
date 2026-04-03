"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Trophy, Users, ArrowLeft } from "@/components/icons";
import { getBrandByHandle } from "../api";
import type { ProjectWithStats } from "../types";

const DEFAULT_GRADIENT =
  "radial-gradient(ellipse at center top, #ff676730 0%, #ff676720 25%, transparent 70%)";

export function BrandDetailClient({ handle }: { handle: string }) {
  const [brand, setBrand] = useState<ProjectWithStats | null>(null);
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

  const title = brand.profile?.name ?? brand.project_handle;
  const imgUrl = brand.profile?.profile_image_url;

  return (
    <div className="min-h-screen pt-6">
      <div className="mx-4 mb-6">
        <Link
          href="/studio/brands"
          className="inline-flex items-center gap-2 text-secondary-text hover:text-primary-text text-sm mb-4"
        >
          <ArrowLeft className="w-4 h-4" /> Back to brands
        </Link>
      </div>

      <div
        className="mx-4 rounded-xl border border-card-border overflow-hidden bg-secondary-bg p-6 relative"
        style={
          {
            "--card-gradient": DEFAULT_GRADIENT,
            background: "var(--card-gradient)",
          } as React.CSSProperties
        }
      >
        <div className="flex flex-col sm:flex-row gap-6 items-start">
          {imgUrl ? (
            <img
              src={imgUrl}
              alt={title}
              className="w-24 h-24 rounded-full object-cover shrink-0"
            />
          ) : (
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-green to-blue flex items-center justify-center shrink-0">
              <span className="text-inverse-text font-bold text-2xl">
                {brand.project_handle.slice(0, 2).toUpperCase()}
              </span>
            </div>
          )}
          <div>
            <h1 className="text-2xl font-bold text-primary-text">
              {title}
            </h1>
            <p className="text-secondary-text">@{brand.project_handle}</p>
            {brand.profile?.bio && (
              <p className="text-secondary-text text-sm mt-2 max-w-xl">
                {brand.profile.bio}
              </p>
            )}
            {brand.profile?.followers_count != null && (
              <p className="text-tertiary-text text-sm mt-1">
                {brand.profile.followers_count.toLocaleString()} followers
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-6 mt-8 text-secondary-text">
          <span className="flex items-center gap-2">
            <Trophy className="w-5 h-5" />
            <span className="font-medium text-primary-text">
              {brand.total_campaigns}
            </span>{" "}
            campaigns
          </span>
          <span className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            <span className="font-medium text-primary-text">
              {brand.total_participants}
            </span>{" "}
            participants
          </span>
          <span className="flex items-center gap-2">
            <span className="font-medium text-primary-text">
              $
              {brand.total_rewards_distributed_usd.toLocaleString("en-US", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 0,
              })}
            </span>{" "}
            rewards distributed
          </span>
        </div>

        <div className="mt-8">
          <Link
            href={`/studio/campaigns?project_handle=${encodeURIComponent(brand.project_handle)}`}
            className="inline-flex items-center gap-2 rounded-lg border border-neutral-border px-4 py-2 text-sm font-medium text-primary-text hover:bg-secondary-bg"
          >
            View campaigns for this brand
          </Link>
        </div>
      </div>
    </div>
  );
}
