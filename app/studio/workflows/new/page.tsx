import { WorkflowBuilderPage } from "@/features/workflows/components";

export default async function NewWorkflowPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string }>;
}) {
  const resolvedSearchParams = await searchParams;
  const templateId = resolvedSearchParams.template;

  return <WorkflowBuilderPage mode="draft" templateId={templateId} />;
}
