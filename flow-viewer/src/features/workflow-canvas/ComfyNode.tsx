/**
 * ComfyUI 风格节点组件
 */
import { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { ComfyNodeData } from '../../domain/comfy/toReactFlow';

const ComfyNode = memo(function ComfyNode({ data, selected }: NodeProps<ComfyNodeData>) {
  const { comfyNode, inputs, outputs, widgets, collapsed } = data;

  // 根据节点类型选择颜色
  const getNodeColor = (type: string): string => {
    const lowerType = type.toLowerCase();
    if (lowerType.includes('load') || lowerType.includes('checkpoint')) return '#10b981';
    if (lowerType.includes('sample')) return '#8b5cf6';
    if (lowerType.includes('condition')) return '#ec4899';
    if (lowerType.includes('latent')) return '#06b6d4';
    if (lowerType.includes('image') || lowerType.includes('save')) return '#84cc16';
    if (lowerType.includes('text') || lowerType.includes('prompt')) return '#f59e0b';
    return '#6b7280';
  };

  const nodeColor = getNodeColor(comfyNode.type);

  return (
    <div
      className={`comfy-node ${selected ? 'selected' : ''} ${collapsed ? 'collapsed' : ''}`}
      style={{
        '--node-color': nodeColor,
      } as React.CSSProperties}
    >
      {/* 节点头部 */}
      <div className="comfy-node-header">
        <span className="comfy-node-type">{comfyNode.type}</span>
        <span className="comfy-node-id">#{comfyNode.id}</span>
      </div>

      {/* 节点主体 */}
      {!collapsed && (
        <div className="comfy-node-body">
          {/* 输入端口 */}
          {inputs.length > 0 && (
            <div className="comfy-node-section">
              <div className="comfy-node-section-title">输入</div>
              {inputs.map((input) => (
                <div key={input.index} className="comfy-node-port comfy-node-input">
                  <Handle
                    type="target"
                    position={Position.Left}
                    id={`input-${input.index}`}
                    className={input.connected ? 'connected' : ''}
                    style={{ top: 'auto', position: 'relative', transform: 'none' }}
                  />
                  <span className="comfy-node-port-name">{input.name}</span>
                  <span className="comfy-node-port-type">{input.type}</span>
                </div>
              ))}
            </div>
          )}

          {/* 输出端口 */}
          {outputs.length > 0 && (
            <div className="comfy-node-section">
              <div className="comfy-node-section-title">输出</div>
              {outputs.map((output) => (
                <div key={output.index} className="comfy-node-port comfy-node-output">
                  <span className="comfy-node-port-name">{output.name}</span>
                  <span className="comfy-node-port-type">{output.type}</span>
                  <Handle
                    type="source"
                    position={Position.Right}
                    id={`output-${output.index}`}
                    style={{ top: 'auto', position: 'relative', transform: 'none' }}
                  />
                </div>
              ))}
            </div>
          )}

          {/* 参数值 */}
          {widgets && !collapsed && (
            <div className="comfy-node-section">
              <div className="comfy-node-section-title">参数</div>
              <div className="comfy-node-widgets">
                {Array.isArray(widgets)
                  ? widgets.map((value, idx) => (
                      <div key={idx} className="comfy-node-widget">
                        <span className="comfy-node-widget-index">[{idx}]</span>
                        <span className="comfy-node-widget-value">
                          {typeof value === 'string' ? value : JSON.stringify(value)}
                        </span>
                      </div>
                    ))
                  : Object.entries(widgets).map(([key, value]) => (
                      <div key={key} className="comfy-node-widget">
                        <span className="comfy-node-widget-key">{key}:</span>
                        <span className="comfy-node-widget-value">
                          {typeof value === 'string' ? value : JSON.stringify(value)}
                        </span>
                      </div>
                    ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
});

export default ComfyNode;
