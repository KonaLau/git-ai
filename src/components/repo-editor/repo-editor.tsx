"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileWarning,
  FolderOpen,
  Info,
  Loader2,
  Menu,
  RefreshCw,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { GithubMark } from "@/components/game/github-mark";
import { RepoFileTree } from "@/components/repo-editor/repo-file-tree";
import { RepoMonaco } from "@/components/repo-editor/repo-monaco";
import { RepoToolbar } from "@/components/repo-editor/repo-toolbar";
import {
  CommitChangesDialog,
  ConnectGitHubDialog,
  DeleteFileDialog,
  NewFileDialog,
} from "@/components/repo-editor/repo-dialogs";
import type {
  GitHubSession,
  RepoFilePayload,
  RepoTreePayload,
} from "@/lib/github-types";
import {
  defaultContentForPath,
  formatBytes,
  languageForPath,
} from "@/lib/github-types";
import { cn } from "@/lib/utils";

type RepoDialog = "connect" | "new" | "delete" | "commit" | null;
type Notice = {
  tone: "success" | "info";
  message: string;
  url?: string;
};

type CommitResponse = {
  path: string;
  sha: string;
  size: number;
  commit: { sha: string; html_url: string; message: string };
};

type DeleteResponse = {
  path: string;
  commit: { sha: string; html_url: string; message: string };
};

export function RepoEditor() {
  const [session, setSession] = useState<GitHubSession | null>(null);
  const [repo, setRepo] = useState<RepoTreePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [fileLoading, setFileLoading] = useState(false);
  const [activePath, setActivePath] = useState<string | null>(null);
  const [file, setFile] = useState<RepoFilePayload | null>(null);
  const [content, setContent] = useState("");
  const [dirty, setDirty] = useState(false);
  const [newPaths, setNewPaths] = useState<Set<string>>(() => new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [dialog, setDialog] = useState<RepoDialog>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [treeOpen, setTreeOpen] = useState(false);
  const autoOpenedRef = useRef<string | null>(null);

  const connected = Boolean(session?.connected);
  const branch = repo?.branch ?? "main";
  const isNewFile = Boolean(file && !file.sha);
  const readOnlyEditor = !connected || Boolean(file?.binary);
  const branches = repo?.branches?.length ? repo.branches : [branch];

  const fetchRepo = useCallback(async (target?: string) => {
    const query = target ? `?branch=${encodeURIComponent(target)}` : "";
    return getJson<RepoTreePayload>(`/api/github/repo${query}`);
  }, []);

  const openFileAt = useCallback(
    async (path: string, targetBranch: string, force = false) => {
      if (!force && path === activePath) {
        setTreeOpen(false);
        return;
      }
      if (
        !force &&
        dirty &&
        !window.confirm("当前文件还有未提交的修改，确定离开吗？")
      ) {
        return;
      }

      setFileLoading(true);
      setError(null);
      try {
        const data = await getJson<RepoFilePayload>(
          `/api/github/file?path=${encodeURIComponent(path)}&ref=${encodeURIComponent(targetBranch)}`,
        );
        setActivePath(path);
        setFile(data);
        setContent(data.content);
        setDirty(false);
        setTreeOpen(false);
      } catch (caught) {
        setError(toMessage(caught));
      } finally {
        setFileLoading(false);
      }
    },
    [activePath, dirty],
  );

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const [sessionData, repoData] = await Promise.all([
          getJson<GitHubSession>("/api/github/session"),
          fetchRepo(),
        ]);
        if (cancelled) return;
        setSession(sessionData);
        setRepo(repoData);
      } catch (caught) {
        if (!cancelled) setError(toMessage(caught));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [fetchRepo]);

  useEffect(() => {
    if (!repo || repo.files.length === 0 || activePath) return;
    if (autoOpenedRef.current === repo.branch) return;

    const preferred =
      repo.files.find((entry) => /^readme(\.md|\.mdx)?$/i.test(entry.path)) ??
      repo.files[0];
    autoOpenedRef.current = repo.branch;
    void openFileAt(preferred.path, repo.branch, true);
  }, [repo, activePath, openFileAt]);

  useEffect(() => {
    if (!dirty) return;

    function onBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
    }

    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  function openDialog(next: Exclude<RepoDialog, null>) {
    if (
      next === "new" &&
      dirty &&
      !window.confirm("当前文件有未提交的修改，新建文件会离开当前文件，确定继续吗？")
    ) {
      return;
    }
    setDialogError(null);
    setDialog(next);
  }

  function closeDialog() {
    if (busy) return;
    setDialog(null);
    setDialogError(null);
  }

  function clearActiveFile() {
    setActivePath(null);
    setFile(null);
    setContent("");
    setDirty(false);
  }

  async function handleBranchChange(next: string) {
    if (!repo || next === repo.branch || busy) return;
    if (
      dirty &&
      !window.confirm("切换分支会丢失未提交的修改，确定继续吗？")
    ) {
      return;
    }

    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const data = await fetchRepo(next);
      autoOpenedRef.current = null;
      clearActiveFile();
      setNewPaths(new Set());
      setRepo(data);
    } catch (caught) {
      setError(toMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  function handleCreateFile(rawPath: string) {
    const path = rawPath.trim().replace(/^\/+/, "");

    if (!isValidPath(path)) {
      setDialogError("路径不合法：不能包含 .. 或反斜杠，也不能以 / 结尾。");
      return;
    }
    if (repo?.files.some((entry) => entry.path === path) || newPaths.has(path)) {
      setDialogError("该文件已存在，请换一个路径。");
      return;
    }

    const template = defaultContentForPath(path);
    setActivePath(path);
    setFile({
      path,
      sha: "",
      size: template.length,
      content: template,
      binary: false,
      readOnly: false,
    });
    setContent(template);
    setDirty(true);
    setNewPaths((current) => new Set(current).add(path));
    setDialog(null);
    setDialogError(null);
    setError(null);
    setNotice(null);
    setTreeOpen(false);
  }

  async function handleCommit(message: string) {
    if (!activePath || !file) return;

    setBusy(true);
    setDialogError(null);
    try {
      const data = await getJson<CommitResponse>("/api/github/file", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: activePath,
          content,
          message,
          branch,
          ...(file.sha ? { sha: file.sha } : {}),
        }),
      });

      setFile((current) =>
        current
          ? { ...current, sha: data.sha, size: data.size, content }
          : current,
      );
      setDirty(false);
      setNewPaths((current) => {
        const next = new Set(current);
        next.delete(activePath);
        return next;
      });
      setDialog(null);
      setNotice({
        tone: "success",
        message: `已提交 ${data.commit.sha.slice(0, 7)} · ${message}`,
        url: data.commit.html_url,
      });
      setRepo(await fetchRepo(branch));
    } catch (caught) {
      setDialogError(toMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!activePath || !file) return;
    const path = activePath;

    setBusy(true);
    setDialogError(null);
    try {
      if (!file.sha) {
        setNewPaths((current) => {
          const next = new Set(current);
          next.delete(path);
          return next;
        });
        clearActiveFile();
        autoOpenedRef.current = null;
        setDialog(null);
        setNotice({ tone: "info", message: `已放弃未提交的新文件 ${path}` });
        return;
      }

      const data = await getJson<DeleteResponse>("/api/github/file", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path,
          message: `Delete ${path.slice(path.lastIndexOf("/") + 1)}`,
          branch,
          sha: file.sha,
        }),
      });

      clearActiveFile();
      autoOpenedRef.current = null;
      setDialog(null);
      setNotice({
        tone: "success",
        message: `已删除 ${path}（${data.commit.sha.slice(0, 7)}）`,
        url: data.commit.html_url,
      });
      setRepo(await fetchRepo(branch));
    } catch (caught) {
      setDialogError(toMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function handleConnect(token: string) {
    setBusy(true);
    setDialogError(null);
    try {
      const data = await getJson<GitHubSession>("/api/github/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      setSession(data);
      setDialog(null);
      setNotice({
        tone: "success",
        message: `已连接 ${data.user?.login ?? "GitHub"}，现在可以写入仓库。`,
      });
      setRepo(await fetchRepo(branch));
    } catch (caught) {
      setDialogError(toMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function handleDisconnect() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const data = await getJson<GitHubSession>("/api/github/session", {
        method: "DELETE",
      });
      setSession(data);
      setNotice({
        tone: "info",
        message: "已断开 GitHub，当前为只读模式。",
      });
      setRepo(await fetchRepo(branch));
    } catch (caught) {
      setError(toMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 bg-paper text-ink">
        <span className="flex size-14 items-center justify-center rounded-2xl border-b-4 border-duo-green-dark bg-duo-green text-white">
          <GithubMark className="size-7" />
        </span>
        <p className="flex items-center gap-2 text-[12px] font-extrabold text-ink-soft">
          <Loader2 className="size-4 animate-spin text-duo-green-dark" />
          正在连接 GitHub 仓库…
        </p>
      </div>
    );
  }

  if (!repo) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 bg-paper px-6 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl border-b-4 border-[#e0a0a0] bg-[#ffe9e9] text-[#d92d20]">
          <AlertCircle className="size-7" />
        </span>
        <div>
          <p className="text-lg font-black text-ink">无法加载仓库</p>
          <p className="mt-1 max-w-md text-[11px] font-semibold text-ink-soft">
            {error ?? "请检查 GITHUB_REPO 配置或网络连接。"}
          </p>
        </div>
        <Button
          type="button"
          onClick={() => window.location.reload()}
          className="h-9 rounded-xl border-b-4 border-duo-green-dark bg-duo-green px-4 text-[10px] font-extrabold text-white hover:bg-[#61dd0a]"
        >
          <RefreshCw className="size-3.5" />
          重新加载
        </Button>
      </div>
    );
  }

  const fullName = repo.repo.fullName;

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[#f6f8fa] text-[#24292f]">
      <RepoToolbar
        repoName={fullName}
        repoUrl={repo.repo.htmlUrl}
        isPrivate={repo.repo.private}
        branch={branch}
        branches={branches}
        filePath={activePath ?? undefined}
        dirty={dirty}
        connected={connected}
        busy={busy || fileLoading}
        user={session?.user}
        source={session?.source}
        onBranchChange={handleBranchChange}
        onNew={() => openDialog("new")}
        onDelete={() => openDialog("delete")}
        onCommit={() => openDialog("commit")}
        onConnect={() => openDialog("connect")}
        onDisconnect={handleDisconnect}
      />

      {error && (
        <EditorBanner tone="error" onClose={() => setError(null)}>
          {error}
        </EditorBanner>
      )}
      {notice && (
        <EditorBanner tone="success" onClose={() => setNotice(null)}>
          <span>{notice.message}</span>
          {notice.url && (
            <a
              href={notice.url}
              target="_blank"
              rel="noreferrer"
              className="ml-2 inline-flex items-center gap-0.5 underline"
            >
              在 GitHub 查看
              <ExternalLink className="size-3" />
            </a>
          )}
        </EditorBanner>
      )}
      {repo.truncated && (
        <EditorBanner tone="warn">
          仓库文件过多，GitHub 只返回了部分文件树。
        </EditorBanner>
      )}

      <div className="flex min-h-0 flex-1">
        <aside className="hidden min-h-0 w-64 shrink-0 flex-col border-r border-[#d0d7de] lg:flex">
          <RepoFileTree
            files={repo.files}
            activePath={activePath ?? undefined}
            dirtyPath={dirty && activePath ? activePath : undefined}
            newPaths={newPaths}
            onOpen={(path) => void openFileAt(path, branch)}
          />
        </aside>

        <main className="flex min-w-0 flex-1 flex-col bg-white">
          <div className="flex items-center gap-2 border-b border-[#d0d7de] bg-[#f6f8fa] px-2 py-1.5 lg:hidden">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setTreeOpen(true)}
              className="h-7 rounded-md border-[#d0d7de] bg-white px-2 text-[10px] font-bold text-[#24292f]"
            >
              <Menu className="size-3.5" />
              Files
            </Button>
            <span className="min-w-0 truncate font-mono text-[10px] font-semibold text-[#57606a]">
              {activePath ?? "未选择文件"}
            </span>
          </div>

          <div className="relative min-h-0 flex-1">
            {fileLoading ? (
              <div className="flex h-full items-center justify-center gap-2 bg-white text-[11px] font-bold text-[#57606a]">
                <Loader2 className="size-4 animate-spin text-duo-green" />
                正在加载文件…
              </div>
            ) : activePath && file ? (
              file.binary ? (
                <BinaryPreview repo={fullName} branch={branch} path={activePath} />
              ) : (
                <RepoMonaco
                  path={activePath}
                  value={content}
                  readOnly={readOnlyEditor}
                  onChange={(next) => {
                    setContent(next);
                    setDirty(
                      next !== (file.content ?? "") || file.sha === "",
                    );
                  }}
                />
              )
            ) : (
              <EmptyState
                emptyRepo={repo.files.length === 0}
                connected={connected}
                onNew={() => openDialog("new")}
                onConnect={() => openDialog("connect")}
              />
            )}
          </div>

          <footer className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#d0d7de] bg-[#f6f8fa] px-3 py-1 text-[9px] font-semibold text-[#57606a]">
            <span className="truncate font-mono">
              {activePath ?? "No file selected"}
            </span>
            <span className="hidden sm:inline">
              {languageForPath(activePath ?? "")}
            </span>
            {file && <span>{formatBytes(file.size)}</span>}
            <span
              className={cn(
                "ml-auto inline-flex items-center gap-1",
                dirty
                  ? "text-[#9a6700]"
                  : connected
                    ? "text-[#1a7f37]"
                    : "text-[#57606a]",
              )}
            >
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  dirty
                    ? "bg-[#d4a72c]"
                    : connected
                      ? "bg-[#2da44e]"
                      : "bg-[#8c959f]",
                )}
              />
              {dirty ? "未提交" : connected ? "已同步" : "只读模式"}
            </span>
          </footer>
        </main>
      </div>

      {treeOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <button
            type="button"
            aria-label="关闭文件列表"
            onClick={() => setTreeOpen(false)}
            className="absolute inset-0 bg-[#1f2937]/35 backdrop-blur-[1px]"
          />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[82vw] border-r border-[#d0d7de] bg-white shadow-2xl">
            <RepoFileTree
              files={repo.files}
              activePath={activePath ?? undefined}
              dirtyPath={dirty && activePath ? activePath : undefined}
              newPaths={newPaths}
              onOpen={(path) => void openFileAt(path, branch)}
            />
          </div>
        </div>
      )}

      {dialog === "connect" && (
        <ConnectGitHubDialog
          busy={busy}
          error={dialogError}
          envToken={session?.source === "env"}
          onClose={closeDialog}
          onSubmit={(token) => void handleConnect(token)}
        />
      )}
      {dialog === "new" && (
        <NewFileDialog
          busy={busy}
          error={dialogError}
          onClose={closeDialog}
          onSubmit={handleCreateFile}
        />
      )}
      {dialog === "delete" && activePath && file && (
        <DeleteFileDialog
          path={activePath}
          branch={branch}
          isNew={isNewFile}
          busy={busy}
          error={dialogError}
          onClose={closeDialog}
          onConfirm={() => void handleDelete()}
        />
      )}
      {dialog === "commit" && activePath && file && (
        <CommitChangesDialog
          path={activePath}
          branch={branch}
          isNew={isNewFile}
          busy={busy}
          error={dialogError}
          onClose={closeDialog}
          onConfirm={(message) => void handleCommit(message)}
        />
      )}
    </div>
  );
}

function EditorBanner({
  tone,
  children,
  onClose,
}: {
  tone: "error" | "success" | "warn" | "info";
  children: ReactNode;
  onClose?: () => void;
}) {
  const palette = {
    error: "border-[#ffc1bc] bg-[#ffebe9] text-[#cf222e]",
    success: "border-[#b8ef8f] bg-[#dafbe1] text-[#1a7f37]",
    warn: "border-[#f0df9a] bg-[#fff8c5] text-[#7d4e00]",
    info: "border-[#b6e3ff] bg-[#ddf4ff] text-[#0969da]",
  }[tone];

  return (
    <div
      className={cn(
        "flex items-center gap-2 border-b px-4 py-1.5 text-[10px] font-bold",
        palette,
      )}
    >
      {tone === "success" ? (
        <CheckCircle2 className="size-3.5 shrink-0" />
      ) : tone === "info" ? (
        <Info className="size-3.5 shrink-0" />
      ) : (
        <AlertCircle className="size-3.5 shrink-0" />
      )}
      <div className="min-w-0 flex-1">{children}</div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭提示"
          className="shrink-0 opacity-70 hover:opacity-100"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}

function BinaryPreview({
  repo,
  branch,
  path,
}: {
  repo: string;
  branch: string;
  path: string;
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 bg-[#f6f8fa] px-6 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl border border-[#d0d7de] bg-white text-[#57606a]">
        <FileWarning className="size-6" />
      </span>
      <div>
        <p className="text-[13px] font-extrabold text-[#24292f]">
          二进制文件不支持在线编辑
        </p>
        <p className="mt-1 break-all font-mono text-[10px] font-semibold text-[#57606a]">
          {path}
        </p>
      </div>
      <a
        href={`https://github.com/${repo}/blob/${encodeURIComponent(branch)}/${path
          .split("/")
          .map(encodeURIComponent)
          .join("/")}`}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 rounded-lg border border-[#d0d7de] bg-white px-3 py-1.5 text-[10px] font-bold text-[#0969da] hover:bg-[#f3f4f6]"
      >
        在 GitHub 打开
        <ExternalLink className="size-3" />
      </a>
    </div>
  );
}

function EmptyState({
  emptyRepo,
  connected,
  onNew,
  onConnect,
}: {
  emptyRepo: boolean;
  connected: boolean;
  onNew: () => void;
  onConnect: () => void;
}) {
  if (emptyRepo) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 bg-[#f6f8fa] px-6 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl border border-[#d0d7de] bg-white text-[#57606a]">
          <FolderOpen className="size-6" />
        </span>
        <div>
          <p className="text-[13px] font-extrabold text-[#24292f]">
            这个分支还是空的
          </p>
          <p className="mt-1 text-[10px] font-semibold text-[#57606a]">
            {connected
              ? "点击 New file 创建第一个文件。"
              : "连接 GitHub 后即可创建文件。"}
          </p>
        </div>
        <button
          type="button"
          onClick={connected ? onNew : onConnect}
          className="rounded-lg border border-[#d0d7de] bg-white px-3 py-1.5 text-[10px] font-bold text-[#24292f] hover:bg-[#f3f4f6]"
        >
          {connected ? "New file" : "连接 GitHub"}
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 bg-[#f6f8fa] px-6 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl border border-[#d0d7de] bg-white text-[#57606a]">
        <FolderOpen className="size-6" />
      </span>
      <p className="text-[12px] font-extrabold text-[#24292f]">
        从左侧选择一个文件开始编辑
      </p>
      <p className="max-w-xs text-[10px] font-semibold text-[#57606a]">
        修改后点击 Commit changes，会直接生成真实的 GitHub commit。
      </p>
    </div>
  );
}

function isValidPath(path: string) {
  return (
    Boolean(path) &&
    !path.endsWith("/") &&
    !path.includes("..") &&
    !path.includes("\\") &&
    path.length <= 300 &&
    path.split("/").every(Boolean)
  );
}

function toMessage(error: unknown) {
  return error instanceof Error ? error.message : "请求失败，请稍后重试。";
}

async function getJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { cache: "no-store", ...init });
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
