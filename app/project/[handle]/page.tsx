import type { Metadata } from "next";
import { ProjectHandlePageClient } from "@/features/project/components/ProjectHandlePageClient";

type Props = { params: Promise<{ handle: string }> };

function normalizeHandle(handle: string) {
  return handle.trim().replace(/^@/, "");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params;
  const normalizedHandle = normalizeHandle(handle);

  return {
    title: `@${normalizedHandle} | Project | Nudge`,
    description: `Project intelligence for @${normalizedHandle} on Nudge.`,
  };
}

export default async function ProjectHandlePage({ params }: Props) {
  const { handle } = await params;

  return <ProjectHandlePageClient handle={normalizeHandle(handle)} />;
}
