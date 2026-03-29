/**
 * Links 六元组解析工具
 *
 * Link 格式: [link_id, source_node_id, source_slot, target_node_id, target_slot, type]
 *
 * 注意：ComfyUI 的具体字段顺序应以官方导出文件为准
 */
import type { LinkTuple } from './workflow04';

export interface ParsedLink {
  linkId: number;
  sourceNodeId: string;
  sourceSlot: number;
  targetNodeId: string;
  targetSlot: number;
  type: string | number;
}

/**
 * 解析单个 link 六元组
 */
export function parseLink(link: LinkTuple): ParsedLink {
  return {
    linkId: link[0],
    sourceNodeId: String(link[1]),
    sourceSlot: link[2],
    targetNodeId: String(link[3]),
    targetSlot: link[4],
    type: link[5],
  };
}

/**
 * 解析所有 links
 */
export function parseLinks(links: LinkTuple[]): ParsedLink[] {
  return links.map(parseLink);
}

/**
 * 根据 link_id 查找 link
 */
export function findLinkById(links: LinkTuple[], linkId: number): ParsedLink | null {
  const link = links.find(l => l[0] === linkId);
  return link ? parseLink(link) : null;
}

/**
 * 查找节点所有输入连接
 * 返回: { slotIndex -> ParsedLink }
 */
export function findNodeInputLinks(
  nodeId: number | string,
  links: LinkTuple[]
): Map<number, ParsedLink> {
  const nodeIdStr = String(nodeId);
  const result = new Map<number, ParsedLink>();

  for (const link of links) {
    const parsed = parseLink(link);
    if (parsed.targetNodeId === nodeIdStr) {
      result.set(parsed.targetSlot, parsed);
    }
  }

  return result;
}

/**
 * 查找节点所有输出连接
 * 返回: { slotIndex -> ParsedLink[] }
 */
export function findNodeOutputLinks(
  nodeId: number | string,
  links: LinkTuple[]
): Map<number, ParsedLink[]> {
  const nodeIdStr = String(nodeId);
  const result = new Map<number, ParsedLink[]>();

  for (const link of links) {
    const parsed = parseLink(link);
    if (parsed.sourceNodeId === nodeIdStr) {
      const existing = result.get(parsed.sourceSlot) || [];
      existing.push(parsed);
      result.set(parsed.sourceSlot, existing);
    }
  }

  return result;
}

/**
 * 创建 link 查找映射表 (link_id -> ParsedLink)
 */
export function createLinkMap(links: LinkTuple[]): Map<number, ParsedLink> {
  const map = new Map<number, ParsedLink>();
  for (const link of links) {
    const parsed = parseLink(link);
    map.set(parsed.linkId, parsed);
  }
  return map;
}
