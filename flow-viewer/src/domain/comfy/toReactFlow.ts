/**
 * 将 Workflow 0.4 转换为 React Flow 模型
 */
import type { Node, Edge } from '@xyflow/react';
import type { Workflow04, WorkflowNode } from './workflow04';
import { parseLinks, createLinkMap, type ParsedLink } from './links';
import { normalizePosition, normalizeSize } from './parse';

export interface ReactFlowModel {
  nodes: Node<ComfyNodeData>[];
  edges: Edge<ComfyEdgeData>[];
  viewport?: {
    x: number;
    y: number;
    zoom: number;
  };
}

/** React Flow 节点数据 */
export interface ComfyNodeData {
  comfyNode: WorkflowNode;
  inputs: Array<{
    name: string;
    type: string;
    index: number;
    connected: boolean;
  }>;
  outputs: Array<{
    name: string;
    type: string;
    index: number;
  }>;
  widgets?: unknown[] | Record<string, unknown>;
  collapsed?: boolean;
}

/** React Flow 边数据 */
export interface ComfyEdgeData {
  linkId: number;
  type: string | number;
}

/**
 * 转换单个节点
 */
function convertNode(node: WorkflowNode): Node<ComfyNodeData> {
  const pos = normalizePosition(node.pos);
  const size = normalizeSize(node.size);

  // 处理输入端口
  const inputs = (node.inputs || []).map((input, idx) => ({
    name: input.name,
    type: Array.isArray(input.type) ? input.type.join(' | ') : input.type,
    index: input.slot_index ?? idx,
    connected: input.link != null,
  }));

  // 处理输出端口
  const outputs = (node.outputs || []).map((output, idx) => ({
    name: output.name,
    type: Array.isArray(output.type) ? output.type.join(' | ') : output.type,
    index: output.slot_index ?? idx,
  }));

  return {
    id: String(node.id),
    type: 'comfyNode',
    position: { x: pos.x, y: pos.y },
    width: size.width,
    height: size.height,
    data: {
      comfyNode: node,
      inputs,
      outputs,
      widgets: node.widgets_values,
      collapsed: node.flags?.collapsed,
    },
    draggable: false, // MVP: 只读
    selectable: true,
  };
}

/**
 * 转换所有边
 */
function convertEdges(links: ParsedLink[]): Edge<ComfyEdgeData>[] {
  return links.map((link) => ({
    id: `link-${link.linkId}`,
    source: link.sourceNodeId,
    target: link.targetNodeId,
    sourceHandle: `output-${link.sourceSlot}`,
    targetHandle: `input-${link.targetSlot}`,
    type: 'default',
    data: {
      linkId: link.linkId,
      type: link.type,
    },
    animated: false,
    style: {
      stroke: 'var(--color-edge)',
      strokeWidth: 2,
    },
  }));
}

/**
 * 转换 Workflow 0.4 为 React Flow 模型
 */
export function toReactFlowModel(workflow: Workflow04): ReactFlowModel {
  const parsedLinks = parseLinks(workflow.links);

  return {
    nodes: workflow.nodes.map(convertNode),
    edges: convertEdges(parsedLinks),
    viewport: workflow.extra?.ds
      ? {
          x: workflow.extra.ds.offset?.[0] ?? 0,
          y: workflow.extra.ds.offset?.[1] ?? 0,
          zoom: workflow.extra.ds.scale ?? 1,
        }
      : undefined,
  };
}

/**
 * 提取初始视口
 */
export function extractViewport(workflow: Workflow04): { x: number; y: number; zoom: number } | undefined {
  if (!workflow.extra?.ds) return undefined;

  return {
    x: workflow.extra.ds.offset?.[0] ?? 0,
    y: workflow.extra.ds.offset?.[1] ?? 0,
    zoom: workflow.extra.ds.scale ?? 1,
  };
}

export { parseLinks, createLinkMap };
export type { ParsedLink };
