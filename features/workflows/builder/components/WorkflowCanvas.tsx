"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Background,
  Controls as FlowControls,
  MarkerType,
  ReactFlow,
  applyNodeChanges,
  type Node,
  type NodeChange,
  type NodeProps,
} from "@xyflow/react";
import { workflowNodeRegistry } from "../core/registry";
import type {
  BuilderAudienceOption,
  BuilderGraph,
  WorkflowBuilderForm,
  WorkflowCanvasNodeData,
} from "../core/types";
import { WorkflowNodeShell } from "./WorkflowNodeShell";

function WorkflowCanvasNode({ data, selected }: NodeProps<Node<WorkflowCanvasNodeData>>) {
  return (
    <WorkflowNodeShell
      selected={selected}
      view={data.view}
    />
  );
}

const NODE_TYPES = { workflowNode: WorkflowCanvasNode };

export function WorkflowCanvas({
  graph,
  form,
  audiences,
  onNodeSelect,
  onNodeEdit,
  onNodePositionsChange,
}: {
  graph: BuilderGraph;
  form: WorkflowBuilderForm;
  audiences: BuilderAudienceOption[];
  onNodeSelect: (nodeId: string | null) => void;
  onNodeEdit: (nodeId: string) => void;
  onNodePositionsChange?: (updates: Array<{ nodeId: string; position: { x: number; y: number } }>) => void;
}) {
  const onNodeEditRef = useRef(onNodeEdit);
  useEffect(() => {
    onNodeEditRef.current = onNodeEdit;
  }, [onNodeEdit]);

  const onNodeSelectRef = useRef(onNodeSelect);
  useEffect(() => {
    onNodeSelectRef.current = onNodeSelect;
  }, [onNodeSelect]);

  const externalNodes = useMemo(() => {
    return graph.nodes.map((node) => {
      const registry = workflowNodeRegistry[node.kind];
      const view = registry.renderNodeCard({
        node,
        form,
        audiences,
      });
      return {
        id: node.id,
        type: "workflowNode" as const,
        position: node.position,
        data: {
          view,
          onEdit: () => onNodeEditRef.current(node.id),
        },
      } satisfies Node<WorkflowCanvasNodeData>;
    });
  }, [graph.nodes, form, audiences]);

  // Keep a local copy of nodes so ReactFlow can manage selection/position
  // internally while we sync external changes in.
  const [flowNodes, setFlowNodes] = useState<Node<WorkflowCanvasNodeData>[]>(externalNodes);

  useEffect(() => {
    setFlowNodes(externalNodes);
  }, [externalNodes]);

  const onNodesChange = useCallback((changes: NodeChange[]) => {
    setFlowNodes((nds) =>
      applyNodeChanges(changes, nds) as unknown as Node<WorkflowCanvasNodeData>[],
    );
  }, []);

  const edges = useMemo(
    () =>
      graph.edges.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        markerEnd: { type: MarkerType.ArrowClosed, color: "#22c55e" },
        style: { stroke: "#22c55e", strokeWidth: 1.5 },
        label: edge.label,
      })),
    [graph.edges],
  );

  return (
    <ReactFlow
      nodes={flowNodes}
      edges={edges}
      nodeTypes={NODE_TYPES}
      onNodesChange={onNodesChange}
      onNodeClick={(_, node) => onNodeEditRef.current(node.id)}
      onPaneClick={() => onNodeSelectRef.current(null)}
      onNodeDragStop={(_, node) => {
        onNodePositionsChange?.([{ nodeId: node.id, position: node.position }]);
      }}
      fitView
      fitViewOptions={{ padding: 0.18 }}
      proOptions={{ hideAttribution: true }}
      nodesDraggable={!!onNodePositionsChange}
      nodesConnectable={false}
      zoomOnDoubleClick={false}
      panOnDrag={true}
      className="bg-primary-bg"
    >
      <Background gap={18} size={1} color="rgba(120,120,120,0.18)" />
      <FlowControls position="bottom-right" showInteractive={false} />
    </ReactFlow>
  );
}
