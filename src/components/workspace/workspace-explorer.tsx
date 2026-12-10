"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  ChevronDown,
  ChevronRight,
  FilePlus2,
  Folder,
  FolderOpen,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { WorkspaceFileIcon } from "@/components/workspace/workspace-file-icon";
import type {
  WorkspaceChange,
  WorkspaceChangeStatus,
  WorkspaceTreeFile,
} from "@/lib/workspace-types";
import { cn } from "@/lib/utils";

type TreeNode = {
  name: string;
  path: string;
  type: "file" | "dir";
  children: TreeNode[];
};

const statusTone: Record<WorkspaceChangeStatus, string> = {
  M: "text-[#b45309]",
  A: "text-[#15803d]",
  D: "text-[#b91c1c]",
  U: "text-[#15803d]",
  R: "text-[#0969da]",
  C: "text-[#b91c1c]",
};

export function WorkspaceExplorer({
  files,
  changes,
  activePath,
  repoName,
  onOpen,
  onNew,
  onRefresh,
  onDelete,
}: {
  files: WorkspaceTreeFile[];
  changes: WorkspaceChange[];
  activePath?: string;
  repoName: string;
  onOpen: (path: string) => void;
  onNew: () => void;
  onRefresh: () => void;
  onDelete: (path: string) => void;
}) {
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const tree = useMemo(() => buildTree(files), [files]);
  const changeMap = useMemo(() => {
    const map = new Map<string, WorkspaceChangeStatus>();
    for (const change of changes) {
      map.set(change.path, change.status);
    }
    return map;
  }, [changes]);

  function toggle(path: string) {
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#fbfcf8]">
      <div className="border-b border-[#e2e8db] px-3 py-2.5">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-extrabold tracking-[0.1em] text-ink uppercase">
            资源管理器
          </p>
          <div className="flex items-center gap-0.5">
            <IconButton label="新建文件" onClick={onNew}>
              <FilePlus2 className="size-3.5" />
            </IconButton>
            <IconButton label="刷新文件列表" onClick={onRefresh}>
              <RefreshCw className="size-3.5" />
            </IconButton>
          </div>
        </div>
        <p className="mt-1.5 truncate text-[9px] font-bold tracking-[0.08em] text-[#7a8f6c] uppercase">
          {repoName}
        </p>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto py-1">
        {tree.children.length === 0 ? (
          <p className="px-3 py-4 text-[11px] font-semibold text-ink-soft">
            工作区还没有文件。
          </p>
        ) : (
          tree.children.map((node) => (
            <TreeBranch
              key={node.path}
              node={node}
              depth={0}
              activePath={activePath}
              changeMap={changeMap}
              collapsed={collapsed}
              onToggle={toggle}
              onOpen={onOpen}
              onDelete={onDelete}
            />
          ))
        )}
      </div>

      <div className="border-t border-[#e2e8db] px-3 py-1.5 text-[9px] font-semibold text-[#8c9a83]">
        {files.length} 个文件 · 变更会显示在源代码管理
      </div>
    </div>
  );
}

function TreeBranch({
  node,
  depth,
  activePath,
  changeMap,
  collapsed,
  onToggle,
  onOpen,
  onDelete,
}: {
  node: TreeNode;
  depth: number;
  activePath?: string;
  changeMap: Map<string, WorkspaceChangeStatus>;
  collapsed: Set<string>;
  onToggle: (path: string) => void;
  onOpen: (path: string) => void;
  onDelete: (path: string) => void;
}) {
  if (node.type === "file") {
    return (
      <FileRow
        path={node.path}
        depth={depth}
        active={node.path === activePath}
        status={changeMap.get(node.path)}
        onOpen={onOpen}
        onDelete={onDelete}
      />
    );
  }

  const isCollapsed = collapsed.has(node.path);

  return (
    <div>
      <button
        type="button"
        onClick={() => onToggle(node.path)}
        className="flex w-full items-center gap-1 py-1.5 pr-2 text-left text-[11.5px] font-bold text-ink hover:bg-[#eef4e7]"
        style={{ paddingLeft: 6 + depth * 12 }}
      >
        {isCollapsed ? (
          <ChevronRight className="size-3 shrink-0 text-[#7a8f6c]" />
        ) : (
          <ChevronDown className="size-3 shrink-0 text-[#7a8f6c]" />
        )}
        {isCollapsed ? (
          <Folder className="size-3.5 shrink-0 text-[#d9a441]" />
        ) : (
          <FolderOpen className="size-3.5 shrink-0 text-[#d9a441]" />
        )}
        <span className="truncate">{node.name}</span>
      </button>
      {!isCollapsed &&
        node.children.map((child) => (
          <TreeBranch
            key={child.path}
            node={child}
            depth={depth + 1}
            activePath={activePath}
            changeMap={changeMap}
            collapsed={collapsed}
            onToggle={onToggle}
            onOpen={onOpen}
            onDelete={onDelete}
          />
        ))}
    </div>
  );
}

function FileRow({
  path,
  depth,
  active,
  status,
  onOpen,
  onDelete,
}: {
  path: string;
  depth: number;
  active: boolean;
  status?: WorkspaceChangeStatus;
  onOpen: (path: string) => void;
  onDelete: (path: string) => void;
}) {
  const name = path.slice(path.lastIndexOf("/") + 1);

  return (
    <div
      className={cn(
        "group flex min-h-[26px] items-center pr-1 hover:bg-[#eef4e7]",
        active && "bg-[#e8ffd6] hover:bg-[#e8ffd6]",
      )}
    >
      <button
        type="button"
        onClick={() => onOpen(path)}
        title={path}
        className="flex min-w-0 flex-1 items-center gap-1.5 py-1 text-left"
        style={{ paddingLeft: 8 + depth * 12 }}
      >
        <WorkspaceFileIcon path={path} />
        <span
          className={cn(
            "min-w-0 flex-1 truncate text-[11.5px] leading-4 font-semibold",
            status ? "text-ink" : "text-[#5f5f5f]",
          )}
        >
          {name}
        </span>
        {status && (
          <span
            className={cn(
              "shrink-0 font-mono text-[10px] font-extrabold",
              statusTone[status],
            )}
          >
            {status}
          </span>
        )}
      </button>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onDelete(path);
        }}
        aria-label={`删除 ${name}`}
        className="mr-0.5 flex size-5 shrink-0 items-center justify-center rounded text-[#8c9a83] opacity-0 hover:bg-[#ffe9e9] hover:text-[#b91c1c] group-hover:opacity-100"
      >
        <Trash2 className="size-3" />
      </button>
    </div>
  );
}

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex size-6 items-center justify-center rounded text-[#7a8f6c] hover:bg-[#e8eee1] hover:text-ink"
    >
      {children}
    </button>
  );
}

function buildTree(files: WorkspaceTreeFile[]): TreeNode {
  const root: TreeNode = { name: "", path: "", type: "dir", children: [] };

  for (const file of files) {
    const parts = file.path.split("/");
    let current = root;

    parts.forEach((part, index) => {
      const isFile = index === parts.length - 1;
      const nextPath = parts.slice(0, index + 1).join("/");
      let node = current.children.find(
        (child) =>
          child.name === part && child.type === (isFile ? "file" : "dir"),
      );

      if (!node) {
        node = {
          name: part,
          path: nextPath,
          type: isFile ? "file" : "dir",
          children: [],
        };
        current.children.push(node);
      }

      if (!isFile) current = node;
    });
  }

  sortTree(root);
  return root;
}

function sortTree(node: TreeNode) {
  node.children.sort((a, b) => {
    if (a.type !== b.type) return a.type === "dir" ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  for (const child of node.children) {
    if (child.type === "dir") sortTree(child);
  }
}
