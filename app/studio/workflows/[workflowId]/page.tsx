import { WorkflowBuilderPage } from "@/features/workflows/components";

export default async function WorkflowBuilderRoutePage({
  params,
}: {
  params: Promise<{ workflowId: string }>;
}) {
  const resolvedParams = await params;
  return <WorkflowBuilderPage mode="existing" workflowId={resolvedParams.workflowId} />;
}
