"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Bot,
  GitBranch,
  LogOut,
  Menu,
  RefreshCw,
} from "lucide-react";
import { GithubMark } from "@/components/game/github-mark";
import type { GitHubUser } from "@/lib/github-types";
import { cn } from "@/lib/utils";

export function WorkspaceTitleBar({
  repoName,
  branch,
  connected,
  user,
  busy,
  onConnect,
  onDisconnect,
  onOpenAi,
  onRefresh,
  onOpenSidebar,
}: {
  repoName: string;
  branch: string;
  connected: boolean;
  user?: GitHubUser;
  busy: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
  onOpenAi: () => void;
  onRefresh: () => void;
  onOpenSidebar: () => void;
}) {
  return (
    <header className="sticky top-0 z-40 shrink-0 border-b-2 border-line bg-white/95 backdrop-blur-xl">
      <div className="flex h-12 items-center gap-2 px-2.5 md:px-4">
        <Link
          href="/"
          aria-label="返回 Git Quest"
          title="返回 Git Quest"
          className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[#7a8f6c] hover:bg-[#f1f6e9] hover:text-ink"
        >
          <ArrowLeft className="size-4" />
        </Link>

        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl border-b-2 border-duo-green-dark bg-duo-green text-white">
          <GitBranch className="size-4" strokeWidth={2.6} />
        </span>

        <div className="hidden min-w-0 sm:block">
          <p className="text-[13px] leading-none font-black tracking-tight text-ink">
            git quest<span className="text-duo-green">.</span>
          </p>
          <p className="mt-0.5 text-[8px] font-bold tracking-[0.12em] text-[#8c9a83] uppercase">
            workspace
          </p>
        </div>

        <div className="mx-1 hidden h-5 w-px bg-line md:block" />

        <div className="flex min-w-0 items-center gap-1.5">
          <GithubMark className="size-3.5 shrink-0 text-[#57606a]" />
          <span className="truncate text-[10px] font-extrabold text-ink">
            {repoName}
          </span>
          <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-[#dfe6d7] bg-[#fbfcf8] px-1.5 py-0.5 text-[8px] font-bold text-[#5f6b58]">
            <GitBranch className="size-2.5" />
            {branch}
          </span>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onRefresh}
            aria-label="刷新工作区"
            title="刷新"
            className="flex size-8 items-center justify-center rounded-lg text-[#7a8f6c] hover:bg-[#f1f6e9] hover:text-ink"
          >
            <RefreshCw className={cn("size-4", busy && "animate-spin")} />
          </button>

          <button
            type="button"
            onClick={onOpenAi}
            className="inline-flex h-8 items-center gap-1 rounded-lg border-2 border-[#b8ef8f] bg-duo-green-soft px-2 text-[9px] font-extrabold text-duo-green-dark hover:bg-[#dcffc2]"
          >
            <Bot className="size-3.5" />
            <span className="hidden sm:inline">AI 助教</span>
          </button>

          {connected ? (
            <div className="flex items-center gap-1 rounded-lg border-2 border-[#dfe6d7] bg-[#fbfcf8] px-1.5 py-1">
              <span className="flex size-4 items-center justify-center rounded-full bg-[#1f883d] text-[7px] font-black text-white uppercase">
                {user?.login.slice(0, 1) ?? "G"}
              </span>
              <span className="hidden max-w-20 truncate text-[8px] font-bold text-ink sm:inline">
                {user?.login ?? "GitHub"}
              </span>
              <button
                type="button"
                onClick={onDisconnect}
                aria-label="断开 GitHub"
                title="断开 GitHub"
                className="flex size-4 items-center justify-center rounded text-[#8c9a83] hover:text-[#b91c1c]"
              >
                <LogOut className="size-2.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onConnect}
              className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#24292f] px-2 text-[9px] font-extrabold text-white hover:bg-[#3a4149]"
            >
              <GithubMark className="size-3" />
              <span className="hidden sm:inline">连接 GitHub</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="打开文件与源代码管理"
            className="flex size-8 items-center justify-center rounded-lg text-[#7a8f6c] hover:bg-[#f1f6e9] hover:text-ink md:hidden"
          >
            <Menu className="size-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
