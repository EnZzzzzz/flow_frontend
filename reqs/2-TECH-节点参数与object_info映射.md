# 技术文档：节点参数呈现、object_info 与 widgets_values 映射

| 文档版本 | 日期 | 说明 |
|---------|------|------|
| 0.1 | 2026-03-29 | 初稿：模块划分、类型模型、映射策略、状态更新与测试 |

**关联文档**：[PRD-节点参数呈现与控件.md](./PRD-节点参数呈现与控件.md)、[TECH-前端架构.md](./TECH-前端架构.md)

---

## 1. 目标与边界

- **目标**：在侧栏（一期）为选中节点渲染**结构化参数表单**，控件类型与 PRD §3 对齐；修改结果写回 **Workflow JSON 0.4** 中该节点的 **`widgets_values`**（及与 Comfy 一致的 **`inputs` 非连线字段**，若有），导出后仍可与 ComfyUI 互导。
- **边界**：不修改 0.4 **根对象**的私有约定；**object_info** 为可选数据源，缺失时走 **启发式降级**（见 §6）。

---

## 2. 总体架构（在现有分层上扩展）

```mermaid
flowchart LR
  subgraph sources [数据源]
    OI[object_info 可选]
    WV[widgets_values 必有]
  end

  subgraph domain [domain/comfy]
    Resolve[resolveNodeWidgetSchema]
    Map[widgetDescriptorToFields]
    Patch[patchNodeWidgetsValues]
  end

  subgraph ui [features/workflow-canvas]
    Panel[NodeParamPanel]
    Fields[Field 组件族]
  end

  subgraph state [stores]
    WF[workflowStore]
  end

  OI --> Resolve
  WV --> Resolve
  Resolve --> Map --> Panel --> Fields
  Fields --> Patch --> WF
```

| 模块 | 职责 |
|------|------|
| **resolveNodeWidgetSchema** | 输入：`class_type`（即 `node.type`）、当前 `widgets_values`、`inputs`、可选 `object_info`；输出：**字段描述列表**（见 §4）与 **绑定键**（数组下标或对象 key）。 |
| **patchNodeWidgetsValues** | 纯函数：根据字段 id → 新值，**不可变**地生成新的 `widgets_values`（及必要的 `inputs` 补丁）。 |
| **NodeParamPanel** | 订阅选中节点 id，从 `workflowStore` 取 0.4 节点，调用 resolve + 渲染 Fields；onChange 调用 patch 并 `updateWorkflowData`。 |

**原则**：解析与写回逻辑集中在 **`domain/comfy`**；React 组件只负责展示与触发变更，不在组件内硬编码「第 3 个 widget 是步数」等业务假设。

---

## 3. Comfy 侧概念对齐（实现前必读）

### 3.1 `object_info`（推荐数据源）

ComfyUI HTTP API 会暴露 **`/object_info`**（或等价路由），返回各 **节点类名** → **输入定义**：含 `required` / `optional`、每个 input 的 **类型标签**（如 `INT`、`FLOAT`、`STRING`、`COMBO`、`IMAGE` 等）及 **元数据**（min、max、step、combo 选项列表等）。具体字段以**当前对接的 Comfy 版本**响应为准；实现层应：

- 将原始 JSON **解析为内部 DTO**（可用 Zod 对「我们关心的子集」做 loose schema）；
- **版本差异**通过适配器或 feature flag 处理，避免在 UI 里散落 `if (comfyVersion)`。

前端若无法直连 Comfy，可支持：**构建时注入静态 `object_info.json`**、或由业务后端转发缓存。

### 3.2 `widgets_values` 与 object_info 的次序关系

在多数 Comfy 导出中，**非连线 widget** 在节点上的顺序与 **`widgets_values` 数组顺序**一一对应；部分节点或版本可能为 **object 形态**。技术策略：

1. **优先**：若 object_info 中可枚举出「widget 输入」列表（排除仅由连线提供的 socket），则建立 **`widgetIndex → widgets_values[index]`** 的映射。
2. **若 `widgets_values` 为 object**：用 object_info 中的 **input 名称** 与 object 的 **key** 对齐（大小写敏感策略需在 fixture 中单测固定）。
3. **冲突**：以 **真实 Comfy 导出 fixture** 为准写回归测试，不在文档中写死某一版本行为。

### 3.3 `inputs` 与 widget 的区分

- 带 **`link`** 的 input 通常表示**来自连线**，侧栏中应展示为**只读**或「已连接」状态，**不把连线值写进 widgets_values**（除非产品明确支持「断线改数」且与 Comfy 一致）。
- 无 link、且与某 widget 绑定的 input，可能在 object_info 中标记为同一参数；**写回时**需与项目内既有 `parse` 规则一致，避免破坏导出。

---

## 4. 内部类型模型（建议）

以下为建议的 **领域类型**（命名可按仓库惯例调整），用于解耦 UI 与 Comfy 原始结构。

### 4.1 控件种类枚举

与 PRD 对齐，供渲染分发：

```ts
/** 侧栏字段渲染类型 */
type ParamFieldKind =
  | 'number'        // 数字输入（可选配滑块）
  | 'slider'        // 滑块 + 数字（与 number 可合并为同一组件不同 props）
  | 'select'        // 下拉，options 来自 COMBO 或推断
  | 'text'
  | 'textarea'
  | 'boolean'
  | 'readonly'      // 只读展示
  | 'image'         // 图片预览
  | 'imagePicker';  // 选图 / 文件名（仍序列化为 string）
```

### 4.2 单字段描述 `ParamFieldSpec`

| 字段 | 说明 |
|------|------|
| `id` | 稳定 id，建议 `widget:${index}` 或 `input:${name}` |
| `kind` | `ParamFieldKind` |
| `label` | 展示标签（来自 object_info 或推断） |
| `binding` | `{ type: 'array'; index: number } \| { type: 'object'; key: string }` |
| `value` | 当前从 `widgets_values` 读出的值 |
| `constraints` | 可选：`min`、`max`、`step`、`options`（select）、`multiline` 等 |
| `readOnly` | 仅展示或已连线锁定 |
| `source` | `'object_info' \| 'heuristic' \| 'manual'`（用于 UI 提示「推断模式」） |

### 4.3 object_info → `kind` 映射（默认表，可配置覆盖）

| Comfy input 类型 / 特征 | 默认 `kind` | 说明 |
|-------------------------|-------------|------|
| `INT` + min/max | `slider` 或 `number` | 若区间合理用滑块 |
| `FLOAT` | 同左 | step 来自 meta |
| `STRING` + multiline | `textarea` | 否则 `text` |
| `COMBO` / 枚举 | `select` | `options` = combo 列表 |
| `BOOLEAN` | `boolean` | 导出时保持与 Comfy 一致 true/false 或 0/1（fixture 定） |
| `IMAGE`（仅展示） | `image` | 值可能为 URL 或文件名 |

未知类型 → `readonly` + 原始 JSON 子树，避免丢数据。

---

## 5. 写回路径（不可变更新）

### 5.1 推荐算法

1. `workflowStore` 持有当前工作流的 **深拷贝策略**：至少对 **被修改节点** 做 **结构共享** 的 immutable update（如 `immer` 或手写 spread），避免每次按键复制整张图。
2. `patchNodeWidgetsValues(workflow, nodeId, binding, value)`：
   - 定位 `nodes` 中 `id === nodeId` 的项；
   - 按 `binding` 更新 `widgets_values`；
   - 返回 **新** `Workflow04` 引用，触发订阅方（画布 toReactFlow、侧栏）更新。

### 5.2 与 React Flow 的协调

- **节点卡片尺寸**：若侧栏编辑导致 `widgets_values` 变化但**不改变** `pos`/`size`，一般无需重算布局；若未来节点内嵌表单项，需在 `toReactFlow` 或节点组件内处理高度。
- **选中态**：仍由 `viewStore` 管理；仅 `workflow` 变更时，**不必**清空选中。

---

## 6. 无 object_info 时的启发式（降级）

触发条件：`object_info` 不可用且节点类型无静态映射表命中。

| `widgets_values` 形态 | 策略 |
|----------------------|------|
| `number[]` / 可解析为数字的数组 | 每项一个 `number`/`slider`（无 min/max 则用宽范围 + 软校验） |
| `string[]` | 每项 `text` |
| 混合数组 | 按元素类型分行展示；无法识别 → `readonly` JSON |
| 对象 | 每 key 一行 `text` 或 `textarea`（值转字符串） |

**必须**：提供 **「原始 JSON」折叠区**（`<pre>` 或只读 textarea），与当前 MVP 行为兼容，防止复杂结构被错误覆盖。

---

## 7. UI 组件与样式

- **位置**：`features/workflow-canvas/NodeParamPanel.tsx`（或 `components/node-params/`）+ `FieldNumber`、`FieldSelect` 等。
- **样式**：延续 `tokens.css`；表单控件使用与侧栏一致的间距（如 8px 间距、12px 圆角输入框）。
- **可访问性**：`label`/`htmlFor`、滑块 `aria-valuemin/max`；图片提供 `alt`。

---

## 8. 图片与文件

| 场景 | 建议 |
|------|------|
| 仅文件名（如 `xxx.png`） | UI 显示文件名 + 占位图；不假设磁盘可读。 |
| URL / data URL | `<img src>`；注意 **CSP** 与 **HTTPS 混合内容**。 |
| 本地上传 | `FileReader` → data URL **仅会话内预览**；写回 `widgets_values` 的策略需与后端约定（文件名 vs base64）；默认**不**把大 base64 塞进 JSON 除非产品明确要求。 |

---

## 9. 测试策略

| 类型 | 内容 |
|------|------|
| 单元 | `patchNodeWidgetsValues` 对 array/object 下标写回；`resolveNodeWidgetSchema` 在 mock object_info 下的字段列表快照 |
| Fixture | 至少 2 份真实 Comfy 0.4 导出（简单图 + 含 KSampler 等多 widget） |
| 回归 | 编辑一字段 → `JSON.stringify` 与 golden 文件对比（忽略空格）或关键字段断言 |

---

## 10. 风险与备忘

- **次序漂移**：Comfy 升级导致 widget 顺序变化 → 依赖 **object_info 名称绑定** 比纯下标更稳；下标仅作 fallback。
- **类型 coercion**：JavaScript 数字与 Comfy 整数严格一致时，导出用 `JSON.stringify` 通常无问题；避免把 `5` 写成 `"5"`。
- **性能**：大工作流下单节点编辑应只重渲染侧栏与必要节点；避免对整个 `nodes` 数组做 O(n) 深拷贝。

---

## 11. 参考

- [Comfy Docs · Workflow JSON 0.4](https://docs.comfy.org/specs/workflow_json_0.4)
- ComfyUI API / object_info：以部署版本官方文档或源码为准

---

*实现时目录与函数名以仓库为准；本文档描述设计约束与推荐拆分。*
