# 工作流可视化交互增强需求文档 (PRD)

## 文档信息
- **版本**: v1.0
- **日期**: 2026-03-29
- **状态**: 需求定义

---

## 1. 概述

### 1.1 背景
当前 Flow Viewer 已实现工作流的可视化展示，但节点位置和连接关系均为只读状态。用户需要更灵活的交互能力来探索和理解工作流结构。

### 1.2 目标
赋予用户对工作流视图的交互控制能力，支持：
1. 自由调整节点位置以优化布局
2. 动态修改节点之间的连接关系
3. 提供直观的手势操作体验

### 1.3 非目标
- 暂不实现添加/删除节点功能
- 暂不实现新建连接功能（仅支持修改现有连接）
- 暂不持久化布局变更到原始 JSON

---

## 2. 功能需求

### 2.1 节点拖拽 (Node Dragging)

#### 2.1.1 功能描述
用户可以通过鼠标拖动任意节点来改变其在画布上的位置。

#### 2.1.2 交互细节
| 操作 | 行为 |
|------|------|
| 鼠标按下节点 | 节点进入拖拽状态，显示拖拽反馈（轻微放大/阴影） |
| 拖动过程中 | 节点跟随鼠标移动，实时更新位置 |
| 鼠标释放 | 节点固定在新位置，位置变更仅影响当前视图会话 |
| 多选拖拽 | 支持框选多个节点后一起拖动 |

#### 2.1.3 视觉反馈
- 拖拽时节点阴影加深：`box-shadow: 0 8px 24px rgba(0,0,0,0.15)`
- 拖拽时节点轻微放大：`transform: scale(1.02)`
- 连接线实时跟随节点移动

#### 2.1.4 边界情况
- 节点可以被拖出可视区域，画布应自动扩展
- 拖拽过程中不应触发节点点击事件

---

### 2.2 连接操作 (Connection Manipulation)

#### 2.2.1 功能描述
用户可以通过拖拽连线的端点来删除或重新连接节点。

#### 2.2.2 断开连接
| 场景 | 操作 | 结果 |
|------|------|------|
| 删除连接 | 将连线终点（目标端）拖拽到空白处释放 | 该连接被删除 |
| 删除连接 | 将连线起点（源端）拖拽到空白处释放 | 该连接被删除 |

**断开连接的视觉反馈：**
- 开始拖拽时，连线加粗显示（`stroke-width: 3px`）
- 拖拽到无效区域时，连线变为红色/虚线
- 释放后连线消失，节点输入端显示"未连接"状态

#### 2.2.3 重定向连接
| 场景 | 操作 | 结果 |
|------|------|------|
| 改变连接目标 | 将连线终点拖拽到另一个同类型输入端 | 连接指向新的目标输入 |
| 改变连接源 | 将连线起点拖拽到另一个同类型输出端 | 连接指向新的源输出 |

**重定向连接的约束：**
- 类型匹配：只允许连接到相同数据类型的端口
- 单连接限制：每个输入端口只能有一个连接
- 连接替换：如果目标端口已有连接，新连接替换旧连接

#### 2.2.4 视觉反馈
- 可连接的端口高亮显示（发光边框）
- 类型不匹配时端口变灰（禁止连接）
- 有效连接目标显示吸附预览线

---

### 2.3 连接手柄 (Connection Handles)

#### 2.3.1 输入端口手柄
- 位置：节点左侧
- 类型：圆形/方形连接点
- 默认状态：已连接时显示实心，未连接时显示空心
- 悬停状态：放大并显示端口名称提示

#### 2.3.2 输出端口手柄
- 位置：节点右侧
- 类型：与输入端口相同
- 默认状态：有输出连接时显示实心

#### 2.3.3 交互区域
- 连接手柄的点击/拖拽区域应足够大（至少 12x12px）
- 手柄与端口的视觉指示应清晰可辨

---

## 3. 技术需求

### 3.1 依赖升级
- 确认 `@xyflow/react` 版本支持交互功能（已满足，当前使用 v12.x）

### 3.2 状态管理
- 节点位置变更：使用 React Flow 的 `useNodesState` 和 `onNodesChange`
- 连接变更：使用 `useEdgesState` 和连接事件处理器

### 3.3 关键事件处理器
```typescript
// 需要实现的事件回调
onNodeDragStart?: (event: MouseEvent, node: Node) => void;
onNodeDrag?: (event: MouseEvent, node: Node) => void;
onNodeDragStop?: (event: MouseEvent, node: Node) => void;

onEdgeUpdateStart?: (event: MouseEvent, edge: Edge) => void;
onEdgeUpdate?: (oldEdge: Edge, newConnection: Connection) => void;
onEdgeUpdateEnd?: (event: MouseEvent, edge: Edge | null) => void;

onConnect?: (connection: Connection) => void;
onConnectStart?: (event: MouseEvent, params: OnConnectStartParams) => void;
onConnectEnd?: (event: MouseEvent) => void;
```

### 3.4 类型验证
- 连接时必须验证源端口类型与目标端口类型是否匹配
- 类型定义从 `LinkTuple[5]` 获取（"MODEL", "CLIP", "VAE" 等）

---

## 4. UI/UX 规范

### 4.1 连接样式
```css
/* 正常连接 */
.react-flow__edge-path {
  stroke: var(--color-accent);
  stroke-width: 2px;
  transition: stroke-width 0.15s ease;
}

/* 选中/激活连接 */
.react-flow__edge.selected .react-flow__edge-path,
.react-flow__edge.updating .react-flow__edge-path {
  stroke-width: 3px;
}

/* 无效连接（拖拽到不兼容端口） */
.react-flow__edge.invalid .react-flow__edge-path {
  stroke: var(--color-error);
  stroke-dasharray: 5 5;
}
```

### 4.2 端口手柄样式
```css
/* 基础手柄 */
.react-flow__handle {
  width: 10px;
  height: 10px;
  border: 2px solid var(--color-accent);
  background: var(--color-surface);
  border-radius: 50%;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

/* 已连接手柄 */
.react-flow__handle.connected {
  background: var(--color-accent);
}

/* 悬停状态 */
.react-flow__handle:hover {
  transform: scale(1.3);
  box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.2);
}

/* 可连接目标高亮 */
.react-flow__handle.valid-target {
  box-shadow: 0 0 0 4px rgba(34, 197, 94, 0.3);
  border-color: var(--color-success);
}
```

### 4.3 拖拽预览线
- 拖拽连接时显示从起点到鼠标位置的贝塞尔曲线
- 使用与最终连接线相同的颜色但透明度降低（`opacity: 0.6`）

---

## 5. 边界情况处理

### 5.1 连接冲突
- 当尝试将连接指向已占用的输入端口时：
  - 方案A：替换现有连接（推荐，更符合直觉）
  - 方案B：拒绝连接，显示提示

### 5.2 类型不匹配
- 拖拽到类型不匹配的端口时：
  - 预览线变红
  手柄显示禁止图标
  释放后连接恢复原状

### 5.3 取消操作
- 拖拽过程中按 `Esc` 键取消当前拖拽
- 鼠标移出画布区域后释放：取消操作

### 5.4 性能考虑
- 大量节点（>100）时的拖拽性能
- 使用 `onlyRenderVisibleElements` 优化渲染

---

## 6. 验收标准

### 6.1 节点拖拽
- [x] 可以拖动任意节点到新位置
- [x] 拖拽时连接线实时跟随
- [x] 拖拽结束后位置保持稳定
- [x] 拖拽过程中不应触发点击选择

### 6.2 连接断开
- [x] 将连线任一端拖到空白处可删除连接
- [x] 删除连接后源节点和目标节点的端口状态更新
- [x] 断开连接后节点详情面板同步更新

### 6.3 连接重定向
- [x] 可以将连接终点拖到另一个同类型输入端口
- [x] 类型不匹配时显示视觉反馈并拒绝连接
- [x] 重定向后连接线正确指向新目标
- [x] 节点详情面板显示更新后的连接信息

### 6.4 视觉反馈
- [x] 悬停端口时显示端口名称提示
- [x] 拖拽连接时预览线清晰可见
- [x] 可连接目标有明确的高亮标识
- [x] 无效操作有错误状态提示

---

## 7. 未来扩展

### 7.1 可能的后续功能
- 添加新节点到画布
- 创建全新的节点连接
- 节点复制/粘贴
- 撤销/重做操作历史
- 布局自动排列算法
- 持久化布局到 localStorage

### 7.2 与其他功能的关联
- 导出功能：需要决定是否保存用户修改后的布局
- 工作流编辑：未来如果支持编辑，这些交互是基础能力

---

## 8. 附录

### 8.1 参考资源
- [React Flow 交互文档](https://reactflow.dev/learn/interaction)
- [React Flow 连接操作](https://reactflow.dev/examples/edges/updatable-edge)
- [React Flow 节点拖拽](https://reactflow.dev/examples/nodes/drag-handle)

### 8.2 术语表
- **Handle**: 连接手柄，节点上用于创建/修改连接的可交互点
- **Edge**: 连线/边，连接两个节点的线
- **Connection**: 连接操作，建立或修改两个手柄之间的关系
- **Port**: 端口，即输入/输出的连接点，对应 ComfyUI 的 slot
