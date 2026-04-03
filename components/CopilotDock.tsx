"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Bot,
  ChevronRight,
  Sparkles,
  Send,
  Lightbulb,
  Target,
  Megaphone,
  Rocket,
  FileText,
  X,
} from "@/components/icons";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface CopilotDockProps {
  selectedCount?: number;
  dateRange?: string;
  workspace?: string;
}

export default function CopilotDock({
  selectedCount = 0,
  dateRange = "Last 30 days",
  workspace = "Default",
}: CopilotDockProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const [output, setOutput] = useState<{
    summary: string;
    insights: string[];
    actions: string[];
  } | null>(null);
  const pathname = usePathname();

  // Get page name from pathname
  const getPageName = () => {
    const path = pathname?.split("/").filter(Boolean);
    if (path.length === 0) return "Explore";
    const lastSegment = path[path.length - 1];
    return lastSegment
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  const quickActions = [
    { label: "Generate Plan", icon: Sparkles, action: "plan" },
    { label: "Build Audience", icon: Target, action: "audience" },
    { label: "Create Outreach", icon: Megaphone, action: "outreach" },
    { label: "Create Campaign", icon: Rocket, action: "campaign" },
    { label: "Create Report", icon: FileText, action: "report" },
  ];

  const handleQuickAction = (action: string) => {
    // Mock output for demo
    setOutput({
      summary: `Generated ${action} based on current context.`,
      insights: [
        `Key insight 1 for ${action}`,
        `Key insight 2 for ${action}`,
        `Key insight 3 for ${action}`,
      ],
      actions: [
        `Action 1: Implement ${action} strategy`,
        `Action 2: Review and refine approach`,
        `Action 3: Execute and monitor results`,
      ],
    });
    setIsExpanded(true);
  };

  const handleQuery = () => {
    if (!query.trim()) return;
    // Mock output for demo
    setOutput({
      summary: `Analysis for: "${query}"`,
      insights: [
        `Insight 1 related to your query`,
        `Insight 2 with actionable data`,
        `Insight 3 highlighting opportunities`,
      ],
      actions: [
        `Next step 1 based on analysis`,
        `Next step 2 to optimize results`,
        `Next step 3 for long-term success`,
      ],
    });
    setIsExpanded(true);
    setQuery("");
  };

  if (!isExpanded) {
    return (
      <div className="fixed right-0 top-1/2 -translate-y-1/2 z-50 hidden lg:block">
        <button
          onClick={() => setIsExpanded(true)}
          className="bg-red text-inverse-text p-3 rounded-l-lg shadow-lg hover:bg-[#C13838] transition-colors"
          aria-label="Open Copilot"
        >
          <Bot className="w-5 h-5" />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed right-0 top-0 h-full w-96 bg-primary-bg border-l border-neutral-border z-40 hidden lg:flex flex-col shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-neutral-border">
        <div className="flex items-center gap-2">
          <Bot className="w-5 h-5 text-red" />
          <h2 className="font-semibold text-primary-text">AI Copilot</h2>
        </div>
        <button
          onClick={() => setIsExpanded(false)}
          className="p-1 hover:bg-secondary-bg rounded transition-colors"
          aria-label="Collapse Copilot"
        >
          <ChevronRight className="w-4 h-4 text-secondary-text" />
        </button>
      </div>

      {/* Context Chips */}
      <div className="p-4 border-b border-neutral-border space-y-2">
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline" className="text-xs">
            {getPageName()}
          </Badge>
          <Badge variant="outline" className="text-xs">
            {dateRange}
          </Badge>
          <Badge variant="outline" className="text-xs">
            {workspace}
          </Badge>
          {selectedCount > 0 && (
            <Badge variant="outline" className="text-xs">
              {selectedCount} selected
            </Badge>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="p-4 border-b border-neutral-border">
        <p className="text-xs font-medium text-secondary-text mb-2">
          Quick Actions
        </p>
        <div className="grid grid-cols-2 gap-2">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Button
                key={action.action}
                variant="secondary"
                
                onClick={() => handleQuickAction(action.action)}
                className="justify-start text-xs"
              >
                <Icon className="w-3 h-3" />
                {action.label}
              </Button>
            );
          })}
        </div>
      </div>

      {/* Input */}
      <div className="p-4 border-b border-neutral-border">
        <div className="flex gap-2">
          <Input
            placeholder="Ask Copilot..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleQuery()}
            className="flex-1"
          />
          <Button
            size="icon"
            onClick={handleQuery}
            disabled={!query.trim()}
            className="flex-shrink-0"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Output */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {output ? (
          <>
            {/* Summary */}
            <Card className="bg-secondary-bg border-neutral-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-primary-text">
                  Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-secondary-text">{output.summary}</p>
              </CardContent>
            </Card>

            {/* Insights */}
            <Card className="bg-secondary-bg border-neutral-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-primary-text flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-yellow" />
                  Top 3 Insights
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {output.insights.map((insight, idx) => (
                    <li
                      key={idx}
                      className="text-sm text-secondary-text flex items-start gap-2"
                    >
                      <span className="text-red mt-1">•</span>
                      <span>{insight}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            {/* Actions */}
            <Card className="bg-secondary-bg border-neutral-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-primary-text">
                  Next 3 Actions
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {output.actions.map((action, idx) => (
                    <li
                      key={idx}
                      className="text-sm text-secondary-text flex items-start gap-2"
                    >
                      <span className="text-red mt-1">→</span>
                      <span>{action}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="flex flex-col gap-2 pt-2">
              <Button variant="outline"  className="w-full">
                Save as Template
              </Button>
              <Button variant="outline"  className="w-full">
                Send to Campaign Builder
              </Button>
              <Button variant="outline"  className="w-full">
                Add to Outreach
              </Button>
            </div>

            <Button
              variant="ghost"
              
              onClick={() => setOutput(null)}
              className="w-full mt-2"
            >
              <X className="w-4 h-4 mr-2" />
              Clear
            </Button>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center p-8">
            <Bot className="w-12 h-12 text-tertiary-text mb-4 opacity-50" />
            <p className="text-sm text-tertiary-text">
              Ask me anything or use quick actions to get started
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

