// @vitest-environment jsdom

import React from "react";
import { render, screen } from "@testing-library/react";
import AiElementsLab from "@/features/agent/components/AiElementsLab";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  setHeaderContent: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mocks.push,
  }),
}));

vi.mock("@/contexts/HeaderContext", () => ({
  useHeader: () => ({
    setHeaderContent: mocks.setHeaderContent,
  }),
}));

vi.mock("@/components/ui/tooltip", () => ({
  TooltipProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  Tooltip: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  TooltipTrigger: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  TooltipContent: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock("@xyflow/react", () => ({
  MarkerType: {
    ArrowClosed: "arrow-closed",
  },
  Position: {
    Left: "left",
    Right: "right",
    Bottom: "bottom",
    Top: "top",
  },
  ReactFlow: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="react-flow">{children}</div>
  ),
  Background: () => <div data-testid="react-flow-background" />,
  Controls: ({ children }: { children?: React.ReactNode }) => (
    <div data-testid="react-flow-controls">{children}</div>
  ),
  Handle: () => <div data-testid="react-flow-handle" />,
  NodeToolbar: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="react-flow-toolbar">{children}</div>
  ),
  Panel: ({ children }: { children?: React.ReactNode }) => (
    <div data-testid="react-flow-panel">{children}</div>
  ),
  BaseEdge: () => <div data-testid="react-flow-edge" />,
  getBezierPath: () => ["M0 0 C 0 0 1 1 1 1"],
  getSimpleBezierPath: () => ["M0 0 C 0 0 1 1 1 1"],
  useInternalNode: () => ({
    internals: {
      positionAbsolute: { x: 0, y: 0 },
      handleBounds: {
        source: [{ position: "right", width: 10, height: 10, x: 0, y: 0 }],
        target: [{ position: "left", width: 10, height: 10, x: 0, y: 0 }],
      },
    },
  }),
}));

describe("AiElementsLab", () => {
  beforeEach(() => {
    mocks.push.mockReset();
    mocks.setHeaderContent.mockReset();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
  });

  it("[ai-elements-lab-renders-all-component-badges] renders the dedicated manual QA surface with badges for every ai-elements primitive covered by the hardcoded lab", () => {
    render(<AiElementsLab />);

    expect(Boolean(screen.getByText("AI Elements Lab"))).toEqual(true);
    expect(Boolean(screen.getByText("Flow Lab"))).toEqual(true);
    expect(Boolean(screen.getByText("Chat Lab"))).toEqual(true);
    expect(Boolean(screen.getByText("Input Lab"))).toEqual(true);
    expect(Boolean(screen.getByText("Artifact And Web Lab"))).toEqual(true);

    [
      "artifact.tsx",
      "canvas.tsx",
      "chain-of-thought.tsx",
      "checkpoint.tsx",
      "code-block.tsx",
      "confirmation.tsx",
      "connection.tsx",
      "context.tsx",
      "controls.tsx",
      "conversation.tsx",
      "edge.tsx",
      "image.tsx",
      "inline-citation.tsx",
      "loader.tsx",
      "message.tsx",
      "model-selector.tsx",
      "node.tsx",
      "open-in-chat.tsx",
      "panel.tsx",
      "plan.tsx",
      "prompt-input.tsx",
      "queue.tsx",
      "reasoning.tsx",
      "shimmer.tsx",
      "sources.tsx",
      "suggestion.tsx",
      "task.tsx",
      "tool.tsx",
      "toolbar.tsx",
      "web-preview.tsx",
    ].forEach((fileName) => {
      expect(screen.getAllByText(fileName).length > 0).toEqual(true);
    });
  });

  it("[ai-elements-lab-inline-mode-omits-page-chrome] renders the same AI-elements inventory inline without the page-level lab chrome", () => {
    render(<AiElementsLab mode="inline" revealAll />);

    expect(Boolean(screen.getByText("Inline AI Elements Showcase"))).toEqual(true);
    expect(screen.queryByRole("button", { name: "Back to Agents" })).toEqual(null);
    expect(screen.queryByRole("button", { name: "Return to fresh chat" })).toEqual(
      null
    );
    expect(screen.getAllByText("web-preview.tsx").length > 0).toEqual(true);
    expect(
      Boolean(
        screen.getByText(/Dummy in-chat rendering of the full .* inventory/i)
      )
    ).toEqual(true);
  });
});
