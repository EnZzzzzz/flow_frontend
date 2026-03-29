/**
 * 主应用布局
 */
import { useState, useEffect, useRef } from 'react';
import Toolbar from '../components/Toolbar';
import WorkflowList from '../features/workflow-list/WorkflowList';
import WorkflowCanvas from '../features/workflow-canvas/WorkflowCanvas';
import { useWorkflowStore } from '../features/workflow-store';
import { sampleWorkflowRecord } from '../data/sampleWorkflow';
import './AppLayout.css';

export default function AppLayout() {
  const [error, setError] = useState<string | null>(null);
  const initialized = useRef(false);
  const addWorkflow = useWorkflowStore((state) => state.addWorkflow);
  const setCurrentWorkflow = useWorkflowStore((state) => state.setCurrentWorkflow);
  const workflows = useWorkflowStore((state) => state.workflows);

  // 加载示例数据（如果没有工作流）
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    if (workflows.length === 0) {
      addWorkflow(sampleWorkflowRecord);
      setCurrentWorkflow(sampleWorkflowRecord);
    }
  }, [workflows.length, addWorkflow, setCurrentWorkflow]);

  return (
    <div className="app-layout">
      <Toolbar onImportError={setError} />

      {error && (
        <div className="app-error-toast">
          <div className="app-error-content">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>{error}</span>
          </div>
          <button className="app-error-close" onClick={() => setError(null)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      <div className="app-main">
        <aside className="app-sidebar">
          <div className="app-sidebar-header">
            <h2>工作流列表</h2>
          </div>
          <div className="app-sidebar-content">
            <WorkflowList />
          </div>
        </aside>

        <main className="app-canvas-container">
          <WorkflowCanvas />
        </main>
      </div>
    </div>
  );
}
