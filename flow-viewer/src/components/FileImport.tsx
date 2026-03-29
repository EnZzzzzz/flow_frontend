/**
 * 文件导入组件
 */
import { useRef, useCallback } from 'react';
import {
  importWorkflowFromFile,
  parseWorkflow04,
  createWorkflowRecord,
  type ParseResult,
} from '../domain/comfy';
import { useWorkflowStore } from '../features/workflow-store';
import './FileImport.css';

interface FileImportProps {
  onImport?: (result: ParseResult) => void;
  children?: React.ReactNode;
}

export default function FileImport({ onImport, children }: FileImportProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const addWorkflow = useWorkflowStore((state) => state.addWorkflow);
  const setCurrentWorkflow = useWorkflowStore((state) => state.setCurrentWorkflow);

  const handleFileSelect = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      const result = await importWorkflowFromFile(file);

      if (result.success && result.data) {
        const record = createWorkflowRecord(result.data, {
          name: file.name.replace(/\.json$/i, ''),
        });
        addWorkflow(record);
        setCurrentWorkflow(record);
      }

      onImport?.(result);

      // 重置 input
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    },
    [addWorkflow, setCurrentWorkflow, onImport]
  );

  const handleClick = useCallback(() => {
    inputRef.current?.click();
  }, []);

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleFileSelect}
        className="file-import-input"
      />
      {children ? (
        <div onClick={handleClick} className="file-import-trigger">
          {children}
        </div>
      ) : (
        <button className="file-import-button" onClick={handleClick}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" />
          </svg>
          导入 JSON
        </button>
      )}
    </>
  );
}

/**
 * 从字符串导入（用于拖拽或粘贴）
 */
export function useStringImport() {
  const addWorkflow = useWorkflowStore((state) => state.addWorkflow);
  const setCurrentWorkflow = useWorkflowStore((state) => state.setCurrentWorkflow);

  const importFromString = useCallback(
    (jsonString: string, name?: string): ParseResult => {
      try {
        const json = JSON.parse(jsonString);
        const result = parseWorkflow04(json);

        if (result.success && result.data) {
          const record = createWorkflowRecord(result.data, {
            name: name || '导入的工作流',
          });
          addWorkflow(record);
          setCurrentWorkflow(record);
        }

        return result;
      } catch (err) {
        return {
          success: false,
          error: `JSON 解析失败: ${err instanceof Error ? err.message : '未知错误'}`,
        };
      }
    },
    [addWorkflow, setCurrentWorkflow]
  );

  return importFromString;
}
