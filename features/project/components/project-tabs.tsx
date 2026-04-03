"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ReactNode } from "react";

interface ProjectTabsProps {
  mindshareContent: ReactNode;
  campaignsContent: ReactNode;
  analyticsContent: ReactNode;
}

export function ProjectTabs({
  mindshareContent,
  campaignsContent,
  analyticsContent,
}: ProjectTabsProps) {
  return (
    <Tabs defaultValue="mindshare" className="w-full">
      <div className="w-full overflow-x-auto overflow-y-hidden sticky top-0 z-10 bg-primary-bg/95 backdrop-blur-sm border-b border-neutral-border">
        <TabsList className="inline-flex min-w-fit bg-transparent border-b border-neutral-border w-full justify-start">
          <TabsTrigger
            value="mindshare"
            className="relative h-10 px-4 text-sm font-medium text-secondary-text transition-all duration-200 hover:text-primary-text data-[state=active]:text-primary-text data-[state=active]:border-b-4 data-[state=active]:border-red whitespace-nowrap -mb-[2px]"
          >
            Mindshare (Ambassadors)
          </TabsTrigger>
          <TabsTrigger
            value="campaigns"
            className="relative h-10 px-4 text-sm font-medium text-secondary-text transition-all duration-200 hover:text-primary-text data-[state=active]:text-primary-text data-[state=active]:border-b-4 data-[state=active]:border-red whitespace-nowrap -mb-[2px]"
          >
            Campaigns / Tasks
          </TabsTrigger>
          <TabsTrigger
            value="analytics"
            className="relative h-10 px-4 text-sm font-medium text-secondary-text transition-all duration-200 hover:text-primary-text data-[state=active]:text-primary-text data-[state=active]:border-b-4 data-[state=active]:border-red whitespace-nowrap -mb-[2px]"
          >
            Account Analytics
          </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent
        value="mindshare"
        className="mt-6 animate-in fade-in-0 duration-300"
      >
        {mindshareContent}
      </TabsContent>

      <TabsContent
        value="campaigns"
        className="mt-6 animate-in fade-in-0 duration-300"
      >
        {campaignsContent}
      </TabsContent>

      <TabsContent
        value="analytics"
        className="mt-6 animate-in fade-in-0 duration-300"
      >
        {analyticsContent}
      </TabsContent>
    </Tabs>
  );
}

