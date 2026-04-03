"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Trophy, Users, ArrowLeft } from "@/components/icons";
import { getCreatorByHandle } from "../api";
import type { CreatorWithStats } from "../types";

const DEFAULT_GRADIENT =
  "radial-gradient(ellipse at center top, #ff676730 0%, #ff676720 25%, transparent 70%)";

export function CreatorDetailClient({ handle }: { handle: string }) {
  const [creator, setCreator] = useState<CreatorWithStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getCreatorByHandle(handle)
      .then(setCreator)
      .catch(() => setCreator(null))
      .finally(() => setLoading(false));
  }, [handle]);

  if (loading) {
    return (
      <div className="flex justify-center min-h-screen pt-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary-text" />
      </div>
    );
  }

  if (!creator) {
    return (
      <div className="min-h-screen pt-6 mx-4">
        <p className="text-secondary-text">Creator not found.</p>
        <Link
          href="/studio/creators"
          className="inline-flex items-center gap-2 mt-4 text-primary-text hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back to creators
        </Link>
      </div>
    );
  }

  const title = creator.profile?.name ?? creator.creator_x_handle;
  const imgUrl = creator.profile?.profile_image_url;

  return (
    <div className="min-h-screen pt-6">
      <div className="mx-4 mb-6">
        <Link
          href="/studio/creators"
          className="inline-flex items-center gap-2 text-secondary-text hover:text-primary-text text-sm mb-4"
        >
          <ArrowLeft className="w-4 h-4" /> Back to creators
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
                {creator.creator_x_handle.slice(0, 2).toUpperCase()}
              </span>
            </div>
          )}
          <div>
            <h1 className="text-2xl font-bold text-primary-text">
              {title}
            </h1>
            <p className="text-secondary-text">
              @{creator.creator_x_handle}
            </p>
            {creator.profile?.bio && (
              <p className="text-secondary-text text-sm mt-2 max-w-xl">
                {creator.profile.bio}
              </p>
            )}
            {creator.profile?.followers_count != null && (
              <p className="text-tertiary-text text-sm mt-1">
                {creator.profile.followers_count.toLocaleString()} followers
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-6 mt-8 text-secondary-text">
          <span className="flex items-center gap-2">
            <Trophy className="w-5 h-5" />
            <span className="font-medium text-primary-text">
              {creator.total_campaigns_participated}
            </span>{" "}
            campaigns participated
          </span>
          <span className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            <span className="font-medium text-primary-text">
              {creator.total_tasks_finished}
            </span>{" "}
            tasks finished
          </span>
          <span className="flex items-center gap-2">
            <span className="font-medium text-primary-text">
              $
              {creator.total_rewards_won.toLocaleString("en-US", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 0,
              })}
            </span>{" "}
            rewards won
          </span>
        </div>

        <div className="mt-8">
          <Link
            href={`/studio/campaigns?creator=${encodeURIComponent(creator.creator_x_handle)}`}
            className="inline-flex items-center gap-2 rounded-lg border border-neutral-border px-4 py-2 text-sm font-medium text-primary-text hover:bg-secondary-bg"
          >
            View campaigns by this creator
          </Link>
        </div>
      </div>
    </div>
  );
}
