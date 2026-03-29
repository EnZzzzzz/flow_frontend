/**
 * 工作流状态管理 (Zustand)
 */
import { create } from 'zustand';
import type { Workflow04, WorkflowRecord } from '../domain/comfy';

interface WorkflowState {
  // 当前工作流列表
  workflows: WorkflowRecord[];
  // 当前选中的工作流
  currentWorkflow: WorkflowRecord | null;
  // 画布状态
  selectedNodeId: string | null;
}

interface WorkflowActions {
  // 设置工作流列表
  setWorkflows: (workflows: WorkflowRecord[]) => void;
  // 添加工作流
  addWorkflow: (workflow: WorkflowRecord) => void;
  // 删除工作流
  removeWorkflow: (id: string) => void;
  // 设置当前工作流
  setCurrentWorkflow: (workflow: WorkflowRecord | null) => void;
  // 更新工作流
  updateWorkflow: (id: string, updates: Partial<WorkflowRecord>) => void;
  // 设置选中的节点
  setSelectedNodeId: (id: string | null) => void;
}

export const useWorkflowStore = create<WorkflowState & WorkflowActions>((set) => ({
  workflows: [],
  currentWorkflow: null,
  selectedNodeId: null,

  setWorkflows: (workflows) => set({ workflows }),

  addWorkflow: (workflow) =>
    set((state) => ({
      workflows: [...state.workflows, workflow],
    })),

  removeWorkflow: (id) =>
    set((state) => ({
      workflows: state.workflows.filter((w) => w.id !== id),
      currentWorkflow: state.currentWorkflow?.id === id ? null : state.currentWorkflow,
    })),

  setCurrentWorkflow: (workflow) =>
    set({
      currentWorkflow: workflow,
      selectedNodeId: null,
    }),

  updateWorkflow: (id, updates) =>
    set((state) => ({
      workflows: state.workflows.map((w) =>
        w.id === id ? { ...w, ...updates, updatedAt: new Date().toISOString() } : w
      ),
      currentWorkflow:
        state.currentWorkflow?.id === id
          ? { ...state.currentWorkflow, ...updates, updatedAt: new Date().toISOString() }
          : state.currentWorkflow,
    })),

  setSelectedNodeId: (id) => set({ selectedNodeId: id }),
}));

// 视图状态（UI相关，不持久化）
interface ViewState {
  showMinimap: boolean;
  showGrid: boolean;
}

interface ViewActions {
  toggleMinimap: () => void;
  toggleGrid: () => void;
  setShowMinimap: (show: boolean) => void;
  setShowGrid: (show: boolean) => void;
}

export const useViewStore = create<ViewState & ViewActions>((set) => ({
  showMinimap: true,
  showGrid: true,

  toggleMinimap: () => set((state) => ({ showMinimap: !state.showMinimap })),
  toggleGrid: () => set((state) => ({ showGrid: !state.showGrid })),
  setShowMinimap: (show) => set({ showMinimap: show }),
  setShowGrid: (show) => set({ showGrid: show }),
}));
