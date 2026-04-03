import type {
  FilterConditionNode,
  FilterGroupNode,
  FilterQuery,
  FilterQueryNode,
  FilterRule,
  FilterTypeDef,
  LogicalJoin,
  OperatorType,
} from "./types";

const DEFAULT_LOGICAL_JOIN: LogicalJoin = "and";

export const createEmptyConditionNode = (
  joinWithPrev: LogicalJoin = DEFAULT_LOGICAL_JOIN
): FilterConditionNode => ({
  id: crypto.randomUUID(),
  type: "condition",
  joinWithPrev,
  filterTypeId: "",
  operator: "",
  value: "",
  valueMax: undefined,
});

export const createEmptyGroupNode = (
  joinWithPrev: LogicalJoin = DEFAULT_LOGICAL_JOIN
): FilterGroupNode => ({
  id: crypto.randomUUID(),
  type: "group",
  joinWithPrev,
  children: [createEmptyConditionNode()],
});

export const createEmptyFilterQuery = (): FilterQuery => ({
  id: crypto.randomUUID(),
  children: [createEmptyConditionNode()],
});

export function isConditionComplete(
  condition: FilterConditionNode,
  filterTypes: FilterTypeDef[]
): boolean {
  if (!condition.filterTypeId || !condition.operator) return false;

  const def = filterTypes.find((f) => f.id === condition.filterTypeId);
  if (!def) return false;

  if (condition.operator === "between") {
    return Boolean(condition.value?.trim() && condition.valueMax?.trim());
  }

  return Boolean(condition.value?.trim());
}

export function flattenQueryToRules(query: FilterQuery): FilterRule[] {
  const rules: FilterRule[] = [];

  const walk = (
    nodes: FilterQueryNode[],
    groupPath: string[],
    depth: number
  ) => {
    nodes.forEach((node, index) => {
      if (node.type === "condition") {
        rules.push({
          id: node.id,
          filterTypeId: node.filterTypeId,
          operator: node.operator,
          value: node.value,
          valueMax: node.valueMax,
          joinWithPrev: index === 0 ? "and" : node.joinWithPrev,
          groupPath,
          depth,
        });
        return;
      }

      walk(node.children, [...groupPath, node.id], depth + 1);
    });
  };

  walk(query.children, [query.id], 0);
  return rules;
}

function inferOperatorForType(def: FilterTypeDef | undefined): OperatorType | "" {
  if (!def) return "";
  if (def.operators?.length) {
    return def.operators[0]?.value || "";
  }

  switch (def.valueType) {
    case "numeric":
      return "greater_than";
    case "text":
      return "contains";
    case "date":
      return "on";
    case "boolean":
    case "categorical":
    default:
      return "is";
  }
}

export function rulesToQuery(rules: FilterRule[], filterTypes: FilterTypeDef[]): FilterQuery {
  if (!rules.length) return createEmptyFilterQuery();

  return {
    id: crypto.randomUUID(),
    children: rules.map((rule, index) => {
      const def = filterTypes.find((f) => f.id === rule.filterTypeId);
      return {
        id: rule.id || crypto.randomUUID(),
        type: "condition",
        joinWithPrev: index === 0 ? "and" : rule.joinWithPrev || "and",
        filterTypeId: rule.filterTypeId,
        operator: rule.operator || inferOperatorForType(def),
        value: rule.value || "",
        valueMax: rule.valueMax,
      } as FilterConditionNode;
    }),
  };
}

function updateNodes(
  nodes: FilterQueryNode[],
  matcher: (node: FilterQueryNode) => boolean,
  updater: (node: FilterQueryNode) => FilterQueryNode
): FilterQueryNode[] {
  return nodes.map((node) => {
    if (matcher(node)) {
      return updater(node);
    }
    if (node.type === "group") {
      return {
        ...node,
        children: updateNodes(node.children, matcher, updater),
      };
    }
    return node;
  });
}

export function updateConditionInQuery(
  query: FilterQuery,
  conditionId: string,
  updater: (condition: FilterConditionNode) => FilterConditionNode
): FilterQuery {
  return {
    ...query,
    children: updateNodes(
      query.children,
      (node) => node.type === "condition" && node.id === conditionId,
      (node) => updater(node as FilterConditionNode)
    ),
  };
}

export function updateGroupJoinInQuery(
  query: FilterQuery,
  groupId: string,
  joinWithPrev: LogicalJoin
): FilterQuery {
  return {
    ...query,
    children: updateNodes(
      query.children,
      (node) => node.type === "group" && node.id === groupId,
      (node) => ({ ...(node as FilterGroupNode), joinWithPrev })
    ),
  };
}

export function updateNodeJoinInQuery(
  query: FilterQuery,
  nodeId: string,
  joinWithPrev: LogicalJoin
): FilterQuery {
  return {
    ...query,
    children: updateNodes(
      query.children,
      (node) => node.id === nodeId,
      (node) => ({
        ...node,
        joinWithPrev,
      })
    ),
  };
}

function addNodeToGroupChildren(
  nodes: FilterQueryNode[],
  groupId: string,
  nodeFactory: (joinWithPrev: LogicalJoin) => FilterQueryNode
): FilterQueryNode[] {
  if (!nodes.length) return nodes;

  return nodes.map((node) => {
    if (node.type === "group") {
      if (node.id === groupId) {
        const nextJoin = node.children.length > 0 ? "and" : "and";
        return {
          ...node,
          children: [...node.children, nodeFactory(nextJoin)],
        };
      }
      return {
        ...node,
        children: addNodeToGroupChildren(node.children, groupId, nodeFactory),
      };
    }
    return node;
  });
}

export function addConditionToGroup(query: FilterQuery, groupId: string): FilterQuery {
  if (query.id === groupId) {
    return {
      ...query,
      children: [...query.children, createEmptyConditionNode()],
    };
  }

  return {
    ...query,
    children: addNodeToGroupChildren(query.children, groupId, createEmptyConditionNode),
  };
}

export function addGroupToGroup(query: FilterQuery, groupId: string): FilterQuery {
  if (query.id === groupId) {
    return {
      ...query,
      children: [...query.children, createEmptyGroupNode()],
    };
  }

  return {
    ...query,
    children: addNodeToGroupChildren(query.children, groupId, createEmptyGroupNode),
  };
}

function removeNodeFromChildren(
  nodes: FilterQueryNode[],
  nodeId: string
): FilterQueryNode[] {
  const filtered = nodes
    .filter((node) => node.id !== nodeId)
    .map((node) => {
      if (node.type === "group") {
        return {
          ...node,
          children: removeNodeFromChildren(node.children, nodeId),
        };
      }
      return node;
    });

  // Ensure the first child always has joinWithPrev: "and"
  if (filtered.length > 0 && filtered[0].joinWithPrev !== "and") {
    filtered[0] = { ...filtered[0], joinWithPrev: "and" };
  }

  return filtered;
}

function ensureGroupHasAtLeastOneCondition(nodes: FilterQueryNode[]): FilterQueryNode[] {
  return nodes.map((node) => {
    if (node.type !== "group") return node;

    const nextChildren = ensureGroupHasAtLeastOneCondition(node.children);
    if (nextChildren.length > 0) {
      return { ...node, children: nextChildren };
    }

    return {
      ...node,
      children: [createEmptyConditionNode()],
    };
  });
}

export function removeNodeFromQuery(query: FilterQuery, nodeId: string): FilterQuery {
  const filtered = ensureGroupHasAtLeastOneCondition(
    removeNodeFromChildren(query.children, nodeId)
  );

  if (filtered.length > 0) {
    return { ...query, children: filtered };
  }

  return {
    ...query,
    children: [createEmptyConditionNode()],
  };
}

export function areAllConditionsComplete(
  query: FilterQuery,
  filterTypes: FilterTypeDef[]
): boolean {
  const walk = (nodes: FilterQueryNode[]): boolean => {
    for (const node of nodes) {
      if (node.type === "group") {
        if (!walk(node.children)) return false;
        continue;
      }
      if (!isConditionComplete(node, filterTypes)) return false;
    }
    return true;
  };

  return walk(query.children);
}
