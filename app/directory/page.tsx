import type { Metadata } from "next";
import {
  PageBody,
  PageScrollArea,
  PageSection,
  PageViewport,
} from "@/components/ui/page-shell";
import { APP_URL } from "@/lib/constants";
import DirectoryPageClient from "./page-client";
import {
  DIRECTORY_INTENT_CATEGORIES,
  DIRECTORY_INTENT_QUICK_LINKS,
  DIRECTORY_INTENT_TEMPLATES,
} from "@/features/directory/config/directoryIntentPaths";

export const metadata: Metadata = {
  title: "Web3 Directory | Dopamyn",
  description:
    "Use a chat-first landing to find the right people, companies, and teams in Web3, then jump into a generated directory search.",
  alternates: {
    canonical: `${APP_URL}/directory`,
  },
  openGraph: {
    url: `${APP_URL}/directory`,
  },
};

export default function DirectoryOverviewPage() {
  return (
    <PageViewport>
      <PageBody>
        <PageScrollArea className="pr-1">
          <PageSection className="mx-auto flex min-h-full w-full max-w-6xl lg:h-full">
            <DirectoryPageClient
              categories={DIRECTORY_INTENT_CATEGORIES}
              templates={DIRECTORY_INTENT_TEMPLATES}
              quickLinks={DIRECTORY_INTENT_QUICK_LINKS}
            />
          </PageSection>
        </PageScrollArea>
      </PageBody>
    </PageViewport>
  );
}
