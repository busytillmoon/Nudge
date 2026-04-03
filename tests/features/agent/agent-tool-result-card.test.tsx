// @vitest-environment jsdom

import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  ToolResultCard,
  summarizeToolResult,
} from "@/features/agent/components/AgentToolResultCard";
import type { AgentMessagePart } from "@/features/agent/components/agent-chat-types";

vi.mock("ai", () => ({
  isToolUIPart: (part: { type?: string }) => part?.type?.startsWith("tool-") ?? false,
}));

describe("AgentToolResultCard", () => {
  it("[agent-tool-result-card-follower-quality] renders follower quality metrics instead of transport metadata", () => {
    render(
      <ToolResultCard
        toolName="analyzeFollowerQuality"
        onNavigate={vi.fn()}
        result={{
          success: true,
          handle: "latebuddha",
          summary: {
            result: {
              followers: {
                total: 96,
                category_ranking: "Top 32% in your category",
                top_countries: {
                  "South Asia": 30,
                  "East Asia & Pacific": 12,
                  Africa: 11,
                },
              },
              smarts: { total: 5, category_ranking: "Top 32% in your category" },
              verified: { total: 32, category_ranking: "Top 32% in your category" },
              kols: { total: 8, category_ranking: "Top 32% in your category" },
              traders: { total: 1, category_ranking: "Top 32% in your category" },
            },
            message: "Followers summary fetched successfully",
          },
          tagSegments: {
            result: {
              segments: [
                { label: "All", count: 96 },
                { label: "KOLs", count: 9 },
                { label: "Projects", count: 10 },
              ],
            },
            message: "Follower tag segments fetched successfully",
          },
        }}
      />
    );

    expect(
      Boolean(
        screen.queryByText(
          "96 followers • 5 smart followers • 32 verified followers • 8 KOLs • 1 trader"
        )
      )
    ).toEqual(true);
    expect(Boolean(screen.queryByText("Smart followers"))).toEqual(true);
    expect(Boolean(screen.queryByText("South Asia: 30 • East Asia & Pacific: 12 • Africa: 11"))).toEqual(true);
    expect(Boolean(screen.queryByText("Follower tag segments fetched successfully"))).toEqual(false);
  });

  it("[agent-tool-result-card-follower-quality-summary] summarizes follower quality with actual metrics", () => {
    const part: AgentMessagePart = {
      type: "tool-analyzeFollowerQuality",
      state: "output-available",
      output: {
        success: true,
        summary: {
          result: {
            followers: { total: 96 },
            smarts: { total: 5 },
            verified: { total: 32 },
            kols: { total: 8 },
            traders: { total: 1 },
          },
        },
      },
    } as AgentMessagePart;

    expect(
      summarizeToolResult("analyzeFollowerQuality", part)
    ).toEqual(
      "96 followers • 5 smart followers • 32 verified followers • 8 KOLs • 1 trader"
    );
  });
  it("[agent-tool-result-card-renders-generic-cta] renders a generic tool CTA and routes navigation through the shared handler", () => {
    const onNavigate = vi.fn();

    render(
      <ToolResultCard
        toolName="analyzeDmHistory"
        onNavigate={onNavigate}
        result={{
          success: true,
          summary: "No synced DM history is available yet.",
          cta: {
            label: "Connect X for DMs",
            href: "/studio/integrations/xdm",
            description: "Open XDM integrations to connect an account.",
          },
        }}
      />
    );

    const actionButton = screen.getByRole("button", {
      name: "Connect X for DMs",
    });

    expect(Boolean(actionButton)).toEqual(true);
    expect(
      Boolean(screen.queryByText("Open XDM integrations to connect an account."))
    ).toEqual(true);

    fireEvent.click(actionButton);

    expect(onNavigate).toHaveBeenCalledWith("/studio/integrations/xdm");
  });
});
