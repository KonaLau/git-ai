"use client";

import {
  ChevronDown,
  FileCode2,
  GitBranch,
} from "lucide-react";
import { GameButton } from "@/components/game/game-button";
import { GithubMark } from "@/components/game/github-mark";

type GitHubRepoBarProps = {
  branch: string;
  activePath?: string;
  dirtyCount: number;
  onCommit: () => void;
};

export function GitHubRepoBar({
  branch,
  activePath,
  dirtyCount,
  onCommit,
}: GitHubRepoBarProps) {
  return (
    <div className="flex min-h-12 items-center gap-2.5 border-b border-[#dfe6d7] bg-white px-3 py-2">
      <GithubMark className="size-5 shrink-0 text-[#24292f]" />

      <div className="min-w-0 text-[11px] font-bold text-[#24292f]">
        <span className="text-[#0969da]">KonaLau</span>
        <span className="mx-1 text-[#8c8c8c]">/</span>
        <span>git-ai</span>
      </div>

      <span className="hidden items-center gap-1 rounded-md border border-[#dfe6d7] bg-[#f7faf3] px-2 py-1 text-[9px] font-bold text-[#4b4b4b] sm:inline-flex">
        <GitBranch className="size-3 text-[#3f7d12]" />
        {branch}
        <ChevronDown className="size-2.5 text-[#8c8c8c]" />
      </span>

      {activePath && (
        <span className="hidden min-w-0 items-center gap-1 text-[9px] font-semibold text-[#7a8f6c] md:flex">
          <FileCode2 className="size-3 shrink-0 text-[#1899d6]" />
          <span className="truncate">{activePath}</span>
        </span>
      )}

      <div className="ml-auto flex shrink-0 items-center gap-2">
        {dirtyCount > 0 && (
          <span className="hidden rounded-full border border-[#f0df9a] bg-[#fff8d9] px-2 py-1 text-[8px] font-extrabold text-[#8a6d00] sm:inline-flex">
            {dirtyCount} 个未提交更改
          </span>
        )}
        <GameButton
          type="button"
          onClick={onCommit}
          disabled={dirtyCount === 0}
          className="h-8 rounded-xl border-b-2 px-3 text-[10px]"
          title={
            dirtyCount === 0
              ? "先在 Monaco 中编辑文件"
              : "像 GitHub 一样提交更改"
          }
        >
          Commit changes
        </GameButton>
      </div>
    </div>
  );
}
