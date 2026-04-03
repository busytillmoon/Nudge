import { Loader2 } from "@/components/icons";

export default function ProjectPageLoading() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-primary-bg">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-primary-text" />
        <p className="text-secondary-text">Loading project...</p>
      </div>
    </div>
  );
}

