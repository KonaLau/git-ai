"use client";

import { useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  GitBranch,
  Minus,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Undo2,
} from "lucide-react";
import { WorkspaceFileIcon } from "@/components/workspace/workspace-file-icon";
import type {
  WorkspaceChange,
  WorkspaceChangeStatus,
  WorkspaceStatus,
} from "@/lib/workspace-types";
import { cn } from "@/lib/utils";

const statusTone: Record<WorkspaceChangeStatus, string> = {
  M: "text-[#b45309]",
  A: "text-[#15803d]",
  D: "text-[#b91c1c]",
  U: "text-[#15803d]",
  R: "text-[#0969da]",
  C: "text-[#b91c1c]",
};

type WorkspaceScmProps = {
  status: WorkspaceStatus | null;
  branches: string[];
  busy: boolean;
  commitMessage: string;
  onCommitMessageChange: (value: string) => void;
  onCommit: (stageAll: boolean) => void;
  onStageAll: () => void;
  onUnstageAll: () => void;
  onStage: (path: string) => void;
  onUnstage: (path: string) => void;
  onDiscard: (path: string) => void;
  onDelete: (path: string) => void;
  onOpen: (path: string) => void;
  onRefresh: () => void;
  onPush: () => void;
  onPull: () => void;
  onCheckout: (branch: string) => void;
  onOpenTerminal: () => void;
};

export function WorkspaceScm({
  status,
  branches,
  busy,
  commitMessage,
  onCommitMessageChange,
  onCommit,
  onStageAll,
  onUnstageAll,
  onStage,
  onUnstage,
  onDiscard,
  onDelete,
  onOpen,
  onRefresh,
  onPush,
  onPull,
  onCheckout,
  onOpenTerminal,
}: WorkspaceScmProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const staged = status?.files.filter((file) => file.staged) ?? [];
  const working = status?.files.filter((file) => file.working) ?? [];
  const canCommit = Boolean(commitMessage.trim()) && !busy && (staged.length > 0 || working.length > 0);

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#fbfcf8]">
      <div className="flex items-center justify-between border-b border-[#e2e8db] px-3 py-2.5">
        <p className="text-[11px] font-extrabold tracking-[0.1em] text-ink uppercase">
          源代码管理
        </p>
        <button
          type="button"
          onClick={onRefresh}
          aria-label="刷新源代码管理"
          title="刷新"
          className="flex size-6 items-center justify-center rounded text-[#7a8f6c] hover:bg-[#e8eee1] hover:text-ink"
        >
          <RefreshCw className={cn("size-3.5", busy && "animate-spin")} />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="border-b border-[#e2e8db] px-3 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <label className="relative inline-flex h-8 items-center gap-1.5 rounded-md border border-[#dfe6d7] bg-white pl-2 pr-5 text-[10px] font-bold text-ink">
              <GitBranch className="size-3 text-duo-green-dark" />
              <select
                value={status?.branch ?? ""}
                onChange={(event) => onCheckout(event.target.value)}
                disabled={busy || branches.length === 0}
                aria-label="切换分支"
                className="max-w-36 appearance-none bg-transparent pr-0.5 outline-none"
              >
                {branches.length === 0 ? (
                  <option value={status?.branch ?? ""}>
                    {status?.branch ?? "main"}
                  </option>
                ) : (
                  branches.map((branch) => (
                    <option key={branch} value={branch}>
                      {branch}
                    </option>
                  ))
                )}
              </select>
              <ChevronDown className="pointer-events-none absolute right-1 size-2.5 text-[#7a8f6c]" />
            </label>

            {(status?.ahead ?? 0) > 0 && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-[#e8ffd6] px-1.5 py-0.5 text-[8px] font-extrabold text-[#3f7d12]">
                <ArrowUp className="size-2.5" />
                {status?.ahead}
              </span>
            )}
            {(status?.behind ?? 0) > 0 && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-[#e4f4ff] px-1.5 py-0.5 text-[8px] font-extrabold text-[#0b6ea8]">
                <ArrowDown className="size-2.5" />
                {status?.behind}
              </span>
            )}

            <div className="ml-auto flex items-center gap-1">
              {(status?.behind ?? 0) > 0 && (
                <SmallAction label="拉取远程更新" onClick={onPull} disabled={busy}>
                  <ArrowDown className="size-3" />
                </SmallAction>
              )}
              {(status?.ahead ?? 0) > 0 && (
                <SmallAction label="推送提交" onClick={onPush} disabled={busy}>
                  <ArrowUp className="size-3" />
                </SmallAction>
              )}
            </div>
          </div>

          <p className="mt-1.5 truncate text-[9px] font-semibold text-[#7a8f6c]">
            {status?.remote
              ? `origin · ${status.remote}`
              : "未关联远程仓库"}
          </p>
          {!status?.remote && (
            <button
              type="button"
              onClick={onOpenTerminal}
              className="mt-1 text-left text-[9px] font-bold text-[#0969da] underline"
            >
              在终端运行 git remote add origin &lt;url&gt;
            </button>
          )}
        </div>

        <div className="border-b border-[#e2e8db] px-3 py-2.5">
          <label className="block">
            <span className="flex items-center gap-1 text-[9px] font-extrabold tracking-[0.1em] text-[#7a8f6c] uppercase">
              <Sparkles className="size-2.5" />
              提交信息
            </span>
            <textarea
              value={commitMessage}
              onChange={(event) => onCommitMessageChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                  event.preventDefault();
                  if (canCommit) onCommit(staged.length === 0);
                }
              }}
              rows={2}
              placeholder="例如：feat: 添加 Git 工作区"
              aria-label="提交信息"
              className="mt-1 w-full resize-none rounded-lg border-2 border-[#dfe6d7] bg-white px-2.5 py-2 text-[11px] font-semibold text-ink outline-none placeholder:text-[#a8b3a0] focus:border-duo-green"
            />
          </label>

          <div className="relative mt-1.5 flex">
            <button
              type="button"
              onClick={() => onCommit(staged.length === 0)}
              disabled={!canCommit}
              className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-l-lg border-b-4 border-duo-green-dark bg-duo-green px-2 text-[10.5px] font-extrabold tracking-wide text-white transition-colors hover:bg-[#61dd0a] disabled:cursor-not-allowed disabled:border-[#cfd8c8] disabled:bg-[#dce5d4] disabled:text-[#8c9a83]"
            >
              <Check className="size-3" />
              {staged.length > 0
                ? `提交 (${staged.length})`
                : working.length > 0
                  ? "全部暂存并提交"
                  : "提交"}
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              disabled={!canCommit}
              aria-label="更多提交选项"
              className="flex h-9 w-7 items-center justify-center rounded-r-lg border-b-4 border-duo-green-dark bg-duo-green text-white hover:bg-[#61dd0a] disabled:cursor-not-allowed disabled:border-[#cfd8c8] disabled:bg-[#dce5d4]"
            >
              <ChevronDown className="size-3" />
            </button>

            {menuOpen && (
              <>
                <button
                  type="button"
                  aria-label="关闭提交菜单"
                  onClick={() => setMenuOpen(false)}
                  className="fixed inset-0 z-20 cursor-default"
                />
                <div className="absolute top-full right-0 z-30 mt-1 w-44 rounded-lg border border-line bg-white p-1 shadow-[0_12px_30px_-12px_rgba(0,0,0,0.35)]">
                  <MenuItem
                    disabled={staged.length === 0 || !commitMessage.trim()}
                    onClick={() => {
                      setMenuOpen(false);
                      onCommit(false);
                    }}
                  >
                    提交已暂存 ({staged.length})
                  </MenuItem>
                  <MenuItem
                    disabled={working.length === 0 || !commitMessage.trim()}
                    onClick={() => {
                      setMenuOpen(false);
                      onCommit(true);
                    }}
                  >
                    暂存全部并提交
                  </MenuItem>
                </div>
              </>
            )}
          </div>
          <p className="mt-1.5 text-[7.5px] font-semibold text-[#8c9a83]">
            Ctrl+Enter 提交 · 只提交暂存区内容
          </p>
        </div>

        {staged.length > 0 && (
          <ChangeGroup
            title="已暂存的更改"
            items={staged}
            mode="staged"
            onOpen={onOpen}
            onStage={onStage}
            onUnstage={onUnstage}
            onDiscard={onDiscard}
            onDelete={onDelete}
            onGroupAction={onUnstageAll}
            groupActionLabel="全部取消暂存"
            groupActionIcon={<Minus className="size-3" />}
          />
        )}

        <ChangeGroup
          title="更改"
          items={working}
          mode="working"
          onOpen={onOpen}
          onStage={onStage}
          onUnstage={onUnstage}
          onDiscard={onDiscard}
          onDelete={onDelete}
          onGroupAction={onStageAll}
          groupActionLabel="全部暂存"
          groupActionIcon={<Plus className="size-3" />}
        />

        {status?.clean && (
          <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
            <span className="flex size-9 items-center justify-center rounded-full bg-[#e8ffd6] text-duo-green-dark">
              <Check className="size-4" />
            </span>
            <p className="text-[10px] font-extrabold text-ink">
              工作区没有更改
            </p>
            <p className="text-[9px] font-semibold text-[#8c9a83]">
              修改文件后会自动出现在这里。
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function ChangeGroup({
  title,
  items,
  mode,
  onOpen,
  onStage,
  onUnstage,
  onDiscard,
  onDelete,
  onGroupAction,
  groupActionLabel,
  groupActionIcon,
}: {
  title: string;
  items: WorkspaceChange[];
  mode: "staged" | "working";
  onOpen: (path: string) => void;
  onStage: (path: string) => void;
  onUnstage: (path: string) => void;
  onDiscard: (path: string) => void;
  onDelete: (path: string) => void;
  onGroupAction: () => void;
  groupActionLabel: string;
  groupActionIcon: ReactNode;
}) {
  if (items.length === 0) return null;

  return (
    <div className="border-b border-[#e2e8db] py-1.5">
      <div className="flex items-center gap-1 px-2.5 py-1.5">
        <ChevronDown className="size-3 text-[#7a8f6c]" />
        <p className="text-[9px] font-extrabold tracking-[0.08em] text-ink uppercase">
          {title}
        </p>
        <span className="min-w-4 rounded-full bg-[#e8eee1] px-1.5 text-center text-[8px] leading-4 font-extrabold text-[#5f6b58]">
          {items.length}
        </span>
        <button
          type="button"
          onClick={onGroupAction}
          aria-label={groupActionLabel}
          title={groupActionLabel}
          className="ml-auto flex size-5 items-center justify-center rounded text-[#7a8f6c] hover:bg-[#e8eee1] hover:text-ink"
        >
          {groupActionIcon}
        </button>
      </div>

      {items.map((file) => (
        <ScmRow
          key={`${mode}-${file.path}`}
          file={file}
          mode={mode}
          onOpen={onOpen}
          onStage={onStage}
          onUnstage={onUnstage}
          onDiscard={onDiscard}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}

function ScmRow({
  file,
  mode,
  onOpen,
  onStage,
  onUnstage,
  onDiscard,
  onDelete,
}: {
  file: WorkspaceChange;
  mode: "staged" | "working";
  onOpen: (path: string) => void;
  onStage: (path: string) => void;
  onUnstage: (path: string) => void;
  onDiscard: (path: string) => void;
  onDelete: (path: string) => void;
}) {
  const separator = file.path.lastIndexOf("/");
  const name = separator === -1 ? file.path : file.path.slice(separator + 1);
  const directory = separator === -1 ? "" : file.path.slice(0, separator);

  return (
    <div className="group flex min-h-[26px] items-center gap-1 px-2.5 hover:bg-[#eef4e7]">
      <button
        type="button"
        onClick={() => onOpen(file.path)}
        title={file.path}
        className="flex min-w-0 flex-1 items-center gap-1.5 py-1 text-left"
      >
        <WorkspaceFileIcon path={file.path} />
        <span className="max-w-[52%] shrink-0 truncate text-[11.5px] leading-4 font-semibold text-ink">
          {name}
        </span>
        {directory && (
          <span className="hidden min-w-0 flex-1 truncate text-[9.5px] font-medium text-[#8c9a83] sm:inline">
            {directory}
          </span>
        )}
      </button>

      <div className="flex w-[54px] shrink-0 items-center justify-end gap-0.5 opacity-0 group-hover:opacity-100">
        {mode === "staged" ? (
          <RowAction
            label="取消暂存"
            onClick={() => onUnstage(file.path)}
          >
            <Minus className="size-3" />
          </RowAction>
        ) : (
          <>
            <RowAction label="暂存" onClick={() => onStage(file.path)}>
              <Plus className="size-3" />
            </RowAction>
            <RowAction label="放弃更改" onClick={() => onDiscard(file.path)}>
              <Undo2 className="size-3" />
            </RowAction>
            <RowAction label="删除文件" onClick={() => onDelete(file.path)}>
              <Trash2 className="size-3" />
            </RowAction>
          </>
        )}
      </div>

      <span
        className={cn(
          "w-3 shrink-0 text-right font-mono text-[9px] font-extrabold",
          statusTone[file.status],
        )}
      >
        {file.status}
      </span>
    </div>
  );
}

function RowAction({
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
      className="flex size-5 items-center justify-center rounded text-[#7a8f6c] hover:bg-[#e2e8db] hover:text-ink"
    >
      {children}
    </button>
  );
}

function SmallAction({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className="flex size-6 items-center justify-center rounded-md border border-[#dfe6d7] bg-white text-[#3f7d12] hover:bg-[#f1f6e9] disabled:opacity-40"
    >
      {children}
    </button>
  );
}

function MenuItem({
  disabled,
  onClick,
  children,
}: {
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="block w-full rounded px-2 py-1.5 text-left text-[9px] font-semibold text-ink hover:bg-[#f1f6e9] disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  );
}
