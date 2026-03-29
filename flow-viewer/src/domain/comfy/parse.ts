/**
 * Workflow JSON 0.4 解析与校验
 */
import type { Workflow04, WorkflowRecord, Position, Size } from './workflow04';

export interface ParseResult {
  success: boolean;
  data?: Workflow04;
  error?: string;
}

export interface ParseRecordResult {
  success: boolean;
  data?: WorkflowRecord;
  error?: string;
}

/** 必填字段检查 */
const REQUIRED_FIELDS: (keyof Workflow04)[] = [
  'last_node_id',
  'last_link_id',
  'version',
  'nodes',
  'links',
];

/**
 * 解析并校验 Workflow JSON 0.4
 */
export function parseWorkflow04(json: unknown): ParseResult {
  if (json === null || typeof json !== 'object') {
    return { success: false, error: '输入不是有效的 JSON 对象' };
  }

  const workflow = json as Record<string, unknown>;

  // 检查必填字段
  for (const field of REQUIRED_FIELDS) {
    if (!(field in workflow)) {
      return { success: false, error: `缺少必填字段: ${field}` };
    }
  }

  // 检查 version
  if (workflow.version !== 0.4) {
    return {
      success: false,
      error: `不支持的版本: ${workflow.version}，仅支持 0.4`
    };
  }

  // 检查 nodes 是数组
  if (!Array.isArray(workflow.nodes)) {
    return { success: false, error: 'nodes 必须是数组' };
  }

  // 检查 links 是数组
  if (!Array.isArray(workflow.links)) {
    return { success: false, error: 'links 必须是数组' };
  }

  // 检查每个 link 是长度为 6 的数组
  for (let i = 0; i < workflow.links.length; i++) {
    const link = workflow.links[i];
    if (!Array.isArray(link) || link.length !== 6) {
      return {
        success: false,
        error: `links[${i}] 必须是长度为 6 的数组`
      };
    }
  }

  return { success: true, data: workflow as Workflow04 };
}

/**
 * 从文件导入 Workflow
 */
export function importWorkflowFromFile(file: File): Promise<ParseResult> {
  return new Promise((resolve) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const json = JSON.parse(content);
        resolve(parseWorkflow04(json));
      } catch (err) {
        resolve({
          success: false,
          error: `JSON 解析失败: ${err instanceof Error ? err.message : '未知错误'}`
        });
      }
    };

    reader.onerror = () => {
      resolve({ success: false, error: '文件读取失败' });
    };

    reader.readAsText(file);
  });
}

/**
 * 导出 Workflow 为 JSON 字符串
 */
export function exportWorkflowToJson(workflow: Workflow04): string {
  return JSON.stringify(workflow, null, 2);
}

/**
 * 下载 Workflow 为文件
 */
export function downloadWorkflowFile(workflow: Workflow04, filename?: string): void {
  const json = exportWorkflowToJson(workflow);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = filename || `workflow-${Date.now()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  URL.revokeObjectURL(url);
}

/**
 * 归一化位置坐标为 { x, y }
 */
export function normalizePosition(pos: Position): { x: number; y: number } {
  if (Array.isArray(pos)) {
    return { x: pos[0], y: pos[1] };
  }
  return { x: pos['0'], y: pos['1'] };
}

/**
 * 归一化尺寸为 { width, height }
 */
export function normalizeSize(size: Size): { width: number; height: number } {
  if (Array.isArray(size)) {
    return { width: size[0], height: size[1] };
  }
  return { width: size['0'], height: size['1'] };
}

/**
 * 生成工作流记录
 */
export function createWorkflowRecord(
  workflow: Workflow04,
  overrides?: Partial<WorkflowRecord>
): WorkflowRecord {
  const extra = workflow.extra;
  const info = extra?.info;
  const now = new Date().toISOString();

  return {
    id: overrides?.id || crypto.randomUUID(),
    name: overrides?.name || info?.name || '未命名工作流',
    description: overrides?.description || info?.description,
    workflow,
    createdAt: overrides?.createdAt || now,
    updatedAt: overrides?.updatedAt || now,
  };
}
