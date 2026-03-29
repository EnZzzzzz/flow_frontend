/**
 * 顶部工具栏
 */
import { useWorkflowStore, useViewStore } from '../features/workflow-store';
import { downloadWorkflowFile } from '../domain/comfy';
import FileImport from './FileImport';
import './Toolbar.css';

interface ToolbarProps {
  onImportError?: (error: string) => void;
}

export default function Toolbar({ onImportError }: ToolbarProps) {
  const currentWorkflow = useWorkflowStore((state) => state.currentWorkflow);
  const workflows = useWorkflowStore((state) => state.workflows);
  const { showMinimap, showGrid, toggleMinimap, toggleGrid } = useViewStore();

  const handleExport = () => {
    if (currentWorkflow) {
      downloadWorkflowFile(currentWorkflow.workflow, `${currentWorkflow.name}.json`);
    }
  };

  return (
    <header className="toolbar">
      <div className="toolbar-left">
        <div className="toolbar-logo">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
            <path d="M10 6.5h4M6.5 10v4M17.5 10v4M10 17.5h4" strokeLinecap="round" />
          </svg>
          <span>Flow Viewer</span>
        </div>
        <div className="toolbar-divider" />
        <FileImport
          onImport={(result) => {
            if (!result.success && result.error) {
              onImportError?.(result.error);
            }
          }}
        />
        <button
          className="toolbar-button"
          onClick={handleExport}
          disabled={!currentWorkflow}
          title="导出当前工作流"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
          </svg>
          导出
        </button>
      </div>

      <div className="toolbar-center">
        {currentWorkflow && (
          <div className="toolbar-workflow-info">
            <span className="toolbar-workflow-name">{currentWorkflow.name}</span>
            <span className="toolbar-workflow-meta">
              {currentWorkflow.workflow.nodes.length} 节点 · {currentWorkflow.workflow.links.length} 连线
            </span>
          </div>
        )}
      </div>

      <div className="toolbar-right">
        <button
          className={`toolbar-button toggle ${showGrid ? 'active' : ''}`}
          onClick={toggleGrid}
          title="显示/隐藏网格"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M3 9h18M9 21V9" />
          </svg>
          网格
        </button>
        <button
          className={`toolbar-button toggle ${showMinimap ? 'active' : ''}`}
          onClick={toggleMinimap}
          title="显示/隐藏小地图"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <rect x="14" y="14" width="5" height="5" rx="1" />
          </svg>
          小地图
        </button>
        <div className="toolbar-divider" />
        <div className="toolbar-stats">
          <span>{workflows.length} 个工作流</span>
        </div>
      </div>
    </header>
  );
}
