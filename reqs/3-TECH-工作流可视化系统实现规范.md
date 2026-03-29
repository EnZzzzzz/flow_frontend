# 技术文档：工作流可视化系统 — 实现规范

| 文档版本 | 日期 | 说明 |
|---------|------|------|
| 0.1 | 2026-03-29 | 初稿：系统架构、数据模型、核心模块实现规范 |

**关联文档**：
- [PRD-工作流可视化前端.md](./PRD-工作流可视化前端.md)
- [PRD-节点参数呈现与控件.md](./PRD-节点参数呈现与控件.md)
- [TECH-前端架构.md](./TECH-前端架构.md)
- [TECH-节点参数与object_info映射.md](./TECH-节点参数与object_info映射.md)

---

## 1. 系统概述

### 1.1 定位

本系统是一个与 **ComfyUI Workflow JSON 0.4** 格式兼容的工作流可视化前端，支持：
- 工作流列表管理与浏览
- 基于 React Flow 的画布渲染（节点、连线、端口）
- JSON 导入导出（保持与 ComfyUI 互导兼容）
- 节点参数侧栏展示（一期只读，后续支持编辑）

### 1.2 技术栈

| 层级 | 技术选择 | 说明 |
|------|----------|------|
| 语言 | TypeScript 5.x | 严格类型，对齐 Comfy JSON Schema |
| 框架 | React 18+ | 函数组件 + Hooks |
| 构建 | Vite 6.x | 快速 HMR，Tree-shaking |
| 画布 | @xyflow/react 12.x | React Flow，声明式节点/边 |
| 状态 | Zustand 5.x | 轻量，无需 Provider 嵌套 |
| 样式 | CSS Variables + 模块化 CSS | 明亮主题，Token 驱动 |

---

## 2. 数据模型与类型系统

### 2.1 核心类型文件

**位置**: `src/domain/comfy/workflow04.ts`

```typescript
// Workflow JSON 0.4 根对象
interface Workflow04 {
  last_node_id: number;
  last_link_id: number;
  version: number;
  nodes: WorkflowNode[];
  links: LinkTuple[];        // [link_id, source, source_slot, target, target_slot, type]
  groups?: WorkflowGroup[];
  config?: Record<string, unknown>;
  extra?: ExtraMetadata;     // 含视口 ds、info 等
  models?: unknown[];
}

// 单个节点
interface WorkflowNode {
  id: number | string;
  type: string;              // 节点类名，如 "KSampler"
  pos: Position;             // [x, y] 或 { '0': x, '1': y }
  size: Size;                // [w, h] 或 { '0': w, '1': h }
  flags: NodeFlags;          // collapsed, pinned 等
  order: number;
  mode: number;
  inputs?: NodeInput[];
  outputs?: NodeOutput[];
  widgets_values?: unknown[] | Record<string, unknown>;
  // ... 其他字段
}

// 应用层包装（列表用）
interface WorkflowRecord {
  id: string;
  name: string;
  description?: string;
  workflow: Workflow04;
  createdAt: string;
  updatedAt: string;
}
```

### 2.2 类型设计原则

1. **与官方对齐**：字段命名、类型与 ComfyUI Workflow JSON 0.4 规范一致
2. **兼容多形态**：`pos`/`size` 支持数组和对象两种形式（通过归一化函数处理）
3. **ID 统一**：内部统一使用 `string` 类型（`String(node.id)`），避免 number/string 混用

---

## 3. 核心模块实现

### 3.1 模块划分

```
src/
  domain/comfy/           # 领域层：Comfy 数据转换
    workflow04.ts         # 类型定义
    parse.ts              # JSON 解析与校验
    links.ts              # links 六元组解析
    toReactFlow.ts        # 0.4 → React Flow 模型
  features/               # 功能层
    workflow-store.ts     # Zustand 状态管理
    workflow-canvas/      # 画布相关
      WorkflowCanvas.tsx
      ComfyNode.tsx
    workflow-list/        # 列表页
  components/             # 通用组件
    FileImport.tsx
    Toolbar.tsx
  app/                    # 应用壳
    AppLayout.tsx
  styles/
    tokens.css            # 设计 Token
```

### 3.2 数据转换层 (domain/comfy)

#### 3.2.1 解析与归一化 (`parse.ts`)

```typescript
// 归一化位置（处理数组/对象两种形式）
export function normalizePosition(pos: Position): { x: number; y: number };

// 归一化尺寸
export function normalizeSize(size: Size): { width: number; height: number };

// 可选：Zod schema 校验
export function parseWorkflow04(json: unknown): Workflow04;
```

#### 3.2.2 Links 解析 (`links.ts`)

ComfyUI 的 `links` 是长度为 6 的数组：

```typescript
type LinkTuple = [
  number,        // link_id
  number|string, // source_node_id
  number,        // source_slot
  number|string, // target_node_id
  number,        // target_slot
  string|number  // type
];
```

解析后生成结构化对象：

```typescript
interface ParsedLink {
  linkId: number;
  sourceNodeId: string;
  sourceSlot: number;
  targetNodeId: string;
  targetSlot: number;
  type: string | number;
}
```

**关键实现**：
- 所有 node ID 统一转为 `string`
- 建立 `linkId → ParsedLink` 的 Map，便于 `inputs[i].link` 快速查找

#### 3.2.3 转换 React Flow 模型 (`toReactFlow.ts`)

```typescript
export interface ReactFlowModel {
  nodes: Node<ComfyNodeData>[];
  edges: Edge<ComfyEdgeData>[];
  viewport?: { x: number; y: number; zoom: number };
}

export interface ComfyNodeData {
  comfyNode: WorkflowNode;      // 原始节点引用
  inputs: Array<{ name, type, index, connected }>;
  outputs: Array<{ name, type, index }>;
  widgets?: unknown[] | Record<string, unknown>;
  collapsed?: boolean;
}
```

**转换规则**：
- 节点 `type: 'comfyNode'`（注册到 React Flow 的自定义节点类型）
- `draggable: false`（MVP 只读）
- 边使用 `sourceHandle`/`targetHandle` 标识端口（`input-${index}` / `output-${index}`）

### 3.3 状态管理 (features/workflow-store.ts)

#### 3.3.1 分层设计

```typescript
// 业务数据层
interface WorkflowState {
  workflows: WorkflowRecord[];
  currentWorkflow: WorkflowRecord | null;
  selectedNodeId: string | null;
}

// 视图状态层（UI 相关，不持久化）
interface ViewState {
  showMinimap: boolean;
  showGrid: boolean;
}
```

#### 3.3.2 关键操作

```typescript
// 设置当前工作流（切换画布）
setCurrentWorkflow: (workflow) => {
  set({
    currentWorkflow: workflow,
    selectedNodeId: null // 切换时清空选中
  });
}

// 更新工作流（编辑后保存）
updateWorkflow: (id, updates) => {
  set((state) => ({
    workflows: state.workflows.map((w) =>
      w.id === id
        ? { ...w, ...updates, updatedAt: new Date().toISOString() }
        : w
    ),
    // 同步更新 currentWorkflow
  }));
}
```

---

## 4. UI 组件架构

### 4.1 节点组件 (`ComfyNode.tsx`)

#### 4.1.1 结构

```
┌─────────────────────────────┐
│  [Color] NodeType       #id │  ← Header（彩色条 + 类型名）
├─────────────────────────────┤
│  输入                        │  ← Inputs（Handle 在左侧）
│  ○ name: type                │
│  输出                        │  ← Outputs（Handle 在右侧）
│  name: type ○                │
│  参数                        │  ← Widgets（文本展示）
│  [0]: value                  │
└─────────────────────────────┘
```

#### 4.1.2 节点颜色策略

基于 `node.type` 关键词匹配：

| 关键词 | 颜色 | 含义 |
|--------|------|------|
| load / checkpoint | `#10b981` (emerald) | 模型加载 |
| sample | `#8b5cf6` (violet) | 采样器 |
| condition | `#ec4899` (pink) | 条件/提示词 |
| latent | `#06b6d4` (cyan) | 潜空间 |
| image / save | `#84cc16` (lime) | 图像处理 |
| text / prompt | `#f59e0b` (amber) | 文本 |
| 其他 | `#6b7280` (gray) | 默认 |

> 注：PRD 要求「少色」，当前实现使用柔和色调，后续可进一步降低饱和度或改为统一色系。

#### 4.1.3 Handle 配置

```typescript
// 输入端口
<Handle
  type="target"
  position={Position.Left}
  id={`input-${input.index}`}
  className={input.connected ? 'connected' : ''}
/>

// 输出端口
<Handle
  type="source"
  position={Position.Right}
  id={`output-${output.index}`}
/>
```

### 4.2 画布组件 (`WorkflowCanvas.tsx`)

#### 4.2.1 React Flow 配置

```typescript
<ReactFlow
  nodes={nodes}
  edges={edges}
  nodeTypes={{ comfyNode: ComfyNode }}
  fitView
  defaultViewport={viewport}
  // 只读配置
  nodesDraggable={false}
  nodesConnectable={false}
  edgesFocusable={false}
  // 交互
  onNodeClick={(_, node) => setSelectedNodeId(node.id)}
>
  <Background variant="dots" gap={20} size={1} />
  {showMinimap && <MiniMap />}
  <Controls />
</ReactFlow>
```

#### 4.2.2 视图同步

- 初始视口从 `workflow.extra.ds` 读取（若存在）
- 画布缩放/平移由 React Flow 内部管理（MVP 不持久化回 0.4）

### 4.3 设计 Token (`styles/tokens.css`)

```css
:root {
  /* 背景 */
  --color-bg-app: #f4f5f7;
  --color-bg-canvas: #eef0f3;
  --color-surface: #ffffff;
  --color-border: #e2e5eb;

  /* 文字 */
  --color-text: #14161a;
  --color-text-muted: #5f6673;

  /* 强调（连线、选中） */
  --color-accent: #2563eb;
  --color-edge: #94a3b8;
  --color-edge-active: #64748b;

  /* 节点 */
  --radius-node: 12px;
  --shadow-node: 0 1px 2px rgba(15, 23, 42, 0.06),
                  0 4px 12px rgba(15, 23, 42, 0.04);
}
```

---

## 5. 导入导出机制

### 5.1 导入流程

```
用户选择文件
    ↓
FileReader → text
    ↓
JSON.parse
    ↓
parseWorkflow04 (校验必填字段)
    ↓
toReactFlowModel (转换)
    ↓
更新 workflowStore
```

**校验要点**：
- 必填字段：`version`、`nodes`、`links`
- `version` 建议为 `0.4`
- 失败时显示用户友好的错误提示（非白屏）

### 5.2 导出流程

```typescript
// 直接序列化当前 Workflow04 对象
const json = JSON.stringify(workflow, null, 2);
const blob = new Blob([json], { type: 'application/json' });
// 触发下载
```

**兼容性保证**：
- 不删除官方字段
- `widgets_values` 保持原类型（array/object）
- 值类型不变（number 不转 string）

---

## 6. 节点参数展示（一期实现）

### 6.1 当前实现

在 `ComfyNode` 组件中直接展示 `widgets_values`：

```typescript
// Array 形式
widgets.map((value, idx) => (
  <span>[{idx}]: {JSON.stringify(value)}</span>
))

// Object 形式
Object.entries(widgets).map(([key, value]) => (
  <span>{key}: {JSON.stringify(value)}</span>
))
```

### 6.2 后续扩展（见 TECH-节点参数与object_info映射.md）

1. **侧栏详情面板**：选中节点后在右侧展示结构化表单
2. **object_info 接入**：通过 ComfyUI API 获取控件类型定义
3. **控件映射**：INT/FLOAT → 滑块，COMBO → 下拉，STRING → 文本框

---

## 7. 性能优化

### 7.1 当前策略

| 策略 | 实现 |
|------|------|
| 节点 Memo | `ComfyNode` 使用 `memo`，避免不必要重渲染 |
| 按需渲染 | React Flow 自带视口裁剪 |
| 状态分层 | 视图状态（缩放）与业务数据分离 |

### 7.2 大工作流优化（后续）

- 虚拟化：节点数 > 200 时考虑只渲染视口内节点
- Immutable Update：使用 Immer 或结构共享，避免全量深拷贝

---

## 8. 测试策略

### 8.1 单元测试

| 模块 | 测试内容 |
|------|----------|
| `parse.ts` | `normalizePosition` 数组/对象输入 |
| `links.ts` | 六元组解析，ID 统一转 string |
| `toReactFlow.ts` | fixture 转换结果快照对比 |

### 8.2 Fixture 要求

至少准备 2 份真实 ComfyUI 导出：

1. **简单图**：5-10 个节点，验证基础转换
2. **复杂图**：含 KSampler、多 widget、分组，验证完整性

### 8.3 回归测试

- 导入 → 导出 → 重新导入，JSON 结构一致性校验
- 关键字段断言：`nodes.length`、`links.length`、`widgets_values[0]`

---

## 9. 风险与注意事项

### 9.1 已知风险

| 风险 | 应对 |
|------|------|
| ComfyUI schema 升级 | 版本锁定 0.4，未来 0.5 需新增适配器 |
| `widgets_values` 形态多变 | 组件内同时支持 array/object |
| 坐标系偏移 | 在 `toReactFlow` 统一处理，保持一致 |
| 大 JSON 渲染卡顿 | MVP 暂优化至 100 节点，后续虚拟化 |

### 9.2 开发约束

1. **禁止在组件内硬编码业务规则**（如「第 3 个 widget 是步数」）
2. **禁止修改 0.4 根结构**，自定义字段只能放外层 `WorkflowRecord`
3. **样式禁止硬编码色值**，统一从 CSS Variables 读取

---

## 10. 参考

- [Comfy Docs · Workflow JSON 0.4](https://docs.comfy.org/specs/workflow_json_0.4)
- React Flow: https://reactflow.dev/
- Zustand: https://zustand-demo.pmnd.rs/

---

*本文档描述当前实现状态与规范，具体接口路径与实现细节以代码为准。*
