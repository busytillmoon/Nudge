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
    title: `@${normalizedHandle} | Project | Dopamyn`,
    description: `Project intelligence for @${normalizedHandle} on Dopamyn.`,
  };
}

export default async function ProjectHandlePage({ params }: Props) {
  const { handle } = await params;

  return <ProjectHandlePageClient handle={normalizeHandle(handle)} />;
}
