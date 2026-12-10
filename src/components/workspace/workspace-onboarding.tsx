"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  FolderPlus,
  GitBranch,
  Loader2,
  Terminal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WorkspaceDirectoryDialog } from "@/components/workspace/workspace-directory-dialog";
import type { WorkspaceSession } from "@/lib/workspace-types";
import { cn } from "@/lib/utils";

export function WorkspaceOnboarding({
  embedded = false,
  onReady,
}: {
  embedded?: boolean;
  onReady: () => void;
}) {
  const [session, setSession] = useState<WorkspaceSession | null>(null);
  const [path, setPath] = useState("");
  const [busy, setBusy] = useState(false);
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/workspace?resource=session", { cache: "no-store" })
      .then((response) => readJson<WorkspaceSession>(response))
      .then((data) => {
        if (cancelled) return;
        setSession(data);
        setPath(data.root ?? data.defaultProjectPath);
      })
      .catch((caught) => {
        if (!cancelled) setError(toMessage(caught));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function openDirectory() {
    setBusy(true);
    setError(null);
    try {
      const data = await postWorkspace<WorkspaceSession>({
        action: "open",
        path,
      });
      setSession(data);
      onReady();
    } catch (caught) {
      setError(toMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function initRepository() {
    setBusy(true);
    setError(null);
    try {
      await postWorkspace({ action: "init" });
      onReady();
    } catch (caught) {
      setError(toMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  if (!session) {
    return (
      <div
        className={cn(
          "flex items-center justify-center gap-2 bg-[#fbfcf8] text-[11px] font-bold text-ink-soft",
          embedded ? "h-[560px]" : "min-h-[100dvh]",
        )}
      >
        <Loader2 className="size-4 animate-spin text-duo-green-dark" />
        正在读取项目目录…
      </div>
    );
  }

  if (session.root && !session.isRepo) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center bg-[#fbfcf8] px-5 text-center",
          embedded ? "h-[560px]" : "min-h-[100dvh]",
        )}
      >
        <span className="flex size-16 items-center justify-center rounded-3xl border-2 border-[#b8ef8f] bg-duo-green-soft text-duo-green-dark">
          <GitBranch className="size-8" />
        </span>
        <p className="mt-4 text-[22px] font-extrabold tracking-tight text-ink">目录准备好了</p>
        <p className="mt-1 max-w-lg break-all font-mono text-[11px] font-normal text-ink-soft">
          {session.root}
        </p>
        <p className="mt-3 max-w-md text-[13px] leading-6 font-normal text-ink-soft">
          还差一步：让这个目录成为 Git 仓库。初始化后就可以创建文件、暂存和提交。
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Button
            type="button"
            onClick={() => void initRepository()}
            disabled={busy}
            className="h-10 rounded-xl border-b-4 border-duo-green-dark bg-duo-green px-5 text-[11px] font-extrabold text-white shadow-none hover:bg-[#61dd0a]"
          >
            {busy ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Terminal className="size-4" />
            )}
            git init
          </Button>
          <Button
            type="button"
            onClick={() => {
              setSession({ ...session, root: null, isRepo: false });
              setPath(session.defaultProjectPath);
            }}
            disabled={busy}
            className="h-10 rounded-xl border-2 border-line bg-white px-4 text-[10px] font-extrabold text-ink-soft shadow-none hover:bg-[#f3f6ee]"
          >
            换一个目录
          </Button>
        </div>
        {error && (
          <p className="mt-3 max-w-md rounded-xl border border-[#ffd0ad] bg-[#fff1e7] px-3 py-2 text-[10px] font-bold text-[#b45309]">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center bg-[#fbfcf8] px-5 text-center",
        embedded ? "h-[560px]" : "min-h-[100dvh]",
      )}
    >
      <span className="flex size-16 items-center justify-center rounded-3xl border-2 border-[#b8ef8f] bg-duo-green-soft text-duo-green-dark">
        <FolderPlus className="size-8" />
      </span>
      <p className="mt-4 text-[22px] font-extrabold tracking-tight text-ink">先自己建一个项目目录</p>
      <p className="mt-1 max-w-md text-[13px] leading-6 font-normal text-ink-soft">
        打开页面内的文件管理器，选磁盘、自己新建目录或空文件，再点“使用此目录”。
      </p>

      <div className="mt-5 w-full max-w-xl text-left">
        <label className="block">
          <span className="text-[10px] font-bold tracking-[0.06em] text-[#7a8f6c] uppercase">
            项目目录（绝对路径）
          </span>
          <Input
            value={path}
            onChange={(event) => setPath(event.target.value)}
            spellCheck={false}
            placeholder="C:\Users\你\GitQuest\my-blog"
            className="mt-1 h-11 rounded-xl border-2 border-[#dfe6d7] bg-white px-3 font-mono text-[11px] font-semibold text-ink shadow-none focus-visible:border-duo-green focus-visible:ring-2 focus-visible:ring-duo-green/20"
          />
        </label>

        <div className="mt-2 flex flex-col gap-2.5 rounded-xl border border-[#dfe6d7] bg-[#f7faf3] px-3 py-2.5 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold text-ink">
              还差一个文件夹？
            </p>
            <p className="mt-0.5 text-[10px] leading-4 font-normal text-ink-soft">
              不用离开页面，在弹窗里就能切换磁盘、浏览和新建。
            </p>
          </div>
          <Button
            type="button"
            onClick={() => setDirectoryOpen(true)}
            variant="outline"
            className="h-9 shrink-0 rounded-xl border border-[#b8ef8f] bg-white px-3 text-[10.5px] font-semibold text-[#3f7d12] shadow-none hover:bg-[#f4ffe9]"
          >
            <FolderPlus className="size-3.5" />
            打开文件与目录
          </Button>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            type="button"
            onClick={() => void openDirectory()}
            disabled={!path.trim() || busy}
            className="h-10 rounded-xl border-b-4 border-duo-green-dark bg-duo-green px-5 text-[11px] font-extrabold text-white shadow-none hover:bg-[#61dd0a]"
          >
            {busy ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <FolderPlus className="size-4" />
            )}
            打开这个目录
            <ArrowRight className="size-3.5" />
          </Button>
        </div>

        <div className="mt-5 grid gap-2 text-left sm:grid-cols-3">
          <Step number="01" title="自己建目录" detail="在页面弹窗里新建" />
          <Step number="02" title="打开目录" detail="填入绝对路径后打开" />
          <Step number="03" title="git init" detail="让目录变成 Git 仓库" />
        </div>

        {error && (
          <p className="mt-3 rounded-xl border border-[#ffd0ad] bg-[#fff1e7] px-3 py-2 text-[10px] font-bold text-[#b45309]">
            {error}
          </p>
        )}
      </div>

      {directoryOpen && (
        <WorkspaceDirectoryDialog
          onClose={() => setDirectoryOpen(false)}
          onOpenWorkspace={(nextSession) => {
            setSession(nextSession);
            setPath(nextSession.root ?? nextSession.defaultProjectPath);
            setError(null);
            setDirectoryOpen(false);
          }}
        />
      )}
    </div>
  );
}

function Step({
  number,
  title,
  detail,
}: {
  number: string;
  title: string;
  detail: string;
}) {
  return (
    <div className="rounded-xl border-2 border-[#dfe6d7] bg-white px-3 py-2.5">
      <p className="font-mono text-[9px] font-bold text-duo-green-dark">
        {number}
      </p>
      <p className="mt-1 text-[12px] font-bold text-ink">{title}</p>
      <p className="mt-0.5 text-[10px] font-normal text-ink-soft">{detail}</p>
    </div>
  );
}

async function postWorkspace<T>(body: Record<string, unknown>) {
  const response = await fetch("/api/workspace", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return readJson<T>(response);
}

async function readJson<T>(response: Response): Promise<T> {
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      data &&
      typeof data === "object" &&
      "error" in data &&
      typeof (data as { error: unknown }).error === "string"
        ? (data as { error: string }).error
        : `请求失败（${response.status}）`;
    throw new Error(message);
  }
  return data as T;
}

function toMessage(error: unknown) {
  return error instanceof Error ? error.message : "操作失败，请稍后重试。";
}
