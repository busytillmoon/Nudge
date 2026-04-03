import { Suspense } from "react";
import type { Metadata } from "next";
import { APP_URL } from "@/lib/constants";
import { Loader2 } from "@/components/icons";
import { IntegrationsClient } from "./IntegrationsClient";

export const metadata: Metadata = {
  title: "Integrations | Dopamyn Studio",
  description:
    "Connect external services to your Dopamyn Studio — set up 𝕏 DM automations, manage connected accounts, and streamline your outreach workflow.",
  alternates: {
    canonical: `${APP_URL}/studio/integrations`,
  },
  openGraph: {
    url: `${APP_URL}/studio/integrations`,
  },
};

export default function IntegrationsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="w-8 h-8 animate-spin text-light-primary" />
        </div>
      }
    >
      <IntegrationsClient />
    </Suspense>
  );
}
