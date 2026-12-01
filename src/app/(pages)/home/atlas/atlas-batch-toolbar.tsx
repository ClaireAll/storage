"use client";

import { useState } from "react";
import { NodeToolbar, Position } from "@xyflow/react";
import { Alert, Button, Modal, Segmented, Select, Tooltip } from "antd";
import { atlasBranchNodeIds, type AtlasBatchUpdate, type AtlasGraph } from "./atlas-model";

type Props = {
  graph: AtlasGraph;
  nodeIds: string[];
  visibleIds: Set<string>;
  disabled: boolean;
  onApply: (roots: string[], action: AtlasBatchUpdate, expected: AtlasGraph) => void;
  onDelete: (roots: string[]) => void;
  onClear: () => void;
  getContainer?: () => HTMLElement;
};

/** React Flow 负责多节点定位，批量编辑只生成一次本地草稿变更。 */
export function AtlasBatchToolbar({ graph, nodeIds, visibleIds, disabled, onApply, onDelete, onClear, getContainer }: Props) {
  const [dialog, setDialog] = useState<{ type: "category" | "tags"; roots: string[]; source: AtlasGraph } | null>(null);
  const [categoryId, setCategoryId] = useState<string>();
  const [tags, setTags] = useState<string[]>([]);
  const [tagMode, setTagMode] = useState<"add" | "remove">("add");
  const [error, setError] = useState("");
  if (!nodeIds.length && !dialog) return null;
  const affected = atlasBranchNodeIds(graph, nodeIds);
  const hiddenCount = [...affected].filter(id => !visibleIds.has(id)).length;
  const open = (type: "category" | "tags") => {
    if (disabled) return;
    setError("");
    setCategoryId(undefined);
    setTags([]);
    setTagMode("add");
    setDialog({ type, roots: [...nodeIds], source: graph });
  };
  const close = () => { setDialog(null); setError(""); };
  const apply = () => {
    if (!dialog || disabled) return;
    if (dialog.source !== graph) { setError("图谱已变化，请关闭后重新选择节点"); return; }
    if (dialog.type === "category" ? !categoryId : !tags.some(tag => tag.trim())) return;
    try {
      onApply(dialog.roots, dialog.type === "category"
        ? { type: "category", categoryId: categoryId! }
        : { type: "tags", mode: tagMode, tags }, dialog.source);
      close();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "操作失败，未修改图谱");
    }
  };
  return <>
    <NodeToolbar nodeId={nodeIds} isVisible={nodeIds.length > 0 && !disabled} position={Position.Top} offset={16}>
      <div role="toolbar" aria-label="节点批量操作" className="home-preview-panel nodrag nopan flex max-w-[calc(100vw-2rem)] flex-wrap items-center gap-2 rounded-lg border p-2 text-xs shadow-md">
        <Tooltip title="操作包含选中节点及沿有向连线可达的全部后代，包括共享和隐藏节点">
          <span className="px-1 tabular-nums">选中 {nodeIds.length} · 影响 {affected.size}{hiddenCount ? ` · 不可见 ${hiddenCount}` : ""}</span>
        </Tooltip>
        <Button aria-label="批量修改分类" size="small" disabled={disabled} onClick={() => open("category")}>改分类</Button>
        <Button aria-label="批量修改标签" size="small" disabled={disabled} onClick={() => open("tags")}>改标签</Button>
        <Button aria-label="批量删除节点及后代" size="small" danger disabled={disabled} onClick={() => onDelete(nodeIds)}>删除</Button>
        <Button aria-label="取消节点选择" size="small" type="text" disabled={disabled} onClick={onClear}>取消选择</Button>
      </div>
    </NodeToolbar>
    <Modal
      title={dialog?.type === "category" ? "批量修改分类" : "批量修改标签"}
      open={dialog !== null}
      destroyOnHidden
      getContainer={getContainer}
      okText="应用到草稿"
      cancelText="取消"
      onCancel={close}
      onOk={apply}
      okButtonProps={{ disabled: disabled || (dialog?.type === "category" ? !categoryId : !tags.some(tag => tag.trim())) }}
    >
      <div className="flex flex-col gap-4 py-2">
        <p className="m-0 text-pretty text-sm">包含选中节点及其全部后代，隐藏与共享节点也会修改。完成后仍需手动保存图谱。</p>
        {dialog?.type === "category" ? <div className="flex flex-col gap-2">
          <label htmlFor="atlas-batch-category" className="text-sm">目标分类</label>
          <Select id="atlas-batch-category" aria-label="目标分类" placeholder="选择已有分类" value={categoryId} disabled={disabled}
            options={graph.categories.map(category => ({ label: category.name, value: category.id }))}
            onChange={value => { setCategoryId(value); setError(""); }}
            getPopupContainer={trigger => trigger.parentElement ?? document.body}
          />
        </div> : <>
          <Segmented aria-label="标签操作方式" block options={[{ label: "添加标签", value: "add" }, { label: "移除标签", value: "remove" }]}
            value={tagMode} disabled={disabled} onChange={value => { setTagMode(value === "remove" ? "remove" : "add"); setError(""); }} />
          <div className="flex flex-col gap-2">
            <label htmlFor="atlas-batch-tags" className="text-sm">批量标签</label>
            <Select id="atlas-batch-tags" aria-label="批量标签" aria-describedby="atlas-batch-tags-help" mode="tags" value={tags} disabled={disabled}
              placeholder="输入标签后回车，可多选" tokenSeparators={[",", "，"]}
              options={[...new Set(graph.nodes.flatMap(node => node.tags))].map(tag => ({ label: tag, value: tag }))}
              onChange={value => { setTags(value); setError(""); }}
              getPopupContainer={trigger => trigger.parentElement ?? document.body}
            />
            <span id="atlas-batch-tags-help" className="text-xs text-(--atlas-text) opacity-70">仅添加或移除指定标签，其他标签保留；每个标签最多 100 个字符。</span>
          </div>
        </>}
        {error && <Alert type="error" showIcon title={error} role="alert" />}
      </div>
    </Modal>
  </>;
}
