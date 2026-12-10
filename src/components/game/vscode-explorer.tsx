"use client";

import {
  ChevronDown,
  FileCode2,
  FileText,
  Folder,
  Image as ImageIcon,
} from "lucide-react";
import { QuestPanel } from "@/components/game/quest-panel";
import { RepoState } from "@/components/game/repo-state";
import type { WorkspaceView } from "@/components/game/types";
import type {
  GameLevel,
  RepoFile,
  RepoSnapshot,
} from "@/lib/git-game";
import { cn } from "@/lib/utils";

const statusTone: Record<RepoFile["status"], string> = {
  M: "text-[#b45309]",
  A: "text-[#15803d]",
  D: "text-[#b91c1c]",
  "?": "text-[#15803d]",
  ok: "text-[#7a8f6c]",
};

const statusText: Record<RepoFile["status"], string> = {
  M: "M",
  A: "A",
  D: "D",
  "?": "U",
  ok: "",
};

type ExplorerProps = {
  level: GameLevel;
  snapshot: RepoSnapshot;
  step: number;
  view: WorkspaceView;
  activePath?: string;
  onOpen: (path: string) => void;
  dirtyPaths?: Set<string>;
};

export function VSCodeExplorer({
  level,
  snapshot,
  step,
  view,
  activePath,
  onOpen,
  dirtyPaths,
}: ExplorerProps) {
  if (view === "scm") {
    return (
      <div className="flex h-full min-h-0 flex-col overflow-y-auto p-2.5">
        <p className="px-1 text-[10px] font-bold tracking-[0.14em] text-[#4b4b4b] uppercase">
          源代码管理
        </p>
        <p className="mt-1 px-1 text-[10px] font-semibold text-[#7a8f6c]">
          {level.chapter} · {snapshot.branch ?? level.branch}
        </p>

        <div className="mt-2">
          <RepoState level={level} snapshot={snapshot} />
        </div>

        <div className="mt-3 flex items-center justify-between px-1">
          <p className="text-[9px] font-bold tracking-[0.1em] text-[#7a8f6c] uppercase">
            更改
          </p>
          <span className="text-[9px] font-bold text-[#7a8f6c]">
            {snapshot.working + snapshot.staged + (dirtyPaths?.size ?? 0)}
          </span>
        </div>

        <div className="mt-1.5 space-y-0.5">
          {level.files.length === 0 ? (
            <p className="rounded-md border border-dashed border-[#dfe6d7] px-2.5 py-3 text-[10px] leading-4 text-[#7a7a7a]">
              工作区很干净，没有待处理的改动。
            </p>
          ) : (
            level.files.map((file) => (
              <FileRow
                key={file.path}
                file={file}
                active={file.path === activePath}
                dirty={dirtyPaths?.has(file.path)}
                onOpen={() => onOpen(file.path)}
                showFullPath
              />
            ))
          )}
        </div>

        <p className="mt-4 px-1 text-[9px] leading-4 text-[#8c8c8c]">
          点击文件可在编辑器中查看；命令结果会实时写进终端。
        </p>
      </div>
    );
  }

  if (view === "quest") {
    return (
      <div className="h-full overflow-y-auto p-2.5">
        <QuestPanel level={level} step={step} />
      </div>
    );
  }

  const groups = groupByFolder(level.files);

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto p-2">
      <p className="px-1 text-[10px] font-bold tracking-[0.14em] text-[#4b4b4b] uppercase">
        资源管理器
      </p>
      <p className="mt-1 px-1 text-[9px] font-semibold tracking-[0.08em] text-[#7a8f6c]">
        GIT-QUEST
      </p>

      <div className="mt-2 space-y-1">
        {groups.map(([folder, files]) => (
          <div key={folder}>
            <div className="flex items-center gap-1 px-1 py-0.5 text-[10px] font-bold text-[#4b4b4b]">
              <ChevronDown className="size-3" />
              <Folder className="size-3 text-[#d9a441]" />
              <span className="truncate">{folder}</span>
            </div>
            <div className="ml-3 space-y-0.5 border-l border-[#e2e8db] pl-1">
              {files.map((file) => (
                <FileRow
                  key={file.path}
                  file={file}
                  active={file.path === activePath}
                  dirty={dirtyPaths?.has(file.path)}
                  onOpen={() => onOpen(file.path)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {level.files.length === 0 && (
        <p className="mt-3 rounded-md border border-dashed border-[#dfe6d7] px-2.5 py-3 text-[10px] leading-4 text-[#7a7a7a]">
          这个关卡的工作区是干净的。
        </p>
      )}
    </div>
  );
}

function FileRow({
  file,
  active,
  dirty = false,
  onOpen,
  showFullPath = false,
}: {
  file: RepoFile;
  active: boolean;
  dirty?: boolean;
  onOpen: () => void;
  showFullPath?: boolean;
}) {
  const name = showFullPath
    ? file.path
    : file.path.slice(file.path.lastIndexOf("/") + 1);
  const status = dirty ? "M" : file.status;

  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "flex w-full items-center gap-1.5 rounded px-1.5 py-1 text-left transition-colors hover:bg-[#f1f6e9]",
        active && "bg-[#e8ffd6]",
      )}
    >
      <FileIcon path={file.path} className="size-3.5 shrink-0 text-[#1899d6]" />
      <span className="min-w-0 flex-1 truncate text-[10px] font-semibold text-[#4b4b4b]">
        {name}
      </span>
      <span
        className={cn(
          "font-mono text-[9px] font-bold",
          statusTone[status],
        )}
      >
        {statusText[status]}
      </span>
    </button>
  );
}

function FileIcon({
  path,
  className,
}: {
  path: string;
  className?: string;
}) {
  if (/\.(svg|png|jpg|jpeg|webp)$/i.test(path)) {
    return <ImageIcon className={className} />;
  }
  if (/\.(tsx|ts|jsx|js|mdx|xml|ps1|ini)$/i.test(path)) {
    return <FileCode2 className={className} />;
  }
  return <FileText className={className} />;
}

function groupByFolder(files: RepoFile[]) {
  const groups = new Map<string, RepoFile[]>();

  for (const file of files) {
    const index = file.path.lastIndexOf("/");
    const folder =
      index === -1 ? "git-quest" : file.path.slice(0, index);
    const bucket = groups.get(folder) ?? [];
    bucket.push(file);
    groups.set(folder, bucket);
  }

  return Array.from(groups.entries());
}
