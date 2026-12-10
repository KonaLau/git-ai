"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ChevronDown,
  FilePlus2,
  GitBranch,
  LogOut,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { GithubMark } from "@/components/game/github-mark";
import type { GitHubUser } from "@/lib/github-types";
import { cn } from "@/lib/utils";

type RepoToolbarProps = {
  repoName: string;
  repoUrl?: string;
  isPrivate?: boolean;
  branch: string;
  branches: string[];
  filePath?: string;
  dirty: boolean;
  connected: boolean;
  busy: boolean;
  user?: GitHubUser;
  source?: "env" | "cookie" | null;
  onBranchChange: (branch: string) => void;
  onNew: () => void;
  onDelete: () => void;
  onCommit: () => void;
  onConnect: () => void;
  onDisconnect: () => void;
};

export function RepoToolbar({
  repoName,
  repoUrl,
  isPrivate,
  branch,
  branches,
  filePath,
  dirty,
  connected,
  busy,
  user,
  source,
  onBranchChange,
  onNew,
  onDelete,
  onCommit,
  onConnect,
  onDisconnect,
}: RepoToolbarProps) {
  return (
    <>
      <header className="bg-[#24292f] text-white">
        <div className="mx-auto flex max-w-[100rem] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5">
          <Link
            href="/"
            title="返回 Git Quest"
            className="flex size-8 items-center justify-center rounded-md border border-white/20 text-white/80 transition-colors hover:border-white/40 hover:text-white"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <GithubMark className="size-7 text-white" />
          <div className="flex min-w-0 items-center gap-1.5 text-[13px]">
            <a
              href={repoUrl}
              target="_blank"
              rel="noreferrer"
              className="truncate font-semibold text-white hover:underline"
            >
              {repoName}
            </a>
            <span className="rounded-full border border-white/25 px-2 py-0.5 text-[8px] font-bold text-white/75">
              {isPrivate ? "Private" : "Public"}
            </span>
          </div>

          <nav className="ml-2 hidden items-center gap-4 text-[11px] font-semibold text-white/60 lg:flex">
            <span className="border-b-2 border-[#fd8c73] pb-1.5 text-white">
              Code
            </span>
            <span>Issues</span>
            <span>Pull requests</span>
            <span>Actions</span>
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {connected ? (
              <>
                <span className="hidden items-center gap-1.5 text-[10px] font-semibold text-white/80 sm:inline-flex">
                  {source === "env" ? (
                    <ShieldCheck className="size-3.5 text-[#3fb950]" />
                  ) : (
                    <span className="flex size-5 items-center justify-center rounded-full bg-[#1f883d] text-[8px] font-black text-white uppercase">
                      {user?.login.slice(0, 1) ?? "U"}
                    </span>
                  )}
                  {user?.login ?? "server token"}
                </span>
                {source === "cookie" && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onDisconnect}
                    className="h-7 rounded-md px-2 text-[10px] text-white/70 hover:bg-white/10 hover:text-white"
                  >
                    <LogOut className="size-3" />
                    <span className="hidden sm:inline">断开</span>
                  </Button>
                )}
              </>
            ) : (
              <Button
                type="button"
                onClick={onConnect}
                className="h-7 rounded-md border border-[#2c974b] bg-[#2da44e] px-3 text-[10px] font-bold text-white hover:bg-[#2c974b]"
              >
                Connect GitHub
              </Button>
            )}
          </div>
        </div>
      </header>

      <div className="border-b border-[#d0d7de] bg-[#f6f8fa]">
        <div className="mx-auto flex max-w-[100rem] flex-wrap items-center gap-2 px-4 py-2">
          <label className="relative inline-flex h-8 items-center gap-1.5 rounded-md border border-[#d0d7de] bg-white pl-2 pr-6 text-[10px] font-semibold text-[#24292f] shadow-sm">
            <GitBranch className="size-3.5 text-[#57606a]" />
            <select
              value={branch}
              onChange={(event) => onBranchChange(event.target.value)}
              aria-label="选择分支"
              className="max-w-32 appearance-none bg-transparent pr-1 outline-none"
            >
              {branches.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-1.5 size-3 text-[#57606a]" />
          </label>

          <div className="flex min-w-0 items-center gap-1 text-[10px] font-semibold text-[#57606a]">
            {filePath ? (
              filePath.split("/").map((part, index, parts) => (
                <span key={`${part}-${index}`} className="flex items-center gap-1">
                  <span
                    className={cn(
                      "truncate",
                      index === parts.length - 1 && "text-[#24292f]",
                    )}
                  >
                    {part}
                  </span>
                  {index < parts.length - 1 && <span>/</span>}
                </span>
              ))
            ) : (
              <span>选择文件</span>
            )}
          </div>

          {!connected && (
            <span className="rounded-full border border-[#d4a72c] bg-[#fff8c5] px-2 py-1 text-[8px] font-bold text-[#7d4e00]">
              只读模式
            </span>
          )}

          <div className="ml-auto flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onNew}
              disabled={!connected || busy}
              className="h-8 rounded-md border-[#d0d7de] bg-white px-2.5 text-[10px] font-semibold text-[#24292f] hover:bg-[#f3f4f6]"
            >
              <FilePlus2 className="size-3.5" />
              <span className="hidden sm:inline">New file</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onDelete}
              disabled={!connected || !filePath || busy}
              className="h-8 rounded-md border-[#d0d7de] bg-white px-2.5 text-[10px] font-semibold text-[#cf222e] hover:bg-[#ffebe9]"
            >
              <Trash2 className="size-3.5" />
              <span className="hidden sm:inline">Delete</span>
            </Button>
            <Button
              type="button"
              onClick={onCommit}
              disabled={!connected || !dirty || busy}
              className="h-8 rounded-md border border-[#2c974b] bg-[#2da44e] px-3 text-[10px] font-bold text-white hover:bg-[#2c974b] disabled:opacity-50"
            >
              Commit changes
              {dirty && (
                <span className="ml-1 rounded-full bg-white/20 px-1.5 text-[8px]">
                  1
                </span>
              )}
            </Button>
          </div>
        </div>

        {!connected && (
          <div className="border-t border-[#d0d7de] bg-[#fff8c5] px-4 py-1.5 text-center text-[10px] font-semibold text-[#7d4e00]">
            当前为只读模式。
            <button
              type="button"
              onClick={onConnect}
              className="ml-1 font-bold text-[#0969da] underline"
            >
              连接 GitHub
            </button>
            后即可新增、修改、删除和提交文件。
          </div>
        )}
      </div>
    </>
  );
}
