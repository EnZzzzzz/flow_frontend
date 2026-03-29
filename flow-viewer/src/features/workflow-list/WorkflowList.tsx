/**
 * 工作流列表组件
 */
import { useWorkflowStore } from '../workflow-store';
import { downloadWorkflowFile } from '../../domain/comfy';
import './WorkflowList.css';

export default function WorkflowList() {
  const workflows = useWorkflowStore((state) => state.workflows);
  const currentWorkflow = useWorkflowStore((state) => state.currentWorkflow);
  const setCurrentWorkflow = useWorkflowStore((state) => state.setCurrentWorkflow);
  const removeWorkflow = useWorkflowStore((state) => state.removeWorkflow);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleString('zh-CN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (workflows.length === 0) {
    return (
      <div className="workflow-list-empty">
        <svg
          className="workflow-list-empty-icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <div className="workflow-list-empty-text">暂无工作流</div>
        <div className="workflow-list-empty-hint">导入 JSON 文件开始</div>
      </div>
    );
  }

  return (
    <div className="workflow-list">
      {workflows.map((workflow) => {
        const isActive = currentWorkflow?.id === workflow.id;
        const nodeCount = workflow.workflow.nodes.length;
        const linkCount = workflow.workflow.links.length;

        return (
          <div
            key={workflow.id}
            className={`workflow-list-item ${isActive ? 'active' : ''}`}
            onClick={() => setCurrentWorkflow(workflow)}
          >
            <div className="workflow-list-item-header">
              <span className="workflow-list-item-name" title={workflow.name}>
                {workflow.name}
              </span>
              <button
                className="workflow-list-item-action"
                onClick={(e) => {
                  e.stopPropagation();
                  downloadWorkflowFile(workflow.workflow, `${workflow.name}.json`);
                }}
                title="下载 JSON"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
                </svg>
              </button>
              <button
                className="workflow-list-item-action delete"
                onClick={(e) => {
                  e.stopPropagation();
                  if (confirm(`确定要删除 "${workflow.name}" 吗？`)) {
                    removeWorkflow(workflow.id);
                  }
                }}
                title="删除"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>

            {workflow.description && (
              <div className="workflow-list-item-desc">{workflow.description}</div>
            )}

            <div className="workflow-list-item-meta">
              <span className="workflow-list-item-stats">
                {nodeCount} 节点 · {linkCount} 连线
              </span>
              <span className="workflow-list-item-date">
                {formatDate(workflow.updatedAt)}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
