# 技术文档：工作流可视化前端 — 架构与实现要点

| 文档版本 | 日期 | 说明 |
|---------|------|------|
| 0.1 | 2026-03-29 | 初稿：技术栈、模块划分、ComfyUI 0.4 对接细节、布局与明亮风格 |

**关联文档**：[PRD-工作流可视化前端.md](./PRD-工作流可视化前端.md)、[TECH-节点参数与object_info映射.md](./TECH-节点参数与object_info映射.md)（节点侧栏表单 / object_info）

---

## 1. 目标与原则

- **数据层**：与 ComfyUI **Workflow JSON 0.4** 兼容（见 PRD §4），不引入与官方冲突的私有根字段。
- **画布层**：节点–边图编辑/浏览体验可参考 ComfyUI（无限画布、缩放平移、节点块、端口连线），但**视觉与布局走明亮、现代**路线，而非暗色工业风。
- **工程**：类型安全、模块边界清晰，便于后续加「只读 → 可编辑」「Prompt 预览」等能力。

---

## 2. 推荐技术栈（可替换，但需保持分层）

以下为一种成熟组合；团队可按栈统一替换等价方案。

| 层级 | 推荐 | 说明 |
|------|------|------|
| 语言 | **TypeScript** | 对 JSON schema、节点 id（`string \| number`）建模更稳。 |
| 框架 | **React 18+**（或 Vue 3 / Svelte） | 生态与图编辑库成熟。下文以 React 为例。 |
| 构建 | **Vite** | 开发体验与按需拆包友好。 |
| 画布 | **React Flow**（`@xyflow/react`）或 **Rete.js** | React Flow：节点/边为声明式，适合快速落地；复杂自定义端口可封装 `Node`/`Handle`。 |
| 状态 | **Zustand** / **Jotai** / Redux Toolkit | 工作流体积可能较大，避免全量频繁重渲染；画布状态可与「业务工作流 JSON」分离。 |
| 校验 | **Zod**（可选） | 对导入 JSON 做 runtime 校验，错误信息反馈给 UI。 |
| 样式 | **CSS Variables + 少量 utility**（或 Tailwind） | 明亮主题用 token 一次切换，避免硬编码散落。 |

**不建议**：从零用裸 Canvas/SVG 实现完整连线与命中检测（除非有强定制且人力充足）。

---

## 3. 总体架构

### 3.1 逻辑分层

```mermaid
flowchart TB
  subgraph ui [UI 层]
    Shell[应用壳：顶栏 / 侧栏 / 路由]
    List[工作流列表页]
    Editor[工作流画布页]
    Panels[详情面板 / 导入导出]
  end

  subgraph state [状态]
    WFStore[workflowStore：当前 0.4 对象 + 元数据]
    ViewStore[viewStore：缩放、选中、仅 UI]
  end

  subgraph domain [领域 / 适配]
    Parse[parseWorkflow04：JSON 校验与归一化]
    ToGraph[toReactFlowModel：0.4 → 节点/边模型]
    FromGraph[fromReactFlowModel：可选，编辑回写]
  end

  subgraph external [外部]
    File[文件读写 / API]
    Comfy[ComfyUI 导出 JSON]
  end

  List --> WFStore
  Editor --> WFStore
  Editor --> ViewStore
  Panels --> WFStore
  Comfy --> File --> Parse --> WFStore
  WFStore --> ToGraph --> Editor
```

- **UI 层**：布局参考 ComfyUI（见 §7），但不绑定其实现。
- **领域层**：所有对 0.4 的「读懂、改写」集中在 `parse` / `toGraph` / `fromGraph`，避免在组件里散落魔法下标。
- **画布状态**：缩放、选中、拖拽若由 React Flow 管理，与「磁盘上的 0.4」解耦；持久化时再合并。

### 3.2 建议目录结构（示例）

```
src/
  app/                 # 路由、全局 Provider、主题
  features/
    workflow-list/     # 列表、导入入口
    workflow-canvas/   # 画布页、工具栏、小地图（可选）
  domain/
    comfy/
      workflow04.ts    # 类型定义（与官方字段对齐）
      parse.ts         # 导入校验 + 归一化
      links.ts         # links 六元组解析
      toReactFlow.ts   # 0.4 → { nodes, edges }
      fromReactFlow.ts # 可选：编辑回写
  components/          # 通用：按钮、面板、文件上传
  styles/
    tokens.css         # 明亮主题 CSS 变量
```

---

## 4. 数据流：Workflow 0.4 → 画布模型

### 4.1 为什么需要「适配层」

ComfyUI 的 `nodes` / `links` 与常见图库（如 React Flow）的 `nodes` / `edges` **字段名与连线表示法不同**。应在 **`toReactFlow`（或等价）** 中一次性转换：

- **节点 id**：统一为 **字符串**（图库与 JSON 序列化更一致）；从 0.4 读入时 `String(node.id)`。
- **位置**：0.4 的 `pos` 可能是 `[x,y]` 或带 `"0"`/`"1"` 键的对象，需归一化为 `{ x, y }`。
- **尺寸**：`size` 同理，供节点卡片宽高使用。

### 4.2 `links` 六元组（实现要点）

官方 `links` 为长度 6 的数组。实现前应用 **ComfyUI 真实导出文件**做 fixture，单测断言：

- 第 1 位：link id（与 `inputs[].link` 对应）。
- 中间几位：源/目标节点 id、槽位索引（具体顺序以你手头的官方样本为准，**不要凭猜测写死业务逻辑**）。

**注意**：节点 id、槽位在官方数据里可能是 **number 或 string**，比较前统一类型或统一转 string。

### 4.3 端口与边

- **边**：由 `links` 生成；若某 `inputs[i].link` 为 `null`，表示该输入未连线，**不生成边**。
- **多输出 / 多输入**：用 `slot_index`（若存在）与 `links` 中的槽位对齐；React Flow 上可用 `sourceHandle` / `targetHandle` 区分端口。

### 4.4 `groups`（分组框）

0.4 的 `groups` 含 `title`、`bounding`。可在 React Flow 中用 **背景层**（自定义 `Background` 或绝对定位的 SVG rect）绘制，**置于节点下层**；或 MVP 先不画分组，仅节点与边。

---

## 5. 画布交互与性能

| 主题 | 建议 |
|------|------|
| 大工作流 | 节点数上百时：仅渲染视口内节点（React Flow 自带部分优化）、避免在全局 store 里频繁深拷贝整个 JSON。 |
| 选中与详情 | 选中节点 id 存 `viewStore`；右侧「节点详情」从原始 0.4 的 `nodes` 中按 id 查找展示 `widgets_values`。 |
| 只读 MVP | `nodesDraggable={false}`、`nodesConnectable={false}` 或等价配置，减少状态分叉。 |
| 缩放平移 | 与 ComfyUI 一致保留「手型拖画布」；可将 `extra.ds`（若存在）作为初始 `viewport`。 |

---

## 6. 导入 / 导出与错误处理

- **导入**：`FileReader` → `JSON.parse` → **Zod 或手写**校验必填字段（`version`、`nodes`、`links` 等）；失败时展示**行内错误**，不白屏。
- **导出**：`JSON.stringify(workflow, null, 2)`，保持与 ComfyUI 兼容的 key 顺序非必须，但**不要删除官方字段**（除非用户明确「另存为简化版」）。
- **安全**：若未来支持从 URL 拉取 JSON，注意 CSP 与 XSS（仅展示文本，勿 `eval`）。

---

## 7. 页面布局（参考 ComfyUI，风格明亮现代）

### 7.1 结构对照

| 区域 | ComfyUI 常见布局 | 本产品设计（明亮现代） |
|------|------------------|------------------------|
| 主画布 | 中央大面积节点图 | 同：**中央为主**；背景浅灰白网格或极淡点阵 |
| 侧栏 | 节点库 / 队列等 | **可选**：左侧窄栏放「工作流列表」或「当前工作流信息」；MVP 可用顶栏 + 列表页代替 |
| 顶栏 | 菜单、队列 | **顶栏**：标题、导入/导出、缩放提示、主题切换（若只做亮色可省略） |
| 节点外观 | 深色面板、多色块 | **浅底深字**、细边框、轻阴影；强调色仅用于选中、连线、主按钮 |

### 7.2 视觉方向（与 PRD「少色」一致）

- **背景**：`#f6f7f9`～`#ffffff` 渐变或纯色；画布区略深于侧栏可增加层次。
- **节点卡片**：白底、`border: 1px solid` 中性灰、`border-radius: 10px～12px`、轻 `box-shadow`。
- **连线**：1.5～2px，默认中性蓝灰；悬停/选中略加深或加粗。
- **文字**：主文 `#1a1d21`，次要 `#5c6370`；避免高饱和背景块。

具体 token 见 §8。

### 7.3 与「暗色 ComfyUI」的差异（刻意为之）

- 不以深灰黑为主底；**提高对比与留白**，阅读更轻松。
- 节点少用彩虹分类色；类型名用 **字重 / 小标签** 区分即可。
- 工具栏图标用 **线性图标**（stroke），与整体轻量风格一致。

---

## 8. 设计 Token（建议用 CSS Variables）

便于日后加暗色主题时只换变量：

```css
:root {
  /* 表面 */
  --color-bg-app: #f4f5f7;
  --color-bg-canvas: #eef0f3;
  --color-surface: #ffffff;
  --color-border: #e2e5eb;
  /* 文字 */
  --color-text: #14161a;
  --color-text-muted: #5f6673;
  /* 强调（少用量） */
  --color-accent: #2563eb;
  --color-accent-soft: rgba(37, 99, 235, 0.12);
  /* 节点 */
  --radius-node: 12px;
  --shadow-node: 0 1px 2px rgba(15, 23, 42, 0.06), 0 4px 12px rgba(15, 23, 42, 0.04);
}
```

组件内禁止写死 `#xxxxxx` 作为唯一来源；应从 token 引用。

---

## 9. 与 API Prompt 的关系（前端职责）

- **MVP**：前端只保证 **0.4** 的展示与导入导出即可。
- 若产品需要「Prompt 预览」：建议在 **`domain/comfy`** 增加 `workflow04ToPrompt`（或调用与后端一致的库），**单测对齐 ComfyUI 行为**；不要在组件内手写转换。

---

## 10. 测试建议

| 类型 | 内容 |
|------|------|
| 单元 | `parse`、`links` 解析、`pos`/`size` 归一化 |
| 快照 | 小型真实 0.4 fixture → `toReactFlow` 输出结构 |
| E2E（可选） | 导入文件 → 画布上出现预期节点数量与边数量 |

---

## 11. 风险与备忘

- **官方 schema 演进**：`version` 与 `0.4` 锁定；若未来 `0.5` 发布，需新版本适配器，避免破坏旧数据。
- **`widgets_values` 形态**：可能是 array 或 object，UI 展示时做类型分支。
- **坐标系**：确认图库坐标与 ComfyUI 导出一致即可；若有整体偏移，在 `toReactFlow` 统一加减。

---

## 12. 参考

- [Comfy Docs · Workflow JSON 0.4](https://docs.comfy.org/specs/workflow_json_0.4)
- React Flow：<https://reactflow.dev/>

---

*本文档描述实现架构与注意点，具体包版本与脚手架命令以仓库 `package.json` 为准。*
