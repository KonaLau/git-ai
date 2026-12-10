"use client";

import { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  FileCode2,
  FileJson,
  FileText,
  FileImage,
  Folder,
  FolderOpen,
  Search,
} from "lucide-react";
import type { RepoEntry } from "@/lib/github-types";
import { cn } from "@/lib/utils";

type TreeNode = {
  name: string;
  path: string;
  type: "file" | "dir";
  sha?: string;
  size?: number;
  children: TreeNode[];
};

type RepoFileTreeProps = {
  files: RepoEntry[];
  activePath?: string;
  dirtyPath?: string;
  newPaths: Set<string>;
  onOpen: (path: string) => void;
};

export function RepoFileTree({
  files,
  activePath,
  dirtyPath,
  newPaths,
  onOpen,
}: RepoFileTreeProps) {
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const tree = useMemo(() => buildTree(files), [files]);
  const matches = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return null;
    return files.filter((file) => file.path.toLowerCase().includes(keyword));
  }, [files, query]);

  function toggle(path: string) {
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <div className="border-b border-[#d0d7de] bg-[#f6f8fa] px-3 py-2">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-bold text-[#24292f]">Files</p>
          <span className="text-[9px] font-semibold text-[#57606a]">
            {files.length}
          </span>
        </div>
        <label className="mt-2 flex items-center gap-1.5 rounded-md border border-[#d0d7de] bg-white px-2 py-1.5 focus-within:border-[#0969da]">
          <Search className="size-3 shrink-0 text-[#57606a]" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Go to file…"
            aria-label="搜索文件"
            className="min-w-0 flex-1 bg-transparent text-[10px] font-medium text-[#24292f] outline-none placeholder:text-[#8c959f]"
          />
        </label>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto py-1">
        {matches ? (
          matches.length > 0 ? (
            matches.map((file) => (
              <RepoFileRow
                key={file.path}
                path={file.path}
                depth={0}
                active={file.path === activePath}
                dirty={file.path === dirtyPath}
                isNew={newPaths.has(file.path)}
                onOpen={onOpen}
                showFullPath
              />
            ))
          ) : (
            <p className="px-3 py-4 text-[10px] text-[#57606a]">
              没有匹配的文件。
            </p>
          )
        ) : tree.children.length === 0 ? (
          <p className="px-3 py-4 text-[10px] text-[#57606a]">仓库还是空的。</p>
        ) : (
          tree.children.map((node) => (
            <TreeBranch
              key={node.path}
              node={node}
              depth={0}
              activePath={activePath}
              dirtyPath={dirtyPath}
              newPaths={newPaths}
              collapsed={collapsed}
              onToggle={toggle}
              onOpen={onOpen}
            />
          ))
        )}
      </div>
    </div>
  );
}

function TreeBranch({
  node,
  depth,
  activePath,
  dirtyPath,
  newPaths,
  collapsed,
  onToggle,
  onOpen,
}: {
  node: TreeNode;
  depth: number;
  activePath?: string;
  dirtyPath?: string;
  newPaths: Set<string>;
  collapsed: Set<string>;
  onToggle: (path: string) => void;
  onOpen: (path: string) => void;
}) {
  if (node.type === "file") {
    return (
      <RepoFileRow
        path={node.path}
        depth={depth}
        active={node.path === activePath}
        dirty={node.path === dirtyPath}
        isNew={newPaths.has(node.path)}
        onOpen={onOpen}
      />
    );
  }

  const isCollapsed = collapsed.has(node.path);

  return (
    <div>
      <button
        type="button"
        onClick={() => onToggle(node.path)}
        className="flex w-full items-center gap-1.5 py-1 pr-2 text-left text-[10px] font-semibold text-[#24292f] hover:bg-[#f6f8fa]"
        style={{ paddingLeft: 8 + depth * 12 }}
      >
        {isCollapsed ? (
          <ChevronRight className="size-3 shrink-0 text-[#57606a]" />
        ) : (
          <ChevronDown className="size-3 shrink-0 text-[#57606a]" />
        )}
        {isCollapsed ? (
          <Folder className="size-3.5 shrink-0 text-[#54aeff]" />
        ) : (
          <FolderOpen className="size-3.5 shrink-0 text-[#54aeff]" />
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
            dirtyPath={dirtyPath}
            newPaths={newPaths}
            collapsed={collapsed}
            onToggle={onToggle}
            onOpen={onOpen}
          />
        ))}
    </div>
  );
}

function RepoFileRow({
  path,
  depth,
  active,
  dirty,
  isNew,
  onOpen,
  showFullPath = false,
}: {
  path: string;
  depth: number;
  active: boolean;
  dirty: boolean;
  isNew: boolean;
  onOpen: (path: string) => void;
  showFullPath?: boolean;
}) {
  const name = showFullPath ? path : path.slice(path.lastIndexOf("/") + 1);

  return (
    <button
      type="button"
      onClick={() => onOpen(path)}
      className={cn(
        "flex w-full items-center gap-1.5 py-1 pr-2 text-left hover:bg-[#f6f8fa]",
        active && "bg-[#ddf4ff] hover:bg-[#ddf4ff]",
      )}
      style={{ paddingLeft: 8 + depth * 12 }}
      title={path}
    >
      <FileIcon path={path} />
      <span
        className={cn(
          "min-w-0 flex-1 truncate text-[10px] font-medium",
          active ? "text-[#0969da]" : "text-[#24292f]",
        )}
      >
        {name}
      </span>
      {isNew && (
        <span className="rounded-full bg-[#dafbe1] px-1 text-[7px] font-extrabold text-[#1a7f37]">
          A
        </span>
      )}
      {dirty && (
        <span className="size-1.5 shrink-0 rounded-full bg-[#d4a72c]" />
      )}
    </button>
  );
}

function FileIcon({ path }: { path: string }) {
  const extension = path.split(".").pop()?.toLowerCase();
  const className = "size-3.5 shrink-0 text-[#57606a]";

  if (extension === "json") return <FileJson className={className} />;
  if (
    ["png", "jpg", "jpeg", "gif", "webp", "svg", "ico"].includes(
      extension ?? "",
    )
  ) {
    return <FileImage className={className} />;
  }
  if (
    ["ts", "tsx", "js", "jsx", "css", "html", "md", "mdx", "xml"].includes(
      extension ?? "",
    )
  ) {
    return <FileCode2 className={className} />;
  }
  return <FileText className={className} />;
}

function buildTree(files: RepoEntry[]) {
  const root: TreeNode = {
    name: "",
    path: "",
    type: "dir",
    children: [],
  };

  for (const file of files) {
    const parts = file.path.split("/");
    let current = root;

    parts.forEach((part, index) => {
      const isFile = index === parts.length - 1;
      const path = parts.slice(0, index + 1).join("/");
      let node = current.children.find(
        (child) => child.name === part && child.type === (isFile ? "file" : "dir"),
      );

      if (!node) {
        node = {
          name: part,
          path,
          type: isFile ? "file" : "dir",
          sha: isFile ? file.sha : undefined,
          size: isFile ? file.size : undefined,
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
