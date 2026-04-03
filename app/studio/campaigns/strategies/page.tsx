"use client";

import { StrategiesLanding } from "@/features/campaign/components/strategies-landing";
import { useRouter } from "next/navigation";

export default function CampaignStrategiesPage() {
  const router = useRouter();

  const handleStartNewQuest = () => {
    router.push("/studio/campaigns/create/new");
  };

  const handleSelectTemplate = (templateId: string) => {
    router.push(`/studio/campaigns/create/new?templateId=${templateId}`);
  };

  return (
    <StrategiesLanding
      onStartNewQuest={handleStartNewQuest}
      onSelectTemplate={handleSelectTemplate}
    />
  );
}
