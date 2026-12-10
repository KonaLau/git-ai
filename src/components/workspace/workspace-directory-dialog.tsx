"use client";

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  ArrowUp,
  CheckCircle2,
  ChevronRight,
  File,
  FilePlus2,
  Folder,
  FolderOpen,
  FolderPlus,
  HardDrive,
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
  WorkspaceDirectoryEntry,
  WorkspaceDirectoryListing,
  WorkspaceSession,
} from "@/lib/workspace-types";
import { cn } from "@/lib/utils";

type EntryKind = WorkspaceDirectoryEntry["kind"];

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
  onOpenWorkspace,
}: {
  onClose: () => void;
  onOpenWorkspace: (session: WorkspaceSession) => void;
}) {
  const [listing, setListing] = useState<WorkspaceDirectoryListing | null>(
    null,
  );
  const [pathValue, setPathValue] = useState("");
  const [entryName, setEntryName] = useState("my-git-project");
  const [entryKind, setEntryKind] = useState<EntryKind>("directory");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [opening, setOpening] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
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
    setNotice(null);
    void loadDirectory(pathValue);
  }

  async function createEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!listing || !entryName.trim() || creating) return;

    setCreating(true);
    setError(null);
    setNotice(null);
    try {
      const entry = await requestJson<WorkspaceDirectoryEntry>(
        "/api/workspace",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "create-entry",
            parent: listing.path,
            name: entryName.trim(),
            kind: entryKind,
          }),
        },
      );
      setNotice(
        `已创建${entry.kind === "directory" ? "文件夹" : "文件"} ${entry.name}`,
      );
      setEntryName(entryKind === "directory" ? "my-git-project" : "README.md");
      await loadDirectory(listing.path);
    } catch (caught) {
      setError(toMessage(caught));
    } finally {
      setCreating(false);
    }
  }

  async function openWorkspace() {
    if (!listing || opening || creating) return;

    setOpening(true);
    setError(null);
    try {
      const session = await requestJson<WorkspaceSession>("/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "open",
          path: listing.path,
        }),
      });
      onOpenWorkspace(session);
    } catch (caught) {
      setError(toMessage(caught));
    } finally {
      setOpening(false);
    }
  }

  const busy = creating || opening;
  const activeRoot = listing?.roots.find((root) =>
    sameRoot(listing.path, root.path),
  );

  return (
    <DialogShell
      icon={<FolderOpen className="size-4" />}
      title="文件与目录"
      subtitle="选磁盘、浏览文件，自己新建目录或空文件"
      className="max-w-2xl"
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <div className="space-y-3 px-4 py-4">
        <div>
          <span className={labelClass}>磁盘</span>
          <div className="mt-1 flex gap-1.5 overflow-x-auto pb-0.5">
            {listing?.roots.map((root) => (
              <button
                key={root.path}
                type="button"
                onClick={() => {
                  setNotice(null);
                  void loadDirectory(root.path);
                }}
                disabled={loading || busy}
                className={cn(
                  "inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border-2 px-2.5 text-[10px] font-bold transition-colors disabled:opacity-50",
                  activeRoot?.path === root.path
                    ? "border-[#9fdd6d] bg-duo-green-soft text-duo-green-dark"
                    : "border-line bg-white text-ink-soft hover:border-[#b8ef8f] hover:bg-[#f7faf3]",
                )}
              >
                <HardDrive className="size-3" />
                {root.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={goToDirectory}>
          <label className="block">
            <span className={labelClass}>当前位置</span>
            <div className="mt-1 flex gap-2">
              <Button
                type="button"
                onClick={() => {
                  if (listing?.parent) {
                    setNotice(null);
                    void loadDirectory(listing.parent);
                  }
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
            文件与文件夹
            {listing && (
              <span className="ml-auto rounded-full bg-white px-1.5 py-0.5 font-mono text-[8px] text-[#87917f] normal-case">
                {listing.entries.length} 项
              </span>
            )}
          </div>
          <div
            className={cn(
              "max-h-[260px] min-h-[140px] overflow-y-auto p-1.5",
              loading && listing && "opacity-60",
            )}
          >
            {loading && !listing ? (
              <p className="flex h-[128px] items-center justify-center gap-1.5 text-[10px] font-semibold text-ink-soft">
                <Loader2 className="size-3.5 animate-spin text-duo-green-dark" />
                正在读取文件…
              </p>
            ) : listing?.entries.length ? (
              listing.entries.map((entry) =>
                entry.kind === "directory" ? (
                  <button
                    key={entry.path}
                    type="button"
                    onClick={() => {
                      setNotice(null);
                      void loadDirectory(entry.path);
                    }}
                    disabled={loading || busy}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-[#eef8e5] disabled:opacity-60"
                  >
                    <Folder className="size-4 shrink-0 fill-[#bfe99f] text-[#3f7d12]" />
                    <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-ink">
                      {entry.name}
                    </span>
                    <ChevronRight className="size-3.5 shrink-0 text-[#a8b5a0]" />
                  </button>
                ) : (
                  <div
                    key={entry.path}
                    className="flex items-center gap-2 rounded-lg px-2.5 py-2"
                  >
                    <File className="size-4 shrink-0 text-[#8c9a83]" />
                    <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-[#4b4b4b]">
                      {entry.name}
                    </span>
                    <span className="shrink-0 rounded-full bg-white px-1.5 py-0.5 text-[8px] font-semibold text-[#87917f]">
                      文件
                    </span>
                  </div>
                ),
              )
            ) : (
              <p className="flex h-[128px] flex-col items-center justify-center gap-1 text-center text-[10px] font-semibold text-[#87917f]">
                <FolderPlus className="size-5 text-[#b8ef8f]" />
                这里还没有内容，在下方新建一个。
              </p>
            )}
          </div>
        </div>

        <form
          id="create-workspace-entry"
          onSubmit={createEntry}
          className="rounded-xl border-2 border-[#dfe6d7] bg-white p-3"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className={labelClass}>新建</span>
            <div className="flex rounded-lg border-2 border-line bg-[#f7faf3] p-0.5">
              <KindButton
                active={entryKind === "directory"}
                onClick={() => {
                  setEntryKind("directory");
                  setEntryName("my-git-project");
                }}
                icon={<FolderPlus className="size-3" />}
              >
                文件夹
              </KindButton>
              <KindButton
                active={entryKind === "file"}
                onClick={() => {
                  setEntryKind("file");
                  setEntryName("README.md");
                }}
                icon={<FilePlus2 className="size-3" />}
              >
                文件
              </KindButton>
            </div>
          </div>

          <div className="mt-2 flex gap-2">
            <Input
              value={entryName}
              onChange={(event) => setEntryName(event.target.value)}
              disabled={!listing || loading || busy}
              spellCheck={false}
              placeholder={
                entryKind === "directory" ? "my-blog" : "README.md"
              }
              aria-label={
                entryKind === "directory" ? "新文件夹名称" : "新文件名称"
              }
              className={cn(inputClass, "min-w-0 flex-1")}
            />
            <Button
              type="submit"
              disabled={!listing || !entryName.trim() || loading || busy}
              className={secondaryClass}
            >
              {creating ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : entryKind === "directory" ? (
                <FolderPlus className="size-3.5" />
              ) : (
                <FilePlus2 className="size-3.5" />
              )}
              新建
            </Button>
          </div>

          {listing && (
            <p className="mt-1.5 truncate rounded-lg bg-[#f7faf3] px-2.5 py-1.5 font-mono text-[9px] font-semibold text-[#6b7a62]">
              {joinPreview(listing.path, entryName)}
            </p>
          )}
          <p className="mt-1.5 text-[9px] leading-4 font-medium text-ink-soft">
            新建文件会创建为空白文件；目录和文件都会立即写入本机。
          </p>
        </form>

        {notice && (
          <p className="flex items-center gap-1.5 rounded-lg border border-[#b8ef8f] bg-[#f4ffe9] px-2.5 py-1.5 text-[10px] font-bold text-[#3f7d12]">
            <CheckCircle2 className="size-3.5 shrink-0" />
            {notice}
          </p>
        )}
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
          type="button"
          onClick={() => void openWorkspace()}
          disabled={!listing || loading || busy}
          className={primaryClass}
        >
          {opening ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <FolderOpen className="size-3.5" />
          )}
          {opening ? "正在打开…" : "使用此目录"}
        </Button>
      </DialogFooter>
    </DialogShell>
  );
}

function KindButton({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex h-7 items-center gap-1 rounded-md px-2 text-[9px] font-bold transition-colors",
        active
          ? "bg-white text-duo-green-dark shadow-sm"
          : "text-ink-soft hover:text-ink",
      )}
    >
      {icon}
      {children}
    </button>
  );
}

function joinPreview(parent: string, name: string) {
  const separator = parent.includes("\\") ? "\\" : "/";
  return `${parent.replace(/[\\/]+$/, "")}${separator}${name.trim() || "…"}`;
}

function sameRoot(target: string, root: string) {
  const normalizedTarget = target.replace(/\//g, "\\").toLowerCase();
  const normalizedRoot = root.replace(/\//g, "\\").toLowerCase();
  return normalizedTarget.startsWith(normalizedRoot);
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
  return error instanceof Error ? error.message : "文件操作失败，请稍后重试。";
}
