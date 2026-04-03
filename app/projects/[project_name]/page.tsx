import ProjectPageClient from "@/features/project/components/project-page-client";

interface ProjectPageProps {
  params: Promise<{
    project_name: string;
  }>;
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { project_name } = await params;

  return <ProjectPageClient projectName={project_name} />;
}
