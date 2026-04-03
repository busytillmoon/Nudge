"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useUser } from "@/lib/auth/context/user-context";
import { QuestsClient } from "@/features/campaign/components/quests-client";
import { Loader2 } from "@/components/icons";

function MyCampaignsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useUser();

  // Auto-set creator filter if user is logged in and creator param is not set
  useEffect(() => {
    if (!user?.x_handle || searchParams.get("creator")) return;

    const params = new URLSearchParams(searchParams.toString());
    params.set("creator", user.x_handle);
    if (!params.get("status")) {
      params.set("status", "active");
    }

    const newUrl = `/studio/campaigns/my-campaigns?${params.toString()}`;
    router.replace(newUrl);
  }, [user?.x_handle, searchParams, router]);

  return <QuestsClient />;
}

export default function MyCampaignsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-light-primary" />
        </div>
      }
    >
      <MyCampaignsContent />
    </Suspense>
  );
}
