"use client";

import { useSearchParams } from "next/navigation";
import AiElementsLab from "@/features/agent/components/AiElementsLab";
import AgentChatDialog from "@/features/agent/components/AgentChatDialog";

export default function AgentsPageClient() {
  const searchParams = useSearchParams();

  if (searchParams.get("surface") === "ai-elements-lab") {
    return <AiElementsLab />;
  }

  return <AgentChatDialog mode="page" />;
}
