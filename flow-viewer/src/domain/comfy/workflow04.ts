/**
 * ComfyUI Workflow JSON 0.4 类型定义
 * 与官方规范对齐: https://docs.comfy.org/specs/workflow_json_0.4
 */

/** 位置坐标，可能是数组或对象形式 */
export type Position = [number, number] | { '0': number; '1': number };

/** 尺寸，可能是数组或对象形式 */
export type Size = [number, number] | { '0': number; '1': number };

/** 输入端口定义 */
export interface NodeInput {
  name: string;
  type: string | string[];
  link?: number | null;
  slot_index?: number;
  widget?: {
    name: string;
    config?: Record<string, unknown>;
  };
}

/** 输出端口定义 */
export interface NodeOutput {
  name: string;
  type: string | string[];
  links?: number[];
  slot_index?: number;
  widget?: {
    name: string;
    config?: Record<string, unknown>;
  };
}

/** 节点标志 */
export interface NodeFlags {
  collapsed?: boolean;
  pinned?: boolean;
  allow_interaction?: boolean;
  allow_clipboard?: boolean;
  [key: string]: unknown;
}

/** 节点属性 */
export interface NodeProperties {
  [key: string]: unknown;
}

/** 单个节点定义 */
export interface WorkflowNode {
  id: number | string;
  type: string;
  pos: Position;
  size: Size;
  flags: NodeFlags;
  order: number;
  mode: number;
  inputs?: NodeInput[];
  outputs?: NodeOutput[];
  properties?: NodeProperties;
  widgets_values?: unknown[] | Record<string, unknown>;
  color?: string;
  bgcolor?: string;
  group?: number | null;
}

/** 连线定义（六元组数组）
 * [link_id, source_node_id, source_slot, target_node_id, target_slot, type]
 */
export type LinkTuple = [
  number, // link_id
  number | string, // source_node_id
  number, // source_slot
  number | string, // target_node_id
  number, // target_slot
  string | number // type (data type)
];

/** 分组定义 */
export interface WorkflowGroup {
  title: string;
  bounding: [number, number, number, number]; // [x, y, width, height]
  color?: string;
  font_size?: number;
  locked?: boolean;
}

/** 视口配置 */
export interface ViewportConfig {
  scale?: number;
  offset?: [number, number];
}

/** extra 元数据 */
export interface ExtraMetadata {
  ds?: ViewportConfig;
  info?: {
    name?: string;
    author?: string;
    description?: string;
    version?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

/** Workflow JSON 0.4 根对象 */
export interface Workflow04 {
  last_node_id: number;
  last_link_id: number;
  version: number;
  nodes: WorkflowNode[];
  links: LinkTuple[];
  groups?: WorkflowGroup[];
  config?: Record<string, unknown>;
  extra?: ExtraMetadata;
  models?: unknown[];
}

/** API Prompt 格式（执行用） */
export interface ApiPromptNode {
  class_type: string;
  inputs: Record<string, unknown | [string | number, number]>;
}

export type ApiPrompt = Record<string, ApiPromptNode>;

/** 应用层工作流记录（包装Workflow04） */
export interface WorkflowRecord {
  id: string;
  name: string;
  description?: string;
  workflow: Workflow04;
  createdAt: string;
  updatedAt: string;
}
