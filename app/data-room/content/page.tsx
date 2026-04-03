"use client";

import { MyPostsTab } from "@/features/engagement/components/MyPostsTab";
import { DataRoomPageIntro } from "../components/DataRoomPageIntro";

export default function ContentPage() {
  return (
    <div className="min-h-screen-minus-header page-stack">
      <DataRoomPageIntro
        title="Content"
        subtitle="Review post-level performance and content patterns to scale what drives qualified engagement."
      />
      <div className="space-y-6">
        <MyPostsTab />
      </div>
    </div>
  );
}
