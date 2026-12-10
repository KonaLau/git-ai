"use client";

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";
import {
  ArrowUp,
  Folder,
  FolderOpen,
  FolderPlus,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DialogFooter,
  DialogShell,
} from "@/components/workspace/workspace-dialogs";
import type {
  WorkspaceDirectoryListing,
  WorkspaceSession,
} from "@/lib/workspace-types";
import { cn } from "@/lib/utils";

const labelClass =
  "text-[9px] font-extrabold tracking-[0.1em] text-[#7a8f6c] uppercase";
const inputClass =
  "h-9 rounded-xl border-2 border-[#dfe6d7] bg-white px-3 font-mono text-[11px] font-semibold text-ink shadow-none focus-visible:border-duo-green focus-visible:ring-2 focus-visible:ring-duo-green/20";
const primaryClass =
  "h-9 rounded-xl border-b-4 border-duo-green-dark bg-duo-green px-4 text-[10px] font-extrabold text-white shadow-none hover:bg-[#61dd0a] active:translate-y-0.5 active:border-b-2";
const secondaryClass =
  "h-9 rounded-xl border-2 border-line bg-white px-4 text-[10px] font-extrabold text-ink-soft shadow-none hover:bg-[#f3f6ee]";

export function WorkspaceDirectoryDialog({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (session: WorkspaceSession) => void;
}) {
  const [listing, setListing] = useState<WorkspaceDirectoryListing | null>(
    null,
  );
  const [pathValue, setPathValue] = useState("");
  const [folderName, setFolderName] = useState("my-git-project");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDirectory = useCallback(async (target?: string) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ resource: "directories" });
      if (target?.trim()) params.set("path", target.trim());
      const data = await requestJson<WorkspaceDirectoryListing>(
        `/api/workspace?${params.toString()}`,
      );
      setListing(data);
      setPathValue(data.path);
    } catch (caught) {
      setListing(null);
      setError(toMessage(caught));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const data = await requestJson<WorkspaceDirectoryListing>(
          "/api/workspace?resource=directories",
        );
        if (cancelled) return;
        setListing(data);
        setPathValue(data.path);
      } catch (caught) {
        if (!cancelled) setError(toMessage(caught));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  function goToDirectory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || !pathValue.trim()) return;
    void loadDirectory(pathValue);
  }

  async function createDirectory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!listing || !folderName.trim() || creating) return;

    setCreating(true);
    setError(null);
    try {
      const session = await requestJson<WorkspaceSession>("/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create-directory",
          parent: listing.path,
          name: folderName.trim(),
        }),
      });
      onCreated(session);
    } catch (caught) {
      setError(toMessage(caught));
    } finally {
      setCreating(false);
    }
  }

  const busy = creating;

  return (
    <DialogShell
      icon={<FolderOpen className="size-4" />}
      title="新建项目目录"
      subtitle="在页面里选位置并创建，马上同步到本机"
      className="max-w-xl"
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <div className="space-y-3 px-4 py-4">
        <form onSubmit={goToDirectory}>
          <label className="block">
            <span className={labelClass}>当前位置</span>
            <div className="mt-1 flex gap-2">
              <Button
                type="button"
                onClick={() => {
                  if (listing?.parent) void loadDirectory(listing.parent);
                }}
                disabled={!listing?.parent || loading || busy}
                aria-label="返回上一级"
                title="返回上一级"
                className="size-9 shrink-0 rounded-xl border-2 border-line bg-white p-0 text-ink-soft shadow-none hover:bg-[#f3f6ee]"
              >
                <ArrowUp className="size-3.5" />
              </Button>
              <Input
                value={pathValue}
                onChange={(event) => setPathValue(event.target.value)}
                disabled={loading || busy}
                spellCheck={false}
                aria-label="目录路径"
                className={cn(inputClass, "min-w-0 flex-1")}
              />
              <Button
                type="submit"
                disabled={!pathValue.trim() || loading || busy}
                className={secondaryClass}
              >
                {loading ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="size-3.5" />
                )}
                转到
              </Button>
            </div>
          </label>
        </form>

        <div className="overflow-hidden rounded-xl border-2 border-[#dfe6d7] bg-[#fbfcf8]">
          <div className="flex items-center gap-1.5 border-b border-[#e5eadf] px-3 py-2 text-[9px] font-extrabold tracking-[0.08em] text-[#7a8f6c] uppercase">
            <Folder className="size-3 text-[#3f7d12]" />
            文件夹
            {listing && (
              <span className="ml-auto rounded-full bg-white px-1.5 py-0.5 font-mono text-[8px] text-[#87917f] normal-case">
                {listing.directories.length}
              </span>
            )}
          </div>
          <div className="max-h-[190px] min-h-[112px] overflow-y-auto p-1.5">
            {loading && !listing ? (
              <p className="flex h-[100px] items-center justify-center gap-1.5 text-[10px] font-semibold text-ink-soft">
                <Loader2 className="size-3.5 animate-spin text-duo-green-dark" />
                正在读取文件夹…
              </p>
            ) : listing?.directories.length ? (
              listing.directories.map((directory) => (
                <button
                  key={directory.path}
                  type="button"
                  onClick={() => void loadDirectory(directory.path)}
                  disabled={loading || busy}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-[#eef8e5] disabled:opacity-60"
                >
                  <Folder className="size-4 shrink-0 fill-[#bfe99f] text-[#3f7d12]" />
                  <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-ink">
                    {directory.name}
                  </span>
                  <span className="text-[9px] font-semibold text-[#8c9a83]">
                    打开
                  </span>
                </button>
              ))
            ) : (
              <p className="flex h-[100px] flex-col items-center justify-center gap-1 text-center text-[10px] font-semibold text-[#87917f]">
                <FolderPlus className="size-5 text-[#b8ef8f]" />
                这里还没有文件夹，直接在下方新建一个。
              </p>
            )}
          </div>
        </div>

        <form id="create-workspace-directory" onSubmit={createDirectory}>
          <label className="block">
            <span className={labelClass}>新建文件夹</span>
            <Input
              value={folderName}
              onChange={(event) => setFolderName(event.target.value)}
              disabled={!listing || loading || busy}
              autoFocus
              spellCheck={false}
              placeholder="my-blog"
              className={cn(inputClass, "mt-1 w-full")}
            />
          </label>
          {listing && (
            <p className="mt-1.5 truncate rounded-lg bg-[#f7faf3] px-2.5 py-1.5 font-mono text-[9px] font-semibold text-[#6b7a62]">
              {joinPreview(listing.path, folderName)}
            </p>
          )}
          <p className="mt-1.5 text-[9px] leading-4 font-medium text-ink-soft">
            创建成功后会真实写入本机，并自动作为当前 Git 工作区。
          </p>
        </form>

        {error && (
          <p className="rounded-lg border border-[#ffd0ad] bg-[#fff1e7] px-2.5 py-1.5 text-[10px] font-bold text-[#b45309]">
            {error}
          </p>
        )}
      </div>

      <DialogFooter>
        <Button
          type="button"
          onClick={onClose}
          disabled={busy}
          className={secondaryClass}
        >
          取消
        </Button>
        <Button
          type="submit"
          form="create-workspace-directory"
          disabled={!listing || !folderName.trim() || loading || busy}
          className={primaryClass}
        >
          {creating ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <FolderPlus className="size-3.5" />
          )}
          {creating ? "正在创建…" : "创建并打开"}
        </Button>
      </DialogFooter>
    </DialogShell>
  );
}

function joinPreview(parent: string, name: string) {
  const separator = parent.includes("\\") ? "\\" : "/";
  return `${parent.replace(/[\\/]+$/, "")}${separator}${name.trim() || "…"}`;
}

async function requestJson<T>(
  input: RequestInfo | URL,
  init?: RequestInit,
) {
  const response = await fetch(input, init);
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
  return error instanceof Error ? error.message : "目录操作失败，请稍后重试。";
}
