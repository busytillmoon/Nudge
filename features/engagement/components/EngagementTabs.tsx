"use client";

import { useState } from "react";

type TabId = "my-posts" | "post-engagements";

interface Tab {
  id: TabId;
  label: string;
}

const tabs: Tab[] = [
  { id: "my-posts", label: "My Posts" },
  { id: "post-engagements", label: "Post Engagements" },
];

interface EngagementTabsProps {
  activeTab: TabId;
  onTabChange: (tabId: TabId) => void;
  children: React.ReactNode;
}

export function EngagementTabs({ activeTab, onTabChange, children }: EngagementTabsProps) {
  return (
    <div>
      {/* Tab Navigation - Sticky */}
      <div className="sticky top-[var(--app-sticky-top)] border-b border-subtle-border mb-2 z-10 pt-4">
        <div className="flex justify-start items-center">
          <nav className="-mb-px flex space-x-8">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === tab.id
                    ? "border-red text-primary-text"
                    : "border-transparent text-tertiary-text hover:text-tertiary-text hover:border-subtle-border"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Tab Content */}
      <div className="pt-4">
        {children}
      </div>
    </div>
  );
}
