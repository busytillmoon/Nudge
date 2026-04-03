"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MarkerType, type Edge as FlowEdge, type Node as FlowNode, type NodeProps as FlowNodeProps } from "@xyflow/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useHeader } from "@/contexts/HeaderContext";
import { cn } from "@/lib/utils";
import {
  Artifact,
  ArtifactAction,
  ArtifactActions,
  ArtifactClose,
  ArtifactContent,
  ArtifactDescription,
  ArtifactHeader,
  ArtifactTitle,
} from "@/components/ai-elements/artifact";
import { Canvas } from "@/components/ai-elements/canvas";
import {
  ChainOfThought,
  ChainOfThoughtContent,
  ChainOfThoughtHeader,
  ChainOfThoughtImage,
  ChainOfThoughtSearchResult,
  ChainOfThoughtSearchResults,
  ChainOfThoughtStep,
} from "@/components/ai-elements/chain-of-thought";
import {
  Checkpoint,
  CheckpointIcon,
  CheckpointTrigger,
} from "@/components/ai-elements/checkpoint";
import { CodeBlock, CodeBlockCopyButton } from "@/components/ai-elements/code-block";
import {
  Confirmation,
  ConfirmationAccepted,
  ConfirmationAction,
  ConfirmationActions,
  ConfirmationRejected,
  ConfirmationRequest,
  ConfirmationTitle,
} from "@/components/ai-elements/confirmation";
import { Connection } from "@/components/ai-elements/connection";
import {
  Context,
  ContextCacheUsage,
  ContextContent,
  ContextContentBody,
  ContextContentFooter,
  ContextContentHeader,
  ContextInputUsage,
  ContextOutputUsage,
  ContextReasoningUsage,
  ContextTrigger,
} from "@/components/ai-elements/context";
import { Controls } from "@/components/ai-elements/controls";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Edge } from "@/components/ai-elements/edge";
import { Image } from "@/components/ai-elements/image";
import {
  InlineCitation,
  InlineCitationCard,
  InlineCitationCardBody,
  InlineCitationCardTrigger,
  InlineCitationCarousel,
  InlineCitationCarouselContent,
  InlineCitationCarouselHeader,
  InlineCitationCarouselIndex,
  InlineCitationCarouselItem,
  InlineCitationCarouselNext,
  InlineCitationCarouselPrev,
  InlineCitationSource,
  InlineCitationText,
} from "@/components/ai-elements/inline-citation";
import { Loader } from "@/components/ai-elements/loader";
import {
  Message,
  MessageAction,
  MessageActions,
  MessageAttachment,
  MessageAttachments,
  MessageBranch,
  MessageBranchContent,
  MessageBranchNext,
  MessageBranchPage,
  MessageBranchPrevious,
  MessageBranchSelector,
  MessageContent,
  MessageResponse,
  MessageToolbar,
} from "@/components/ai-elements/message";
import {
  ModelSelector,
  ModelSelectorContent,
  ModelSelectorEmpty,
  ModelSelectorGroup,
  ModelSelectorInput,
  ModelSelectorItem,
  ModelSelectorList,
  ModelSelectorLogo,
  ModelSelectorLogoGroup,
  ModelSelectorName,
  ModelSelectorSeparator,
  ModelSelectorShortcut,
  ModelSelectorTrigger,
} from "@/components/ai-elements/model-selector";
import {
  Node as AiNode,
  NodeContent,
  NodeDescription,
  NodeFooter,
  NodeHeader,
  NodeTitle,
} from "@/components/ai-elements/node";
import {
  OpenIn,
  OpenInChatGPT,
  OpenInClaude,
  OpenInContent,
  OpenInCursor,
  OpenInLabel,
  OpenInScira,
  OpenInSeparator,
  OpenInT3,
  OpenInTrigger,
  OpenInv0,
} from "@/components/ai-elements/open-in-chat";
import { Panel } from "@/components/ai-elements/panel";
import {
  Plan,
  PlanAction,
  PlanContent,
  PlanDescription,
  PlanFooter,
  PlanHeader,
  PlanTitle,
  PlanTrigger,
} from "@/components/ai-elements/plan";
import {
  PromptInput,
  PromptInputActionMenu,
  PromptInputActionMenuContent,
  PromptInputActionMenuItem,
  PromptInputActionMenuTrigger,
  PromptInputBody,
  PromptInputButton,
  PromptInputFooter,
  PromptInputHeader,
  PromptInputProvider,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
} from "@/components/ai-elements/prompt-input";
import {
  Queue,
  QueueItem,
  QueueItemAction,
  QueueItemActions,
  QueueItemAttachment,
  QueueItemContent,
  QueueItemDescription,
  QueueItemFile,
  QueueItemImage,
  QueueItemIndicator,
  QueueList,
  QueueSection,
  QueueSectionContent,
  QueueSectionLabel,
  QueueSectionTrigger,
} from "@/components/ai-elements/queue";
import {
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from "@/components/ai-elements/reasoning";
import { Shimmer } from "@/components/ai-elements/shimmer";
import {
  Source,
  Sources,
  SourcesContent,
  SourcesTrigger,
} from "@/components/ai-elements/sources";
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion";
import {
  Task,
  TaskContent,
  TaskItem,
  TaskItemFile,
  TaskTrigger,
} from "@/components/ai-elements/task";
import {
  Tool,
  ToolContent,
  ToolHeader,
  ToolInput,
  ToolOutput,
} from "@/components/ai-elements/tool";
import { Toolbar } from "@/components/ai-elements/toolbar";
import {
  WebPreview,
  WebPreviewBody,
  WebPreviewConsole,
  WebPreviewNavigation,
  WebPreviewNavigationButton,
  WebPreviewUrl,
} from "@/components/ai-elements/web-preview";
import {
  HARD_CODED_UI_ELEMENTS_PROMPT,
  buildHardcodedUiElementsTranscript,
} from "../hardcoded-ui-elements";

type LabFlowNodeData = {
  title: string;
  description: string;
  body: string;
  footer: string;
};

const SAMPLE_IMAGE_BASE64 =
  "R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";

const SAMPLE_PREVIEW_URL =
  "data:text/html;charset=utf-8,%3Chtml%3E%3Cbody%20style%3D%22font-family%3A%20Arial%3B%20padding%3A%2024px%3B%20background%3A%20%23faf7f3%3B%20color%3A%20%23181c22%3B%22%3E%3Ch2%3EAI%20Elements%20Lab%20Preview%3C%2Fh2%3E%3Cp%3EThis%20iframe%20is%20rendered%20by%20WebPreviewBody.%3C%2Fp%3E%3C%2Fbody%3E%3C%2Fhtml%3E";

const flowNodes: FlowNode<LabFlowNodeData>[] = [
  {
    id: "lab-node-1",
    type: "labNode",
    position: { x: 0, y: 40 },
    data: {
      title: "Prompt",
      description: "Input primitives",
      body: "PromptInput, ModelSelector, and OpenIn live here.",
      footer: "Entry point",
    },
  },
  {
    id: "lab-node-2",
    type: "labNode",
    position: { x: 320, y: 40 },
    data: {
      title: "Agent output",
      description: "Message primitives",
      body: "Conversation, Message, Tool, Sources, and Reasoning stack together.",
      footer: "Chat surface",
    },
  },
  {
    id: "lab-node-3",
    type: "labNode",
    position: { x: 640, y: 40 },
    data: {
      title: "Interactive lab",
      description: "Artifact and preview",
      body: "Artifact, WebPreview, Queue, Task, and Plan round out the manual QA surface.",
      footer: "Manual QA",
    },
  },
];

const flowEdges: FlowEdge[] = [
  {
    id: "lab-edge-1",
    source: "lab-node-1",
    target: "lab-node-2",
    type: "animated",
    markerEnd: { type: MarkerType.ArrowClosed },
  },
  {
    id: "lab-edge-2",
    source: "lab-node-2",
    target: "lab-node-3",
    type: "animated",
    markerEnd: { type: MarkerType.ArrowClosed },
  },
];

function LabFlowNode({ data, selected }: FlowNodeProps<FlowNode<LabFlowNodeData>>) {
  return (
    <>
      <Toolbar isVisible={selected || true}>
        <Badge variant="outline">toolbar.tsx</Badge>
      </Toolbar>
      <AiNode handles={{ source: true, target: true }}>
        <NodeHeader>
          <NodeTitle>{data.title}</NodeTitle>
          <NodeDescription>{data.description}</NodeDescription>
        </NodeHeader>
        <NodeContent>
          <p className="text-sm text-secondary-text">{data.body}</p>
        </NodeContent>
        <NodeFooter>
          <p className="text-xs uppercase tracking-[0.08em] text-tertiary-text">
            {data.footer}
          </p>
        </NodeFooter>
      </AiNode>
    </>
  );
}

function Section({
  title,
  fileNames,
  description,
  children,
}: {
  title: string;
  fileNames: string[];
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[28px] border border-subtle-border bg-primary-card p-6 shadow-[var(--surface-shadow-sm)]">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-red">
            {title}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {fileNames.map((fileName) => (
              <Badge key={fileName} variant="outline">
                {fileName}
              </Badge>
            ))}
          </div>
          {description ? (
            <p className="mt-3 max-w-[54rem] text-sm leading-7 text-secondary-text">
              {description}
            </p>
          ) : null}
        </div>
      </div>
      {children}
    </section>
  );
}

const INLINE_REVEAL_DELAYS_MS = [0, 1600, 3200, 4800, 6400, 8000, 9600] as const;

function InlineReveal({
  visible,
  children,
}: {
  visible: boolean;
  children: React.ReactNode;
}) {
  if (!visible) {
    return null;
  }

  return (
    <div
      className="animate-in fade-in slide-in-from-bottom-4 duration-1000"
      style={{ animationDuration: "900ms" }}
    >
      {children}
    </div>
  );
}

export default function AiElementsLab({
  mode = "page",
  revealAll = false,
}: {
  mode?: "page" | "inline";
  revealAll?: boolean;
}) {
  const router = useRouter();
  const { setHeaderContent } = useHeader();
  const isInlineMode = mode === "inline";
  const [promptSubmissions, setPromptSubmissions] = useState<string[]>([]);
  const [modelSelectorOpen, setModelSelectorOpen] = useState(false);
  const [visibleInlineClusterCount, setVisibleInlineClusterCount] = useState(
    isInlineMode && !revealAll ? 0 : INLINE_REVEAL_DELAYS_MS.length
  );
  const nodeTypes = useMemo(() => ({ labNode: LabFlowNode }), []);
  const edgeTypes = useMemo(
    () => ({
      animated: Edge.Animated,
      temporary: Edge.Temporary,
    }),
    []
  );
  const transcript = useMemo(
    () => buildHardcodedUiElementsTranscript(HARD_CODED_UI_ELEMENTS_PROMPT),
    []
  );

  useEffect(() => {
    if (isInlineMode) {
      return;
    }

    setHeaderContent(
      <p className="truncate px-1 text-[13px] font-medium text-primary-text">
        AI Elements Lab
      </p>
    );

    return () => setHeaderContent(null);
  }, [isInlineMode, setHeaderContent]);

  useEffect(() => {
    if (!isInlineMode) {
      return;
    }

    if (revealAll) {
      setVisibleInlineClusterCount(INLINE_REVEAL_DELAYS_MS.length);
      return;
    }

    setVisibleInlineClusterCount(0);
    const timers = INLINE_REVEAL_DELAYS_MS.map((delay, index) =>
      window.setTimeout(() => {
        setVisibleInlineClusterCount(index + 1);
      }, delay)
    );

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [isInlineMode, revealAll]);

  const flowLabContent = (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(280px,0.75fr)]">
      <div className="h-[440px] overflow-hidden rounded-[24px] border border-subtle-border">
        <Canvas
          connectionLineComponent={Connection}
          defaultEdges={flowEdges}
          defaultNodes={flowNodes}
          edgeTypes={edgeTypes}
          nodeTypes={nodeTypes}
        >
          <Controls />
          <Panel position="top-right">
            <div className="rounded-md border bg-primary-card px-3 py-2 text-xs text-secondary-text">
              Drag from a node handle to preview <code>connection.tsx</code>.
            </div>
          </Panel>
        </Canvas>
      </div>
      <div className="space-y-3">
        <CodeBlock code={JSON.stringify(flowNodes, null, 2)} language="json">
          <CodeBlockCopyButton />
        </CodeBlock>
        <div className="rounded-2xl border border-subtle-border bg-secondary-bg p-4 text-sm text-secondary-text">
          The flow lab covers the canvas primitives. The connection line is
          attached to the canvas, so you can drag from a node handle to see it.
        </div>
      </div>
    </div>
  );

  const chatConversationContent = (
    <div className="space-y-5">
      <div className="h-[520px] overflow-hidden rounded-[24px] border border-subtle-border bg-primary-bg">
        <Conversation className="h-full" data-testid="ai-elements-lab-conversation">
          <ConversationContent className="gap-6 p-5">
            <Message from="user">
              <MessageContent>
                Review every ai-elements primitive in one place.
              </MessageContent>
            </Message>

            <Message from="assistant">
              <MessageContent className="w-full">
                <Reasoning defaultOpen={false} duration={4}>
                  <ReasoningTrigger />
                  <ReasoningContent>
                    {"I grouped the lab into flow, chat, input, and artifact sections so each primitive renders in a believable surface instead of a synthetic pile."}
                  </ReasoningContent>
                </Reasoning>

                <Tool className="group border-neutral-border">
                  <ToolHeader
                    title="searchDirectory payload"
                    type="tool-searchDirectory"
                    state="output-available"
                  />
                  <ToolContent>
                    <ToolInput
                      input={{
                        summary: HARD_CODED_UI_ELEMENTS_PROMPT,
                        region: "Berlin",
                        segment: "VC",
                      }}
                    />
                    <ToolOutput
                      errorText={undefined}
                      output={{
                        matches: 2,
                        handles: ["dopamynvc", "dopamynops"],
                      }}
                    />
                  </ToolContent>
                </Tool>

                <Sources>
                  <SourcesTrigger count={3} />
                  <SourcesContent>
                    <Source
                      href="https://example.com/directory-vc-brief"
                      title="VC segment brief"
                    />
                    <Source
                      href="https://example.com/berlin-crypto-map"
                      title="Berlin crypto map"
                    />
                    <Source
                      href="https://example.com/outreach-playbook"
                      title="Outreach playbook"
                    />
                  </SourcesContent>
                </Sources>

                <MessageResponse>
                  {[
                    "## Hardcoded UI elements transcript",
                    "",
                    "This lab uses a representative agent response and then expands into dedicated manual-test sections.",
                    "",
                    "Try the inline citation ",
                  ].join("\n")}
                </MessageResponse>

                <InlineCitation>
                  <InlineCitationText>
                    used to annotate a source-aware sentence
                  </InlineCitationText>
                  <InlineCitationCard>
                    <InlineCitationCardTrigger
                      sources={[
                        "https://example.com/directory-vc-brief",
                        "https://example.com/outreach-playbook",
                      ]}
                    />
                    <InlineCitationCardBody>
                      <InlineCitationCarousel>
                        <InlineCitationCarouselHeader>
                          <InlineCitationCarouselPrev />
                          <InlineCitationCarouselIndex />
                          <InlineCitationCarouselNext />
                        </InlineCitationCarouselHeader>
                        <InlineCitationCarouselContent>
                          <InlineCitationCarouselItem>
                            <InlineCitationSource
                              title="VC segment brief"
                              url="https://example.com/directory-vc-brief"
                              description="Structured summary for the directory search path."
                            />
                          </InlineCitationCarouselItem>
                          <InlineCitationCarouselItem>
                            <InlineCitationSource
                              title="Outreach playbook"
                              url="https://example.com/outreach-playbook"
                              description="Follow-up CTA ideas for the same accounts."
                            />
                          </InlineCitationCarouselItem>
                        </InlineCitationCarouselContent>
                      </InlineCitationCarousel>
                    </InlineCitationCardBody>
                  </InlineCitationCard>
                </InlineCitation>

                <MessageToolbar>
                  <MessageActions>
                    <MessageAction tooltip="Replay response">Replay</MessageAction>
                    <MessageAction tooltip="Save as note">Save</MessageAction>
                  </MessageActions>
                  <Checkpoint>
                    <CheckpointIcon />
                    <CheckpointTrigger tooltip="Checkpoint inserted">
                      2 checkpoints
                    </CheckpointTrigger>
                  </Checkpoint>
                </MessageToolbar>
              </MessageContent>
            </Message>
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>
      </div>
    </div>
  );

  const chatSupportLeftContent = (
    <div className="grid gap-4 md:grid-cols-2">
      <ChainOfThought defaultOpen={false}>
        <ChainOfThoughtHeader />
        <ChainOfThoughtContent>
          <ChainOfThoughtStep
            label="Collect surfaces that matter"
            description="Chat primitives, input primitives, and graph primitives each need a different host surface."
            status="complete"
          />
          <ChainOfThoughtStep
            label="Preserve believable composition"
            description="The lab avoids forcing every primitive into one message bubble."
            status="active"
          >
            <ChainOfThoughtSearchResults>
              <ChainOfThoughtSearchResult>
                conversation
              </ChainOfThoughtSearchResult>
              <ChainOfThoughtSearchResult>
                prompt-input
              </ChainOfThoughtSearchResult>
              <ChainOfThoughtSearchResult>
                web-preview
              </ChainOfThoughtSearchResult>
            </ChainOfThoughtSearchResults>
            <ChainOfThoughtImage caption="Tiny generated image shown through image.tsx">
              <Image
                alt="AI Elements demo"
                base64={SAMPLE_IMAGE_BASE64}
                mediaType="image/gif"
                uint8Array={new Uint8Array()}
              />
            </ChainOfThoughtImage>
          </ChainOfThoughtStep>
        </ChainOfThoughtContent>
      </ChainOfThought>

      <div className="space-y-4 rounded-[24px] border border-subtle-border bg-secondary-bg p-4">
        <div className="flex items-center gap-3">
          <Loader />
          <Shimmer>Streaming loader and shimmer primitives</Shimmer>
        </div>

        <Context
          maxTokens={200_000}
          modelId="openai/gpt-4o-mini"
          usage={{
            inputTokens: 4120,
            inputTokenDetails: {
              noCacheTokens: 2920,
              cacheReadTokens: 1200,
              cacheWriteTokens: 0,
            },
            outputTokens: 980,
            outputTokenDetails: {
              textTokens: 560,
              reasoningTokens: 420,
            },
            totalTokens: 5100,
            reasoningTokens: 420,
            cachedInputTokens: 1200,
          }}
          usedTokens={6720}
        >
          <ContextTrigger />
          <ContextContent>
            <ContextContentHeader />
            <ContextContentBody className="space-y-2">
              <ContextInputUsage />
              <ContextOutputUsage />
              <ContextReasoningUsage />
              <ContextCacheUsage />
            </ContextContentBody>
            <ContextContentFooter />
          </ContextContent>
        </Context>

        <Suggestions>
          <Suggestion
            suggestion="Open the input lab"
            onClick={() => document.getElementById("input-lab")?.scrollIntoView()}
          />
          <Suggestion
            suggestion="Jump to artifact lab"
            onClick={() => document.getElementById("artifact-lab")?.scrollIntoView()}
          />
        </Suggestions>
      </div>
    </div>
  );

  const chatSupportRightContent = (
    <div className="space-y-4">
      <Message from="assistant">
        <MessageContent>
          <MessageBranch defaultBranch={0}>
            <MessageBranchContent>
              <div key="branch-a" className="space-y-2">
                <MessageResponse>
                  {"Primary branch focused on a compact QA checklist."}
                </MessageResponse>
              </div>
              <div key="branch-b" className="space-y-2">
                <MessageResponse>
                  {"Alternate branch focused on artifact and preview components."}
                </MessageResponse>
              </div>
            </MessageBranchContent>
            <MessageBranchSelector from="assistant">
              <MessageBranchPrevious />
              <MessageBranchPage />
              <MessageBranchNext />
            </MessageBranchSelector>
          </MessageBranch>
        </MessageContent>
      </Message>

      <MessageAttachments>
        <MessageAttachment
          data={{
            type: "file",
            filename: "agent-ui-checklist.md",
            mediaType: "text/markdown",
            url: "https://example.com/agent-ui-checklist.md",
          }}
        />
        <MessageAttachment
          data={{
            type: "file",
            filename: "preview.gif",
            mediaType: "image/gif",
            url: `data:image/gif;base64,${SAMPLE_IMAGE_BASE64}`,
          }}
        />
      </MessageAttachments>

      <Task defaultOpen={false}>
        <TaskTrigger title="Task breakdown" />
        <TaskContent>
          <TaskItem>Map each ai-elements file to a believable host surface.</TaskItem>
          <TaskItem>
            Verify graph primitives in a React Flow canvas.
          </TaskItem>
          <TaskItemFile>features/agent/components/AiElementsLab.tsx</TaskItemFile>
        </TaskContent>
      </Task>

      <Plan defaultOpen={false}>
        <PlanHeader>
          <div className="space-y-1">
            <PlanTitle>Manual QA plan</PlanTitle>
            <PlanDescription>
              Work through flow, chat, input, and artifact sections in order.
            </PlanDescription>
          </div>
          <PlanAction>
            <PlanTrigger />
          </PlanAction>
        </PlanHeader>
        <PlanContent className="space-y-3">
          <p className="text-sm text-secondary-text">
            1. Validate primitives render. 2. Click interactive controls.
            3. Confirm routing back to the main agents chat.
          </p>
        </PlanContent>
        <PlanFooter className="text-xs text-tertiary-text">
          Expected runtime: 3 to 5 minutes.
        </PlanFooter>
      </Plan>

      <Queue>
        <QueueSection defaultOpen={false}>
          <QueueSectionTrigger>
            <QueueSectionLabel count={2} label="checks" />
          </QueueSectionTrigger>
          <QueueSectionContent>
            <QueueList>
              <QueueItem>
                <div className="flex items-start gap-3">
                  <QueueItemIndicator />
                  <QueueItemContent>
                    Validate interactive AI-elements in the lab
                  </QueueItemContent>
                  <QueueItemActions>
                    <QueueItemAction>Open</QueueItemAction>
                  </QueueItemActions>
                </div>
                <QueueItemDescription>
                  Includes model selector, open-in-chat, and web preview.
                </QueueItemDescription>
                <QueueItemAttachment>
                  <QueueItemFile>qa-notes.md</QueueItemFile>
                  <QueueItemImage
                    alt=""
                    src={`data:image/gif;base64,${SAMPLE_IMAGE_BASE64}`}
                  />
                </QueueItemAttachment>
              </QueueItem>
            </QueueList>
          </QueueSectionContent>
        </QueueSection>
      </Queue>

      <div className="space-y-3 rounded-[24px] border border-subtle-border bg-secondary-bg p-4">
        <Confirmation approval={{ id: "approve-1" }} state="approval-requested">
          <ConfirmationTitle>
            Approval requested for a guarded write action.
          </ConfirmationTitle>
          <ConfirmationRequest>
            <p className="text-sm text-secondary-text">
              This shows the request state before any user approval.
            </p>
          </ConfirmationRequest>
          <ConfirmationActions>
            <ConfirmationAction>Approve</ConfirmationAction>
            <ConfirmationAction variant="outline">Reject</ConfirmationAction>
          </ConfirmationActions>
        </Confirmation>

        <Confirmation
          approval={{ id: "approve-2", approved: true }}
          state="output-available"
        >
          <ConfirmationAccepted>
            <p className="text-sm text-secondary-text">
              Accepted state rendered through confirmation.tsx.
            </p>
          </ConfirmationAccepted>
        </Confirmation>

        <Confirmation
          approval={{ id: "approve-3", approved: false, reason: "Unsafe write" }}
          state="output-denied"
        >
          <ConfirmationRejected>
            <p className="text-sm text-secondary-text">
              Rejected state rendered through confirmation.tsx.
            </p>
          </ConfirmationRejected>
        </Confirmation>
      </div>
    </div>
  );

  const inputLabContent = (
    <div id="input-lab" className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.9fr)]">
      <PromptInputProvider initialInput="Turn this QA run into a saved checklist">
        <PromptInput
          className="rounded-[24px] border border-subtle-border bg-primary-bg p-4 shadow-[var(--surface-shadow-sm)]"
          onSubmit={(message) =>
            setPromptSubmissions((current) => [message.text, ...current])
          }
        >
          <PromptInputHeader>
            <PromptInputActionMenu>
              <PromptInputActionMenuTrigger />
              <PromptInputActionMenuContent>
                <PromptInputActionMenuItem>Attach brief</PromptInputActionMenuItem>
                <PromptInputActionMenuItem>Insert task</PromptInputActionMenuItem>
              </PromptInputActionMenuContent>
            </PromptInputActionMenu>
          </PromptInputHeader>

          <PromptInputBody>
            <PromptInputTextarea placeholder="Try the prompt input primitives here..." />
          </PromptInputBody>

          <PromptInputFooter>
            <PromptInputTools>
              <PromptInputButton variant="outline">Agent</PromptInputButton>
              <PromptInputButton variant="outline">Research</PromptInputButton>
            </PromptInputTools>
            <PromptInputSubmit />
          </PromptInputFooter>
        </PromptInput>
      </PromptInputProvider>

      <div className="space-y-4">
        <ModelSelector open={modelSelectorOpen} onOpenChange={setModelSelectorOpen}>
          <ModelSelectorTrigger asChild>
            <Button type="button" variant="outline">
              Open model selector
            </Button>
          </ModelSelectorTrigger>
          <ModelSelectorContent>
            <ModelSelectorInput placeholder="Search models..." />
            <ModelSelectorList>
              <ModelSelectorEmpty>No matching models.</ModelSelectorEmpty>
              <ModelSelectorGroup heading="Recommended">
                <ModelSelectorItem>
                  <ModelSelectorLogoGroup>
                    <ModelSelectorLogo provider="anthropic" />
                  </ModelSelectorLogoGroup>
                  <ModelSelectorName>Claude Sonnet 4.5</ModelSelectorName>
                  <ModelSelectorShortcut>Best fit</ModelSelectorShortcut>
                </ModelSelectorItem>
                <ModelSelectorItem>
                  <ModelSelectorLogoGroup>
                    <ModelSelectorLogo provider="openai" />
                  </ModelSelectorLogoGroup>
                  <ModelSelectorName>GPT-4.1</ModelSelectorName>
                  <ModelSelectorShortcut>Fast</ModelSelectorShortcut>
                </ModelSelectorItem>
              </ModelSelectorGroup>
              <ModelSelectorSeparator />
              <ModelSelectorGroup heading="Local">
                <ModelSelectorItem>
                  <ModelSelectorLogoGroup>
                    <ModelSelectorLogo provider="lmstudio" />
                  </ModelSelectorLogoGroup>
                  <ModelSelectorName>LM Studio</ModelSelectorName>
                </ModelSelectorItem>
              </ModelSelectorGroup>
            </ModelSelectorList>
          </ModelSelectorContent>
        </ModelSelector>

        <OpenIn query="Review the ai-elements lab and summarize any broken components.">
          <OpenInTrigger />
          <OpenInContent>
            <OpenInLabel>External chats</OpenInLabel>
            <OpenInChatGPT />
            <OpenInClaude />
            <OpenInT3 />
            <OpenInScira />
            <OpenInv0 />
            <OpenInCursor />
            <OpenInSeparator />
          </OpenInContent>
        </OpenIn>

        <div className="rounded-[24px] border border-subtle-border bg-secondary-bg p-4">
          <p className="text-sm text-secondary-text">
            Recent prompt submissions:
          </p>
          <div className="mt-3 space-y-2">
            {promptSubmissions.length === 0 ? (
              <p className="text-sm text-tertiary-text">Nothing submitted yet.</p>
            ) : (
              promptSubmissions.slice(0, 3).map((submission) => (
                <div
                  key={submission}
                  className="rounded-xl border border-subtle-border bg-primary-card px-3 py-2 text-sm text-primary-text"
                >
                  {submission}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const artifactLabContent = (
    <div id="artifact-lab" className="grid gap-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
      <Artifact className="min-h-[360px]">
        <ArtifactHeader>
          <div>
            <ArtifactTitle>Agent QA Notes</ArtifactTitle>
            <ArtifactDescription>
              Representative artifact shell for reviewing lab output.
            </ArtifactDescription>
          </div>
          <div className="flex items-center gap-1">
            <ArtifactActions>
              <ArtifactAction tooltip="Duplicate">Copy</ArtifactAction>
              <ArtifactAction tooltip="Share">Share</ArtifactAction>
            </ArtifactActions>
            <ArtifactClose />
          </div>
        </ArtifactHeader>
        <ArtifactContent className="space-y-4">
          <CodeBlock code={JSON.stringify(transcript, null, 2)} language="json">
            <CodeBlockCopyButton />
          </CodeBlock>
          <p className="text-sm text-secondary-text">
            The artifact stores the sample transcript used to route from the hardcoded prompt into this lab.
          </p>
        </ArtifactContent>
      </Artifact>

      <WebPreview className="min-h-[360px]" defaultUrl={SAMPLE_PREVIEW_URL}>
        <WebPreviewNavigation>
          <WebPreviewNavigationButton tooltip="Back">
            Back
          </WebPreviewNavigationButton>
          <WebPreviewNavigationButton tooltip="Forward">
            Forward
          </WebPreviewNavigationButton>
          <WebPreviewNavigationButton tooltip="Refresh">
            Refresh
          </WebPreviewNavigationButton>
          <WebPreviewUrl />
        </WebPreviewNavigation>
        <WebPreviewBody />
        <WebPreviewConsole
          logs={[
            {
              level: "log",
              message: "Mounted AI elements lab preview.",
              timestamp: new Date("2026-03-27T12:00:00Z"),
            },
            {
              level: "warn",
              message: "Using a data URL so the iframe stays same-origin safe.",
              timestamp: new Date("2026-03-27T12:00:02Z"),
            },
          ]}
        />
      </WebPreview>
    </div>
  );

  const emptyStateContent = (
    <div className="h-[220px] overflow-hidden rounded-[24px] border border-subtle-border bg-primary-bg">
      <Conversation className="h-full">
        <ConversationContent className="h-full">
          <ConversationEmptyState
            title="No AI elements selected"
            description="Use the other sections above to inspect each primitive in context."
          />
        </ConversationContent>
      </Conversation>
    </div>
  );

  return (
    <TooltipProvider>
      <div
        className={cn(
          isInlineMode
            ? "w-full rounded-[24px] border border-subtle-border bg-[color-mix(in_srgb,var(--primary-bg)_82%,white_18%)] p-4"
            : "h-full overflow-y-auto bg-[radial-gradient(circle_at_top_left,rgba(208,55,24,0.08),transparent_38%),linear-gradient(180deg,var(--primary-bg),color-mix(in_srgb,var(--primary-bg)_88%,white_12%))] px-6 pb-16 pt-8"
        )}
      >
        <div
          className={cn(
            "flex w-full flex-col gap-6",
            isInlineMode ? "" : "mx-auto max-w-[1320px]"
          )}
        >
          {isInlineMode ? (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-red">
                Inline AI Elements Showcase
              </p>
              <p className="text-sm leading-7 text-secondary-text">
                Dummy in-chat rendering of the full `ai-elements/*` inventory. The
                badges below name each element file while the blocks render the
                components with fake data.
              </p>
            </div>
          ) : (
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-[52rem]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-red">
                  Agent Surface
                </p>
                <h1 className="mt-2 font-heading text-4xl tracking-[-0.04em] text-primary-text">
                  AI Elements Lab
                </h1>
                <p className="mt-3 text-sm leading-7 text-secondary-text">
                  This lab exists so you can manually test every renderable `ai-elements`
                  file in one place. The hardcoded prompt in agent chat routes here.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" onClick={() => router.push("/agents")}>
                  Back to Agents
                </Button>
                <Button type="button" onClick={() => router.push("/agents?newAgent=1")}>
                  Return to fresh chat
                </Button>
              </div>
            </div>
          )}

          {isInlineMode ? (
            <>
              <p className="text-sm leading-7 text-secondary-text">
                The clusters below reveal over about 10 seconds so you can judge how
                the groups feel as they land in a chat transcript.
              </p>

              <InlineReveal visible={visibleInlineClusterCount >= 1}>
                <Section
                  title="Flow Cluster"
                  fileNames={[
                    "canvas.tsx",
                    "node.tsx",
                    "edge.tsx",
                    "connection.tsx",
                    "controls.tsx",
                    "panel.tsx",
                    "toolbar.tsx",
                  ]}
                  description="Rendering now: canvas.tsx, node.tsx, edge.tsx, connection.tsx, controls.tsx, panel.tsx, toolbar.tsx."
                >
                  {flowLabContent}
                </Section>
              </InlineReveal>

              <InlineReveal visible={visibleInlineClusterCount >= 2}>
                <Section
                  title="Chat Cluster: Response"
                  fileNames={[
                    "conversation.tsx",
                    "message.tsx",
                    "reasoning.tsx",
                    "tool.tsx",
                    "sources.tsx",
                    "inline-citation.tsx",
                    "checkpoint.tsx",
                  ]}
                  description="Rendering now: reasoning.tsx, tool.tsx, sources.tsx, inline-citation.tsx, checkpoint.tsx, wrapped inside conversation.tsx and message.tsx."
                >
                  {chatConversationContent}
                </Section>
              </InlineReveal>

              <InlineReveal visible={visibleInlineClusterCount >= 3}>
                <Section
                  title="Chat Cluster: Evidence"
                  fileNames={[
                    "chain-of-thought.tsx",
                    "image.tsx",
                    "loader.tsx",
                    "shimmer.tsx",
                    "context.tsx",
                    "suggestion.tsx",
                  ]}
                  description="Rendering now: chain-of-thought.tsx, image.tsx, loader.tsx, shimmer.tsx, context.tsx, suggestion.tsx."
                >
                  {chatSupportLeftContent}
                </Section>
              </InlineReveal>

              <InlineReveal visible={visibleInlineClusterCount >= 4}>
                <Section
                  title="Chat Cluster: Follow-ups"
                  fileNames={[
                    "message.tsx",
                    "task.tsx",
                    "plan.tsx",
                    "queue.tsx",
                    "confirmation.tsx",
                  ]}
                  description="Rendering now: message.tsx branch controls, then task.tsx, plan.tsx, queue.tsx, and confirmation.tsx."
                >
                  {chatSupportRightContent}
                </Section>
              </InlineReveal>

              <InlineReveal visible={visibleInlineClusterCount >= 5}>
                <Section
                  title="Input Cluster"
                  fileNames={[
                    "prompt-input.tsx",
                    "model-selector.tsx",
                    "open-in-chat.tsx",
                  ]}
                  description="Rendering now: prompt-input.tsx, model-selector.tsx, and open-in-chat.tsx with dummy controls."
                >
                  {inputLabContent}
                </Section>
              </InlineReveal>

              <InlineReveal visible={visibleInlineClusterCount >= 6}>
                <Section
                  title="Artifact And Preview Cluster"
                  fileNames={["artifact.tsx", "code-block.tsx", "web-preview.tsx"]}
                  description="Rendering now: artifact.tsx, code-block.tsx, and web-preview.tsx."
                >
                  {artifactLabContent}
                </Section>
              </InlineReveal>

              <InlineReveal visible={visibleInlineClusterCount >= 7}>
                <Section
                  title="Empty State Cluster"
                  fileNames={["conversation.tsx"]}
                  description="Rendering now: conversation.tsx empty-state treatment."
                >
                  {emptyStateContent}
                </Section>
              </InlineReveal>
            </>
          ) : (
            <>
              <Section
                title="Flow Lab"
                fileNames={[
                  "canvas.tsx",
                  "node.tsx",
                  "edge.tsx",
                  "connection.tsx",
                  "controls.tsx",
                  "panel.tsx",
                  "toolbar.tsx",
                ]}
              >
                {flowLabContent}
              </Section>

              <Section
                title="Chat Lab"
                fileNames={[
                  "conversation.tsx",
                  "message.tsx",
                  "reasoning.tsx",
                  "tool.tsx",
                  "sources.tsx",
                  "suggestion.tsx",
                  "inline-citation.tsx",
                  "context.tsx",
                  "code-block.tsx",
                  "image.tsx",
                  "loader.tsx",
                  "shimmer.tsx",
                  "checkpoint.tsx",
                  "confirmation.tsx",
                  "task.tsx",
                  "plan.tsx",
                  "queue.tsx",
                  "chain-of-thought.tsx",
                ]}
              >
                <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
                  <div className="space-y-5">
                    {chatConversationContent}
                    {chatSupportLeftContent}
                  </div>
                  {chatSupportRightContent}
                </div>
              </Section>

              <Section
                title="Input Lab"
                fileNames={[
                  "prompt-input.tsx",
                  "model-selector.tsx",
                  "open-in-chat.tsx",
                ]}
              >
                {inputLabContent}
              </Section>

              <Section
                title="Artifact And Web Lab"
                fileNames={["artifact.tsx", "web-preview.tsx"]}
              >
                {artifactLabContent}
              </Section>

              <Section title="Empty State" fileNames={["conversation.tsx"]}>
                {emptyStateContent}
              </Section>
            </>
          )}
        </div>
      </div>
    </TooltipProvider>
  );
}
