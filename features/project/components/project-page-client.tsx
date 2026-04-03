"use client";

import { useState, useEffect } from "react";
import { Loader2 } from "@/components/icons";
import { ProjectHeaderCard } from "./project-header-card";
import { ProjectTabs } from "./project-tabs";
import { MindshareTab } from "./mindshare/mindshare-tab";
import { CampaignsTab } from "./campaigns/campaigns-tab";
import { AnalyticsTab } from "./analytics/analytics-tab";
import { getProjectDummyData } from "@/features/project/api/mock";
import { ProjectDummyData } from "@/features/project/types";

interface ProjectPageClientProps {
  projectName: string;
}

export default function ProjectPageClient({ projectName }: ProjectPageClientProps) {
  const [data, setData] = useState<ProjectDummyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        // Simulate API call delay
        await new Promise((resolve) => setTimeout(resolve, 500));
        const projectData = getProjectDummyData(projectName);
        setData(projectData);
      } catch (err) {
        setError("Failed to load project data");
        console.error("Error loading project data:", err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [projectName]);

  useEffect(() => {
    if (typeof document === "undefined") return;

    if (loading || error || !data) {
      document.title = `Project | ${projectName}`;
      return;
    }

    const label =
      data.project.name?.trim() ||
      data.project.handle?.trim() ||
      projectName;
    document.title = `Project | ${label}`;
  }, [data, error, loading, projectName]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-primary-bg">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary-text" />
          <p className="text-secondary-text">Loading project...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-primary-bg">
        <div className="text-center space-y-4 px-4">
          <h1 className="text-2xl font-bold text-primary-text">Error</h1>
          <p className="text-secondary-text">{error || "Project not found"}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-primary-bg text-primary-text">
      {/* Project Header */}
      <ProjectHeaderCard project={data.project} />

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs with Content */}
        <ProjectTabs
          mindshareContent={
            <MindshareTab
              mindshare={data.mindshare}
              topAccounts={data.top_accounts}
              topTweets={data.top_tweets}
              ambassadors={data.ambassadors}
              projectName={data.project.name}
              projectHandle={data.project.handle}
            />
          }
          campaignsContent={
            <CampaignsTab
              campaigns={data.campaigns}
              aiLogs={data.ai_logs}
              activityFeed={data.activity_feed}
            />
          }
          analyticsContent={<AnalyticsTab analytics={data.analytics} />}
        />
      </div>
    </div>
  );
}
