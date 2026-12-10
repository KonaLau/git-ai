"use client";

import { useMemo, useState } from "react";
import type { RefObject } from "react";
import {
  ArrowDown,
  ArrowUp,
  GitBranch,
  ListChecks,
} from "lucide-react";
import { GitHubCommitDialog } from "@/components/game/github-commit-dialog";
import { GitHubRepoBar } from "@/components/game/github-repo-bar";
import { VSCodeActivityBar } from "@/components/game/vscode-activity-bar";
import { VSCodeEditor } from "@/components/game/vscode-editor";
import { VSCodeExplorer } from "@/components/game/vscode-explorer";
import { VSCodeTerminal } from "@/components/game/vscode-terminal";
import type {
  TerminalLine,
  WorkspaceView,
} from "@/components/game/types";
import type {
  GameLevel,
  RepoSnapshot,
} from "@/lib/git-game";

type WorkspaceProps = {
  level: GameLevel;
  snapshot: RepoSnapshot;
  step: number;
  done: boolean;
  lines: TerminalLine[];
  terminalRef: RefObject<HTMLDivElement | null>;
  onCommand: (command: string) => void;
  onEditorCommit: (message: string, files: string[]) => void;
};

export function VSCodeWorkspace({
  level,
  snapshot,
  step,
  done,
  lines,
  terminalRef,
  onCommand,
  onEditorCommit,
}: WorkspaceProps) {
  const [view, setView] = useState<WorkspaceView>("explorer");
  const [activePath, setActivePath] = useState(
    () => level.files.find((file) => file.content)?.path ?? level.files[0]?.path,
  );
  const [dirtyPaths, setDirtyPaths] = useState<Set<string>>(() => new Set());
  const [commitOpen, setCommitOpen] = useState(false);

  const activeFile = useMemo(
    () =>
      level.files.find((file) => file.path === activePath) ?? level.files[0],
    [activePath, level.files],
  );
  const branch = snapshot.branch ?? level.branch;
  const changes = snapshot.working + snapshot.staged + dirtyPaths.size;
  const currentLabel = done
    ? "已完成"
    : (level.steps[step]?.label ?? "准备开始");
  const dirtyFiles = level.files
    .filter((file) => dirtyPaths.has(file.path))
    .map((file) => file.path);

  function handleEditorChange(path: string) {
    setDirtyPaths((current) => {
      if (current.has(path)) return current;
      const next = new Set(current);
      next.add(path);
      return next;
    });
  }

  function handleCommit(message: string) {
    onEditorCommit(message, dirtyFiles);
    setDirtyPaths(new Set());
    setCommitOpen(false);
  }

  return (
    <div className="overflow-hidden rounded-2xl border-[3px] border-[#dbe5d2] bg-white shadow-[0_7px_0_#e3e9dc]">
      <GitHubRepoBar
        branch={branch}
        activePath={activeFile?.path}
        dirtyCount={dirtyPaths.size}
        onCommit={() => setCommitOpen(true)}
      />

      <div className="flex items-center gap-2 border-b border-[#dfe6d7] bg-[#f7faf3] px-3 py-1.5 text-[9px] font-bold text-[#4b4b4b] md:hidden">
        <ListChecks className="size-3 text-duo-green-dark" />
        <span className="truncate">
          步骤 {Math.min(step + 1, level.steps.length)}/{level.steps.length} ·{" "}
          {currentLabel}
        </span>
        <span className="ml-auto shrink-0 font-mono text-[8px] text-[#7a8f6c]">
          W{snapshot.working} · S{snapshot.staged}
        </span>
      </div>

      <div className="flex h-[540px] md:h-[610px]">
        <VSCodeActivityBar
          view={view}
          changeCount={changes}
          onChange={setView}
        />

        <div className="hidden w-[182px] shrink-0 overflow-hidden border-r border-[#e2e8db] bg-[#fbfcf8] md:block">
          <VSCodeExplorer
            level={level}
            snapshot={snapshot}
            step={step}
            view={view}
            activePath={activeFile?.path}
            onOpen={setActivePath}
            dirtyPaths={dirtyPaths}
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <VSCodeEditor
            level={level}
            activeFile={activeFile}
            dirty={activeFile ? dirtyPaths.has(activeFile.path) : false}
            onChange={handleEditorChange}
          />
          <VSCodeTerminal
            lines={lines}
            terminalRef={terminalRef}
            branch={branch}
            head={snapshot.head}
            done={done}
            onCommand={onCommand}
          />
        </div>
      </div>

      <div className="flex h-6 items-center gap-3 bg-[#3f7d12] px-3 text-[9px] font-bold text-white">
        <span className="inline-flex items-center gap-1">
          <GitBranch className="size-3" />
          {branch}
        </span>
        <span className="inline-flex items-center gap-1">
          {snapshot.ahead > 0 && (
            <>
              <ArrowUp className="size-2.5" /> {snapshot.ahead}
            </>
          )}
          {(snapshot.behind ?? 0) > 0 && (
            <>
              <ArrowDown className="size-2.5" /> {snapshot.behind}
            </>
          )}
          {snapshot.ahead === 0 && (snapshot.behind ?? 0) === 0 && "已同步"}
        </span>
        <span className="truncate">
          {currentLabel} · {Math.min(step, level.steps.length)}/
          {level.steps.length}
        </span>
        {dirtyPaths.size > 0 && (
          <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[8px] font-bold">
            {dirtyPaths.size} 未提交
          </span>
        )}
        <span className="ml-auto hidden sm:inline">
          Git 2.47.1 · UTF-8 · LF
        </span>
      </div>

      {commitOpen && (
        <GitHubCommitDialog
          files={dirtyFiles}
          branch={branch}
          onClose={() => setCommitOpen(false)}
          onCommit={handleCommit}
        />
      )}
    </div>
  );
}
