"use client";

import { Coins, Loader2 } from "@/components/icons";
import { PageHeader } from "@/components/ui/page-header";
import { ReportPlaceholderState } from "../components/ReportPlaceholderState";
import { useProfileReportAccessState } from "@/features/profile-reports/access";

export default function TargetTokenBuyersPage() {
  const { canAccessTargetTokenBuyers, isLoading } = useProfileReportAccessState();

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-red" />
      </div>
    );
  }

  if (!canAccessTargetTokenBuyers) {
    return (
      <div className="page-stack">
        <PageHeader
          title="Token Buyer Demand"
          description="Identify the buyer segments most likely to convert before launch and keep demand healthy after TGE."
        />

        <section className="section-surface">
          <ReportPlaceholderState
            icon={Coins}
            title="Report unavailable for this account"
            description="This report is reserved for project accounts with a planned token launch or an already launched token."
          />
        </section>
      </div>
    );
  }

  return (
    <div className="page-stack">
      <PageHeader
        title="Token Buyer Demand"
        description="Map the buyer segments most likely to participate in launch demand and post-launch support."
      />

      <section className="section-surface">
        <ReportPlaceholderState
          icon={Coins}
          title="Buyer demand layer queued next"
          description="The route is ready for token-launch accounts. The next pass will add buyer-segment scoring, demand pockets, and launch actions."
        />
      </section>
    </div>
  );
}
