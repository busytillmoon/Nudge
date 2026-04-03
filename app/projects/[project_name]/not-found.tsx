import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ProjectNotFound() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-primary-bg">
      <div className="text-center space-y-4 px-4">
        <h1 className="text-3xl font-bold text-primary-text">Project Not Found</h1>
        <p className="text-secondary-text max-w-md">
          The project you&apos;re looking for doesn&apos;t exist or has been removed.
        </p>
        <div className="pt-4">
          <Link href="/projects">
            <Button variant="default">
              Browse All Projects
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

