"use client";

import { Loader2 } from "@/components/icons";
import CompetitorsResultsView from "@/features/competitors/components/CompetitorsResultsView";
import { useCompetitors } from "@/features/competitors/api";

export default function CompetitorsPage() {
  const { data: competitorsData, isLoading } = useCompetitors();
  const watchlistShortId = competitorsData?.short_id || null;

  if (isLoading && !watchlistShortId) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-red" />
      </div>
    );
  }

  return (
    <div className="min-h-screen-minus-header">
      <CompetitorsResultsView watchlistShortId={watchlistShortId} />
    </div>
  );
}
