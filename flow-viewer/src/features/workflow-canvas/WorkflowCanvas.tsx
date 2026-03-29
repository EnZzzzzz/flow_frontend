/**
 * 工作流画布组件
 */
import { useCallback, useMemo } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  type ReactFlowInstance,
  Panel,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import ComfyNode from './ComfyNode';
import { useWorkflowStore, useViewStore } from '../workflow-store';
import { toReactFlowModel, type ComfyNodeData, type ComfyEdgeData } from '../../domain/comfy';
import './WorkflowCanvas.css';

const nodeTypes = {
  comfyNode: ComfyNode,
};

interface WorkflowCanvasProps {
  onInit?: (instance: ReactFlowInstance) => void;
}

export default function WorkflowCanvas({ onInit }: WorkflowCanvasProps) {
  const currentWorkflow = useWorkflowStore((state) => state.currentWorkflow);
  const selectedNodeId = useWorkflowStore((state) => state.selectedNodeId);
  const setSelectedNodeId = useWorkflowStore((state) => state.setSelectedNodeId);
  const { showMinimap, showGrid } = useViewStore();

  // 转换 workflow 为 React Flow 模型
  const { initialNodes, initialEdges, viewport } = useMemo(() => {
    if (!currentWorkflow) {
      return { initialNodes: [], initialEdges: [], viewport: undefined };
    }

    const model = toReactFlowModel(currentWorkflow.workflow);
    return {
      initialNodes: model.nodes,
      initialEdges: model.edges,
      viewport: model.viewport,
    };
  }, [currentWorkflow]);

  const [nodes, setNodes, onNodesChange] = useNodesState<ComfyNodeData>(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<ComfyEdgeData>(initialEdges);

  // 当 workflow 变化时更新节点和边
  useMemo(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [initialNodes, initialEdges, setNodes, setEdges]);

  // 节点点击
  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: Node<ComfyNodeData>) => {
      setSelectedNodeId(node.id);
    },
    [setSelectedNodeId]
  );

  // 画布点击（取消选中）
  const onPaneClick = useCallback(() => {
    setSelectedNodeId(null);
  }, [setSelectedNodeId]);

  // React Flow 初始化
  const onInitCallback = useCallback(
    (instance: ReactFlowInstance) => {
      if (viewport) {
        instance.setViewport(viewport);
      }
      onInit?.(instance);
    },
    [viewport, onInit]
  );

  // 获取选中节点的详细信息
  const selectedNode = useMemo(() => {
    if (!selectedNodeId || !currentWorkflow) return null;
    return currentWorkflow.workflow.nodes.find((n) => String(n.id) === selectedNodeId);
  }, [selectedNodeId, currentWorkflow]);

  if (!currentWorkflow) {
    return (
      <div className="workflow-canvas-empty">
        <svg
          className="workflow-canvas-empty-icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <path d="M10 6.5h4M6.5 10v4M17.5 10v4M10 17.5h4" />
        </svg>
        <div className="workflow-canvas-empty-title">暂无工作流</div>
        <div className="workflow-canvas-empty-desc">
          从左侧列表选择一个工作流查看，或导入 ComfyUI 导出的 JSON 文件
        </div>
      </div>
    );
  }

  return (
    <div className="workflow-canvas">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        onInit={onInitCallback}
        nodeTypes={nodeTypes}
        fitView={!viewport}
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.1}
        maxZoom={2}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={true}
        proOptions={{ hideAttribution: true }}
      >
        {showGrid && (
          <Background
            color="var(--color-bg-canvas-grid)"
            gap={20}
            size={1}
            variant="dots"
          />
        )}
        <Controls />
        {showMinimap && (
          <MiniMap
            nodeStrokeWidth={3}
            zoomable
            pannable
            maskColor="rgba(0, 0, 0, 0.08)"
            className="workflow-minimap"
          />
        )}
        <Panel position="top-left">
          <div
            style={{
              background: 'var(--color-surface)',
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1px solid var(--color-border)',
              boxShadow: 'var(--shadow-card)',
              fontSize: '13px',
              color: 'var(--color-text-muted)',
            }}
          >
            节点: {nodes.length} | 连线: {edges.length}
          </div>
        </Panel>
      </ReactFlow>

      {/* 节点详情面板 */}
      {selectedNode && (
        <div className="node-detail-panel">
          <div className="node-detail-header">
            <span className="node-detail-title">节点详情</span>
            <button
              className="node-detail-close"
              onClick={() => setSelectedNodeId(null)}
              aria-label="关闭"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div className="node-detail-content">
            <div className="node-detail-section">
              <div className="node-detail-section-title">基本信息</div>
              <div className="node-detail-item">
                <span className="node-detail-label">ID</span>
                <span className="node-detail-value">{selectedNode.id}</span>
              </div>
              <div className="node-detail-item">
                <span className="node-detail-label">类型</span>
                <span className="node-detail-value">{selectedNode.type}</span>
              </div>
              <div className="node-detail-item">
                <span className="node-detail-label">顺序</span>
                <span className="node-detail-value">{selectedNode.order}</span>
              </div>
              <div className="node-detail-item">
                <span className="node-detail-label">模式</span>
                <span className="node-detail-value">{selectedNode.mode}</span>
              </div>
            </div>

            {selectedNode.inputs && selectedNode.inputs.length > 0 && (
              <div className="node-detail-section">
                <div className="node-detail-section-title">输入 ({selectedNode.inputs.length})</div>
                {selectedNode.inputs.map((input, idx) => (
                  <div key={idx} className="node-detail-item">
                    <span className="node-detail-label">{input.name}</span>
                    <span className="node-detail-value">
                      {Array.isArray(input.type) ? input.type.join(' | ') : input.type}
                      {input.link != null && ' (已连接)'}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {selectedNode.outputs && selectedNode.outputs.length > 0 && (
              <div className="node-detail-section">
                <div className="node-detail-section-title">输出 ({selectedNode.outputs.length})</div>
                {selectedNode.outputs.map((output, idx) => (
                  <div key={idx} className="node-detail-item">
                    <span className="node-detail-label">{output.name}</span>
                    <span className="node-detail-value">
                      {Array.isArray(output.type) ? output.type.join(' | ') : output.type}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {selectedNode.widgets_values && (
              <div className="node-detail-section">
                <div className="node-detail-section-title">参数</div>
                {Array.isArray(selectedNode.widgets_values)
                  ? selectedNode.widgets_values.map((value, idx) => (
                      <div key={idx} className="node-detail-item">
                        <span className="node-detail-label">[{idx}]</span>
                        <span className="node-detail-value" title={String(value)}>
                          {typeof value === 'string'
                            ? value.length > 20
                              ? value.slice(0, 20) + '...'
                              : value
                            : JSON.stringify(value).slice(0, 30)}
                        </span>
                      </div>
                    ))
                  : Object.entries(selectedNode.widgets_values as Record<string, unknown>).map(
                      ([key, value]) => (
                        <div key={key} className="node-detail-item">
                          <span className="node-detail-label">{key}</span>
                          <span className="node-detail-value" title={String(value)}>
                            {typeof value === 'string'
                              ? value.length > 20
                                ? value.slice(0, 20) + '...'
                                : value
                              : JSON.stringify(value).slice(0, 30)}
                          </span>
                        </div>
                      )
                    )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
