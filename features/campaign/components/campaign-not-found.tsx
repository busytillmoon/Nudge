import { Button } from "@/components/ui/button";
import Link from "next/link";

function QuestNotFound() {
  return (
    <div className="min-h-screen bg-primary-bg flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-primary-text mb-4">
          Campaign Not Found
        </h1>
        <p className="text-secondary-text mb-6">
          The campaign you're looking for doesn't exist or has been removed.
        </p>

        <Button asChild>
          <Link href="/studio/campaigns">Back to Campaigns</Link>
        </Button>
      </div>
    </div>
  );
}

export { QuestNotFound };
