"use client";

import { DraftsLanding } from "@/features/campaign/components/drafts-landing";
import { useRouter } from "next/navigation";

export default function CampaignDraftsPage() {
  const router = useRouter();

  const handleStartNewQuest = () => {
    router.push("/studio/campaigns/create/new");
  };

  const handleSelectDraft = (draftId: string) => {
    router.push(`/studio/campaigns/create/new?draftId=${draftId}`);
  };

  const handleDeleteDraft = (draftId: string) => {
    // Draft deletion is handled in DraftsLanding component
  };

  return (
    <DraftsLanding
      onStartNewQuest={handleStartNewQuest}
      onSelectDraft={handleSelectDraft}
      onDeleteDraft={handleDeleteDraft}
    />
  );
}
