"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Bot,
  CheckCircle2,
  Code2,
  FolderGit2,
  GitBranch,
  Info,
  Loader2,
  Link2,
  Plus,
  RefreshCw,
  X,
} from "lucide-react";
import { GitAssistant } from "@/components/game/git-assistant";
import { GithubMark } from "@/components/game/github-mark";
import { WorkspaceExplorer } from "@/components/workspace/workspace-explorer";
import { WorkspaceMonaco } from "@/components/workspace/workspace-monaco";
import { WorkspaceScm } from "@/components/workspace/workspace-scm";
import { WorkspaceTabs } from "@/components/workspace/workspace-tabs";
import { WorkspaceTerminal } from "@/components/workspace/workspace-terminal";
import { WorkspaceTitleBar } from "@/components/workspace/workspace-title-bar";
import {
  ConfirmDialog,
  ConnectGithubDialog,
  PromptDialog,
} from "@/components/workspace/workspace-dialogs";
import { WorkspaceFileIcon } from "@/components/workspace/workspace-file-icon";
import type { GitHubSession } from "@/lib/github-types";
import { languageForPath } from "@/lib/github-types";
import type {
  WorkspaceCommandResult,
  WorkspaceFile,
  WorkspaceStatus,
  WorkspaceTerminalLine,
  WorkspaceTerminalTone,
  WorkspaceTreeFile,
} from "@/lib/workspace-types";
import { cn } from "@/lib/utils";

type View = "explorer" | "scm";
type OpenTab = {
  path: string;
  content: string;
  savedContent: string;
  binary: boolean;
  size: number;
};
type DialogState =
  | { type: "connect" }
  | { type: "new" }
  | { type: "remote" }
  | { type: "delete"; path: string }
  | { type: "discard"; path: string }
  | null;
type Toast = {
  tone: "success" | "error" | "info";
  message: string;
};

const HELP_TEXT = `可用命令：
  git status
  git add .               暂存全部改动
  git add <path>          暂存指定文件
  git commit -m "说明"    提交暂存区
  git push / git pull
  git log --oneline -5
  git diff / git diff --staged
  git branch / git switch <branch>
  git remote -v
  git remote set-url origin <url>
  git restore <path>
  git stash`;

let lineCounter = 0;

export function WorkspaceEditor({
  embedded = false,
  onStatusChange,
  onWorkspaceChanged,
  externalCommand,
  onCommandExecuted,
}: {
  embedded?: boolean;
  onStatusChange?: (status: WorkspaceStatus | null) => void;
  onWorkspaceChanged?: () => void;
  externalCommand?: { id: number; command: string } | null;
  onCommandExecuted?: (
    command: string,
    result: WorkspaceCommandResult,
  ) => void;
}) {
  const [status, setStatus] = useState<WorkspaceStatus | null>(null);
  const [tree, setTree] = useState<WorkspaceTreeFile[]>([]);
  const [branches, setBranches] = useState<string[]>([]);
  const [session, setSession] = useState<GitHubSession | null>(null);
  const [tabs, setTabs] = useState<OpenTab[]>([]);
  const [activePath, setActivePath] = useState<string | null>(null);
  const [view, setView] = useState<View>("scm");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [commitMessage, setCommitMessage] = useState("");
  const [terminalOpen, setTerminalOpen] = useState(true);
  const [terminalLines, setTerminalLines] = useState<WorkspaceTerminalLine[]>(
    [],
  );
  const [aiOpen, setAiOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const statusRef = useRef<WorkspaceStatus | null>(null);
  const runCommandRef = useRef<(command: string) => void>(() => undefined);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const [statusData, treeData, branchesData] = await Promise.all([
          apiGet<WorkspaceStatus>("status"),
          apiGet<{ files: WorkspaceTreeFile[] }>("tree"),
          apiGet<{ branches: string[] }>("branches"),
        ]);
        if (cancelled) return;
        setStatus(statusData);
        statusRef.current = statusData;
        setTree(treeData.files);
        setBranches(branchesData.branches);

        fetch("/api/github/session", { cache: "no-store" })
          .then((response) =>
            response.ok ? (response.json() as Promise<GitHubSession>) : null,
          )
          .then((data) => {
            if (!cancelled && data) setSession(data);
          })
          .catch(() => undefined);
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

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    onStatusChange?.(status);
  }, [onStatusChange, status]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const activeTab = tabs.find((tab) => tab.path === activePath) ?? null;
  const dirtyTabs = tabs.filter(
    (tab) => !tab.binary && tab.content !== tab.savedContent,
  );
  const dirtyCount = dirtyTabs.length;

  useEffect(() => {
    if (dirtyCount === 0) return;

    function onBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
    }

    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirtyCount]);

  async function refreshWorkspace() {
    const [statusData, treeData, branchesData] = await Promise.all([
      apiGet<WorkspaceStatus>("status"),
      apiGet<{ files: WorkspaceTreeFile[] }>("tree"),
      apiGet<{ branches: string[] }>("branches"),
    ]);
    const branchChanged = Boolean(
      statusRef.current && statusRef.current.branch !== statusData.branch,
    );

    setStatus(statusData);
    statusRef.current = statusData;
    setTree(treeData.files);
    setBranches(branchesData.branches);

    if (branchChanged) {
      setTabs([]);
      setActivePath(null);
      setCommitMessage("");
    }

    return { status: statusData, branchChanged };
  }

  function appendLine(
    output: string,
    tone: WorkspaceTerminalTone = "system",
    command?: string,
  ) {
    lineCounter += 1;
    const line: WorkspaceTerminalLine = {
      id: `line-${Date.now()}-${lineCounter}`,
      command,
      output,
      tone,
    };
    setTerminalLines((current) => [...current, line].slice(-200));
  }

  async function reloadCleanTabs() {
    for (const tab of tabs) {
      if (!tab.binary && tab.content !== tab.savedContent) continue;
      try {
        const file = await apiGet<WorkspaceFile>("file", { path: tab.path });
        setTabs((current) =>
          current.map((item) =>
            item.path === tab.path
              ? {
                  ...item,
                  content: file.content,
                  savedContent: file.content,
                  binary: file.binary,
                  size: file.size,
                }
              : item,
          ),
        );
      } catch {
        closeTab(tab.path, true);
      }
    }
  }

  async function openFile(path: string) {
    if (tabs.some((tab) => tab.path === path)) {
      setActivePath(path);
      setSidebarOpen(false);
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const file = await apiGet<WorkspaceFile>("file", { path });
      setTabs((current) => [
        ...current,
        {
          path: file.path,
          content: file.content,
          savedContent: file.content,
          binary: file.binary,
          size: file.size,
        },
      ]);
      setActivePath(file.path);
      setSidebarOpen(false);
    } catch (caught) {
      setError(toMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  function updateContent(path: string, content: string) {
    setTabs((current) =>
      current.map((tab) => (tab.path === path ? { ...tab, content } : tab)),
    );
  }

  async function saveTab(path: string) {
    const tab = tabs.find((item) => item.path === path);
    if (!tab || tab.binary || tab.content === tab.savedContent) return true;

    setBusy(true);
    try {
      await apiPost({ action: "save", path, content: tab.content });
      setTabs((current) =>
        current.map((item) =>
          item.path === path
            ? { ...item, savedContent: tab.content }
            : item,
        ),
      );
      await refreshWorkspace();
      setToast({ tone: "success", message: `已保存 ${path}` });
      return true;
    } catch (caught) {
      setToast({ tone: "error", message: toMessage(caught) });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function saveAllDirty() {
    const pending = tabs.filter(
      (tab) => !tab.binary && tab.content !== tab.savedContent,
    );
    if (pending.length === 0) return true;

    setBusy(true);
    try {
      for (const tab of pending) {
        await apiPost({ action: "save", path: tab.path, content: tab.content });
        setTabs((current) =>
          current.map((item) =>
            item.path === tab.path
              ? { ...item, savedContent: tab.content }
              : item,
          ),
        );
      }
      await refreshWorkspace();
      return true;
    } catch (caught) {
      setToast({ tone: "error", message: toMessage(caught) });
      return false;
    } finally {
      setBusy(false);
    }
  }

  function closeTab(path: string, force = false) {
    const tab = tabs.find((item) => item.path === path);
    if (
      !force &&
      tab &&
      !tab.binary &&
      tab.content !== tab.savedContent &&
      !window.confirm("这个文件还有未保存的修改，确定关闭吗？")
    ) {
      return;
    }

    const index = tabs.findIndex((item) => item.path === path);
    const rest = tabs.filter((item) => item.path !== path);
    setTabs(rest);
    if (activePath === path) {
      setActivePath(
        rest[Math.min(index, rest.length - 1)]?.path ?? null,
      );
    }
  }

  async function stagePaths(paths: string[], all = false) {
    if (!(await saveAllDirty())) return;
    setBusy(true);
    try {
      await apiPost({ action: "stage", paths, all });
      await refreshWorkspace();
    } catch (caught) {
      setToast({ tone: "error", message: toMessage(caught) });
    } finally {
      setBusy(false);
    }
  }

  async function unstagePaths(paths: string[], all = false) {
    setBusy(true);
    try {
      await apiPost({ action: "unstage", paths, all });
      await refreshWorkspace();
    } catch (caught) {
      setToast({ tone: "error", message: toMessage(caught) });
    } finally {
      setBusy(false);
    }
  }

  function requestNewFile() {
    setDialogError(null);
    setDialog({ type: "new" });
  }

  async function createFile(rawPath: string) {
    const path = rawPath.trim().replace(/^\/+/, "");
    if (
      !path ||
      path.endsWith("/") ||
      path.includes("..") ||
      path.includes("\\")
    ) {
      setDialogError("路径不合法：不能包含 .. 或反斜杠，也不能以 / 结尾。");
      return;
    }
    if (tree.some((file) => file.path === path)) {
      setDialogError("该文件已存在，请换一个路径。");
      return;
    }

    setBusy(true);
    try {
      await apiPost({ action: "save", path, content: "" });
      setDialog(null);
      setDialogError(null);
      await refreshWorkspace();
      await openFile(path);
      setView("explorer");
      setToast({ tone: "success", message: `已创建 ${path}` });
    } catch (caught) {
      setDialogError(toMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  function requestDelete(path: string) {
    setDialogError(null);
    setDialog({ type: "delete", path });
  }

  async function confirmDelete() {
    if (dialog?.type !== "delete") return;
    const path = dialog.path;

    setBusy(true);
    try {
      await apiPost({ action: "delete", path });
      closeTab(path, true);
      setDialog(null);
      await refreshWorkspace();
      setToast({
        tone: "success",
        message: `已从工作区删除 ${path}，可在源代码管理里暂存删除。`,
      });
    } catch (caught) {
      setDialogError(toMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  function requestDiscard(path: string) {
    setDialogError(null);
    setDialog({ type: "discard", path });
  }

  async function confirmDiscard() {
    if (dialog?.type !== "discard") return;
    const path = dialog.path;

    setBusy(true);
    try {
      await apiPost({ action: "discard", paths: [path] });
      const tab = tabs.find((item) => item.path === path);
      if (tab) {
        try {
          const file = await apiGet<WorkspaceFile>("file", { path });
          setTabs((current) =>
            current.map((item) =>
              item.path === path
                ? {
                    ...item,
                    content: file.content,
                    savedContent: file.content,
                    binary: file.binary,
                    size: file.size,
                  }
                : item,
            ),
          );
        } catch {
          closeTab(path, true);
        }
      }
      setDialog(null);
      await refreshWorkspace();
      setToast({ tone: "success", message: `已放弃 ${path} 的修改。` });
    } catch (caught) {
      setDialogError(toMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function handleCommit(stageAll: boolean) {
    const message = commitMessage.trim();
    if (!message) {
      setToast({ tone: "error", message: "请先填写提交信息。" });
      return;
    }
    if (!(await saveAllDirty())) return;

    setBusy(true);
    try {
      if (stageAll) {
        await apiPost({ action: "stage", all: true });
      }
      const result = await apiPost<{ sha: string; output: string }>({
        action: "commit",
        message,
      });
      setCommitMessage("");
      await refreshWorkspace();
      appendLine(result.output, "ok", `git commit -m "${message}"`);
      setToast({
        tone: "success",
        message: `已提交 ${result.sha}`,
      });
    } catch (caught) {
      setToast({ tone: "error", message: toMessage(caught) });
    } finally {
      setBusy(false);
    }
  }

  async function handlePush() {
    setBusy(true);
    try {
      const result = await apiPost<{ output: string }>({ action: "push" });
      await refreshWorkspace();
      appendLine(result.output, "ok", "git push");
      setToast({ tone: "success", message: result.output });
    } catch (caught) {
      appendLine(toMessage(caught), "error", "git push");
      setToast({ tone: "error", message: toMessage(caught) });
    } finally {
      setBusy(false);
    }
  }

  async function handlePull() {
    setBusy(true);
    try {
      const result = await apiPost<{ output: string }>({ action: "pull" });
      const { branchChanged } = await refreshWorkspace();
      if (!branchChanged) await reloadCleanTabs();
      appendLine(result.output, "ok", "git pull");
      setToast({ tone: "success", message: result.output });
    } catch (caught) {
      appendLine(toMessage(caught), "error", "git pull");
      setToast({ tone: "error", message: toMessage(caught) });
    } finally {
      setBusy(false);
    }
  }

  async function handleCheckout(branch: string) {
    if (!branch || branch === status?.branch) return;
    if (
      dirtyCount > 0 &&
      !window.confirm("还有未保存的编辑，切换分支会丢失，确定继续吗？")
    ) {
      return;
    }

    setBusy(true);
    try {
      await apiPost({ action: "checkout", branch });
      setTabs([]);
      setActivePath(null);
      await refreshWorkspace();
      setToast({ tone: "success", message: `已切换到 ${branch}` });
    } catch (caught) {
      setToast({ tone: "error", message: toMessage(caught) });
    } finally {
      setBusy(false);
    }
  }

  async function runCommand(command: string) {
    const trimmed = command.trim();
    if (!trimmed) return;

    if (trimmed === "clear") {
      setTerminalLines([]);
      return;
    }
    if (trimmed === "help") {
      appendLine(HELP_TEXT, "hint", "help");
      return;
    }

    lineCounter += 1;
    const id = `line-${Date.now()}-${lineCounter}`;
    const pendingLine: WorkspaceTerminalLine = {
      id,
      command: trimmed,
      output: "",
      tone: "system",
    };
    setTerminalLines((current) =>
      [...current, pendingLine].slice(-200),
    );
    setBusy(true);

    try {
      const result = await apiPost<WorkspaceCommandResult>({
        action: "command",
        command: trimmed,
      });
      setTerminalLines((current) =>
        current.map((line) =>
          line.id === id
            ? {
                ...line,
                output: result.output || "(无输出)",
                tone: result.code === 0 ? "ok" : "error",
              }
            : line,
        ),
      );
      if (result.refresh) {
        const { branchChanged } = await refreshWorkspace();
        if (!branchChanged) await reloadCleanTabs();
      }
      onCommandExecuted?.(trimmed, result);
    } catch (caught) {
      setTerminalLines((current) =>
        current.map((line) =>
          line.id === id
            ? { ...line, output: toMessage(caught), tone: "error" }
            : line,
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  runCommandRef.current = (command) => {
    void runCommand(command);
  };

  useEffect(() => {
    if (!externalCommand) return;
    runCommandRef.current(externalCommand.command);
  }, [externalCommand]);

  async function handleConnect(token: string) {
    setBusy(true);
    setDialogError(null);
    try {
      const response = await fetch("/api/github/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await readJson<GitHubSession>(response);
      setSession(data);
      setDialog(null);
      setToast({
        tone: "success",
        message: `已连接 ${data.user?.login ?? "GitHub"}，HTTPS 推送可用。`,
      });
    } catch (caught) {
      setDialogError(toMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function handleRemote(url: string) {
    setBusy(true);
    setDialogError(null);
    try {
      await apiPost({ action: "remote", url });
      setDialog(null);
      await refreshWorkspace();
      setToast({ tone: "success", message: `origin 已关联 ${url}` });
    } catch (caught) {
      setDialogError(toMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function switchProject() {
    if (
      dirtyCount > 0 &&
      !window.confirm("还有未保存的编辑，切换项目会丢失，确定继续吗？")
    ) {
      return;
    }
    if (!window.confirm("切换项目后需要重新选择目录，确定继续吗？")) return;

    setBusy(true);
    try {
      await apiPost({ action: "close" });
      onWorkspaceChanged?.();
    } catch (caught) {
      setToast({ tone: "error", message: toMessage(caught) });
    } finally {
      setBusy(false);
    }
  }

  async function handleDisconnect() {
    if (busy) return;
    setBusy(true);
    try {
      const response = await fetch("/api/github/session", {
        method: "DELETE",
      });
      const data = await readJson<GitHubSession>(response);
      setSession(data);
      setToast({ tone: "info", message: "已断开 GitHub Token。" });
    } catch (caught) {
      setToast({ tone: "error", message: toMessage(caught) });
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const mod = event.ctrlKey || event.metaKey;
      if (mod && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (activePath) void saveTab(activePath);
      }
      if (mod && event.key === "`") {
        event.preventDefault();
        setTerminalOpen((open) => !open);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (loading) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 bg-paper text-ink">
        <span className="flex size-14 items-center justify-center rounded-2xl border-b-4 border-duo-green-dark bg-duo-green text-white">
          <GitBranch className="size-7" />
        </span>
        <p className="flex items-center gap-2 text-[12px] font-extrabold text-ink-soft">
          <Loader2 className="size-4 animate-spin text-duo-green-dark" />
          正在读取真实 Git 工作区…
        </p>
      </div>
    );
  }

  if (!status) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 bg-paper px-6 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl border-b-4 border-[#e0a0a0] bg-[#ffe9e9] text-[#d92d20]">
          <AlertCircle className="size-7" />
        </span>
        <div>
          <p className="text-lg font-black text-ink">无法读取 Git 工作区</p>
          <p className="mt-1 max-w-md whitespace-pre-wrap text-[11px] font-semibold text-ink-soft">
            {error ?? "请确认当前目录是 Git 仓库，并且服务器可以运行 git。"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="flex h-9 items-center gap-1.5 rounded-xl border-b-4 border-duo-green-dark bg-duo-green px-4 text-[10px] font-extrabold text-white hover:bg-[#61dd0a]"
        >
          <RefreshCw className="size-3.5" />
          重新加载
        </button>
      </div>
    );
  }

  const explorer = (
    <WorkspaceExplorer
      files={tree}
      changes={status.files}
      activePath={activePath ?? undefined}
      repoName={status.repoName}
      onOpen={(path) => void openFile(path)}
      onNew={requestNewFile}
      onRefresh={() => void refreshWorkspace()}
      onDelete={requestDelete}
    />
  );

  const scm = (
    <WorkspaceScm
      status={status}
      branches={branches}
      busy={busy}
      commitMessage={commitMessage}
      onCommitMessageChange={setCommitMessage}
      onCommit={(stageAll) => void handleCommit(stageAll)}
      onStageAll={() => void stagePaths([], true)}
      onUnstageAll={() => void unstagePaths([], true)}
      onStage={(path) => void stagePaths([path])}
      onUnstage={(path) => void unstagePaths([path])}
      onDiscard={requestDiscard}
      onDelete={requestDelete}
      onOpen={(path) => void openFile(path)}
      onRefresh={() => void refreshWorkspace()}
      onPush={() => void handlePush()}
      onPull={() => void handlePull()}
      onCheckout={(branch) => void handleCheckout(branch)}
      onOpenTerminal={() => {
        setTerminalOpen(true);
        setSidebarOpen(false);
      }}
    />
  );

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden bg-paper text-ink",
        embedded
          ? "h-[610px] rounded-2xl border-[3px] border-[#dbe5d2] shadow-[0_7px_0_#e3e9dc]"
          : "h-[100dvh]",
      )}
    >
      {embedded ? (
        <EmbeddedWorkspaceBar
          repoName={status.repoName}
          root={status.root}
          branch={status.branch}
          remote={status.remote}
          busy={busy}
          onRemote={() => {
            setDialogError(null);
            setDialog({ type: "remote" });
          }}
          onSwitchProject={() => void switchProject()}
          onOpenAi={() => setAiOpen(true)}
          onRefresh={() => void refreshWorkspace()}
        />
      ) : (
        <WorkspaceTitleBar
          repoName={status.repoName}
          branch={status.branch}
          connected={Boolean(session?.connected)}
          user={session?.user}
          busy={busy}
          onConnect={() => {
            setDialogError(null);
            setDialog({ type: "connect" });
          }}
          onDisconnect={() => void handleDisconnect()}
          onOpenAi={() => setAiOpen(true)}
          onRefresh={() => void refreshWorkspace()}
          onOpenSidebar={() => setSidebarOpen(true)}
        />
      )}

      {error && (
        <Banner tone="error" onClose={() => setError(null)}>
          {error}
        </Banner>
      )}
      {toast && (
        <Banner tone={toast.tone} onClose={() => setToast(null)}>
          {toast.message}
        </Banner>
      )}

      <div className="flex min-h-0 flex-1">
        <nav
          aria-label="VS Code 活动栏"
          className="hidden w-12 shrink-0 flex-col items-center gap-1 border-r border-line bg-[#f7faf3] py-2 md:flex"
        >
          <ActivityButton
            label="资源管理器"
            active={view === "explorer"}
            onClick={() => setView("explorer")}
          >
            <Code2 className="size-[18px]" strokeWidth={1.8} />
          </ActivityButton>
          <ActivityButton
            label="源代码管理"
            active={view === "scm"}
            badge={status.files.length}
            onClick={() => setView("scm")}
          >
            <GitBranch className="size-[18px]" strokeWidth={1.8} />
          </ActivityButton>
        </nav>

        <aside
          className={cn(
            "hidden shrink-0 border-r border-line md:flex md:flex-col",
            embedded ? "w-60" : "w-[19rem]",
          )}
        >
          {view === "explorer" ? explorer : scm}
        </aside>

        <main className="flex min-w-0 flex-1 flex-col bg-white">
          <WorkspaceTabs
            tabs={tabs.map((tab) => ({
              path: tab.path,
              dirty: !tab.binary && tab.content !== tab.savedContent,
            }))}
            activePath={activePath ?? undefined}
            onSelect={setActivePath}
            onClose={closeTab}
          />

          {activeTab ? (
            <>
              <div className="flex h-7 shrink-0 items-center gap-1 overflow-hidden border-b border-[#edf2e8] bg-[#fbfcf8] px-3 text-[9px] font-semibold text-[#6b6b6b]">
                {activeTab.path.split("/").map((part, index, parts) => (
                  <span
                    key={`${part}-${index}`}
                    className="flex min-w-0 items-center gap-1"
                  >
                    <span
                      className={cn(
                        "truncate",
                        index === parts.length - 1 && "font-bold text-ink",
                      )}
                    >
                      {part}
                    </span>
                    {index < parts.length - 1 && (
                      <span className="text-[#b5c0ad]">/</span>
                    )}
                  </span>
                ))}
                <span
                  className={cn(
                    "ml-auto shrink-0 rounded-full px-1.5 py-0.5 text-[8px] font-bold",
                    activeTab.content !== activeTab.savedContent
                      ? "bg-[#fff8d9] text-[#8a6d00]"
                      : "bg-[#e8ffd6] text-[#3f7d12]",
                  )}
                >
                  {activeTab.content !== activeTab.savedContent
                    ? "未保存"
                    : "已保存"}
                </span>
                <button
                  type="button"
                  onClick={() => void saveTab(activeTab.path)}
                  disabled={
                    activeTab.binary ||
                    activeTab.content === activeTab.savedContent ||
                    busy
                  }
                  className="shrink-0 rounded border border-[#dfe6d7] bg-white px-1.5 py-0.5 text-[8px] font-bold text-ink hover:bg-[#f1f6e9] disabled:opacity-40"
                >
                  保存
                </button>
              </div>

              <div className="relative min-h-0 flex-1">
                {activeTab.binary ? (
                  <BinaryPreview path={activeTab.path} size={activeTab.size} />
                ) : (
                  <WorkspaceMonaco
                    path={activeTab.path}
                    value={activeTab.content}
                    readOnly={false}
                    onChange={(value) => updateContent(activeTab.path, value)}
                  />
                )}
              </div>
            </>
          ) : (
            <WelcomePanel
              repoName={status.repoName}
              onNew={requestNewFile}
              onOpenScm={() => setView("scm")}
              onOpenTerminal={() => setTerminalOpen(true)}
            />
          )}

          <WorkspaceTerminal
            lines={terminalLines}
            cwd={status.root}
            branch={status.branch}
            busy={busy}
            open={terminalOpen}
            onToggle={() => setTerminalOpen((open) => !open)}
            onRun={(command) => void runCommand(command)}
            onClear={() => setTerminalLines([])}
          />
        </main>
      </div>

      <footer className="flex h-6 shrink-0 items-center gap-3 bg-[#3f7d12] px-3 text-[9px] font-bold text-white">
        <span className="inline-flex items-center gap-1">
          <GitBranch className="size-3" />
          {status.branch}
        </span>
        <span className="inline-flex items-center gap-1">
          {status.ahead > 0 && (
            <>
              <ArrowUp className="size-2.5" />
              {status.ahead}
            </>
          )}
          {status.behind > 0 && (
            <>
              <ArrowDown className="size-2.5" />
              {status.behind}
            </>
          )}
          {status.ahead === 0 && status.behind === 0 && "已同步"}
        </span>
        {status.files.length > 0 && (
          <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[8px]">
            {status.files.length} 更改
          </span>
        )}
        {dirtyCount > 0 && (
          <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[8px]">
            {dirtyCount} 未保存
          </span>
        )}
        <span className="ml-auto hidden sm:inline">
          {activeTab ? languageForPath(activeTab.path) : "plaintext"} · UTF-8 ·
          LF
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="size-1.5 rounded-full bg-white/80" />
          Git 真实工作区
        </span>
      </footer>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="关闭侧栏"
            onClick={() => setSidebarOpen(false)}
            className="absolute inset-0 bg-[#1f2937]/35 backdrop-blur-[1px]"
          />
          <div className="absolute inset-y-0 left-0 flex w-[86vw] max-w-80 flex-col border-r border-line bg-white shadow-2xl">
            <div className="flex h-10 shrink-0 items-center gap-1 border-b border-line px-2">
              <button
                type="button"
                onClick={() => setView("explorer")}
                className={cn(
                  "rounded-md px-2 py-1 text-[9px] font-extrabold",
                  view === "explorer"
                    ? "bg-duo-green-soft text-[#2f5c0b]"
                    : "text-ink-soft",
                )}
              >
                文件
              </button>
              <button
                type="button"
                onClick={() => setView("scm")}
                className={cn(
                  "rounded-md px-2 py-1 text-[9px] font-extrabold",
                  view === "scm"
                    ? "bg-duo-green-soft text-[#2f5c0b]"
                    : "text-ink-soft",
                )}
              >
                更改 {status.files.length > 0 && `(${status.files.length})`}
              </button>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="关闭侧栏"
                className="ml-auto flex size-7 items-center justify-center rounded text-ink-soft hover:bg-[#f1f6e9]"
              >
                <X className="size-3.5" />
              </button>
            </div>
            <div className="min-h-0 flex-1">
              {view === "explorer" ? explorer : scm}
            </div>
          </div>
        </div>
      )}

      <GitAssistant open={aiOpen} onOpenChange={setAiOpen} />

      {dialog?.type === "connect" && (
        <ConnectGithubDialog
          busy={busy}
          error={dialogError}
          envToken={session?.source === "env"}
          onClose={() => {
            if (!busy) {
              setDialog(null);
              setDialogError(null);
            }
          }}
          onSubmit={(token) => void handleConnect(token)}
        />
      )}
      {dialog?.type === "new" && (
        <PromptDialog
          title="新建文件"
          subtitle="会直接创建在当前 Git 工作区"
          label="文件路径"
          placeholder="例如 src/components/hello.tsx"
          submitLabel="创建文件"
          busy={busy}
          error={dialogError}
          onClose={() => {
            if (!busy) {
              setDialog(null);
              setDialogError(null);
            }
          }}
          onSubmit={(path) => void createFile(path)}
        />
      )}
      {dialog?.type === "remote" && (
        <PromptDialog
          title="关联远程仓库"
          subtitle="SSH 或 HTTPS 都可以，SSH 使用本机密钥"
          label="origin 地址"
          placeholder="git@github.com:你的名字/你的仓库.git"
          initialValue={status.remote ?? ""}
          submitLabel="保存远程地址"
          busy={busy}
          error={dialogError}
          icon={<Link2 className="size-4" />}
          example={
            <div className="rounded-xl border border-[#b6d9ff] bg-[#f2f9ff] px-3 py-2.5">
              <p className="text-[9px] font-extrabold tracking-[0.1em] text-[#0b6ea8] uppercase">
                远程地址示例
              </p>
              <code className="mt-1 block font-mono text-[10px] font-bold break-all text-ink">
                git@github.com:your-name/my-blog.git
              </code>
              <code className="mt-0.5 block font-mono text-[10px] font-bold break-all text-ink">
                https://github.com/your-name/my-blog.git
              </code>
              <p className="mt-1.5 text-[9px] leading-4 font-semibold text-ink-soft">
                先在 GitHub 新建一个空仓库（不要勾选 README），再复制仓库地址，把
                your-name 和 my-blog 换成你自己的。
              </p>
            </div>
          }
          onClose={() => {
            if (!busy) {
              setDialog(null);
              setDialogError(null);
            }
          }}
          onSubmit={(url) => void handleRemote(url)}
        />
      )}
      {dialog?.type === "delete" && (
        <ConfirmDialog
          title="删除文件"
          message={`确定从工作区删除 ${dialog.path}？\n已跟踪文件会在源代码管理里显示 D，暂存后提交即可。`}
          confirmLabel="删除文件"
          busy={busy}
          error={dialogError}
          onClose={() => {
            if (!busy) {
              setDialog(null);
              setDialogError(null);
            }
          }}
          onConfirm={() => void confirmDelete()}
        />
      )}
      {dialog?.type === "discard" && (
        <ConfirmDialog
          title="放弃更改"
          message={`确定丢弃 ${dialog.path} 的未提交修改？\n这个操作不可撤销。`}
          confirmLabel="放弃修改"
          busy={busy}
          error={dialogError}
          onClose={() => {
            if (!busy) {
              setDialog(null);
              setDialogError(null);
            }
          }}
          onConfirm={() => void confirmDiscard()}
        />
      )}
    </div>
  );
}

function EmbeddedWorkspaceBar({
  repoName,
  root,
  branch,
  remote,
  busy,
  onRemote,
  onSwitchProject,
  onOpenAi,
  onRefresh,
}: {
  repoName: string;
  root: string;
  branch: string;
  remote: string | null;
  busy: boolean;
  onRemote: () => void;
  onSwitchProject: () => void;
  onOpenAi: () => void;
  onRefresh: () => void;
}) {
  return (
    <div className="flex min-h-12 shrink-0 items-center gap-2 border-b border-[#dfe6d7] bg-white px-3 py-2">
      <GithubMark className="size-4 shrink-0 text-[#24292f]" />
      <div className="min-w-0">
        <p className="truncate text-[11px] leading-4 font-extrabold text-ink">
          {repoName}
        </p>
        <p
          className="hidden max-w-72 truncate font-mono text-[8px] font-semibold text-[#8c9a83] sm:block"
          title={root}
        >
          {root}
        </p>
      </div>

      <span className="hidden shrink-0 items-center gap-1 rounded-md border border-[#dfe6d7] bg-[#f7faf3] px-1.5 py-1 text-[8px] font-bold text-[#4b4b4b] sm:inline-flex">
        <GitBranch className="size-2.5 text-[#3f7d12]" />
        {branch}
      </span>

      <button
        type="button"
        onClick={onRemote}
        title={remote ?? "关联远程仓库"}
        className={cn(
          "hidden max-w-56 shrink-0 items-center gap-1 truncate rounded-md border px-1.5 py-1 text-[8px] font-bold sm:inline-flex",
          remote
            ? "border-[#b8ef8f] bg-[#f4ffe9] text-[#2f5c0b]"
            : "border-[#f0df9a] bg-[#fff8d9] text-[#8a6d00]",
        )}
      >
        <Link2 className="size-2.5 shrink-0" />
        {remote ? "已关联远程" : "关联远程"}
      </button>

      <div className="ml-auto flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onSwitchProject}
          className="hidden h-7 items-center gap-1 rounded-lg border-2 border-[#dfe6d7] bg-white px-2 text-[8px] font-extrabold text-ink-soft hover:bg-[#f3f6ee] sm:inline-flex"
        >
          <FolderGit2 className="size-3" />
          切换项目
        </button>
        <button
          type="button"
          onClick={onRefresh}
          aria-label="刷新工作区"
          title="刷新"
          className="flex size-7 items-center justify-center rounded-lg text-[#7a8f6c] hover:bg-[#f1f6e9] hover:text-ink"
        >
          <RefreshCw className={cn("size-3.5", busy && "animate-spin")} />
        </button>
        <button
          type="button"
          onClick={onOpenAi}
          className="inline-flex h-7 items-center gap-1 rounded-lg border-2 border-[#b8ef8f] bg-duo-green-soft px-2 text-[8px] font-extrabold text-duo-green-dark hover:bg-[#dcffc2]"
        >
          <Bot className="size-3" />
          <span className="hidden sm:inline">AI 助教</span>
        </button>
      </div>
    </div>
  );
}

function ActivityButton({
  label,
  active,
  badge,
  onClick,
  children,
}: {
  label: string;
  active: boolean;
  badge?: number;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-pressed={active}
      className={cn(
        "relative flex size-10 items-center justify-center rounded-md text-[#7a8f6c] transition-colors hover:bg-[#eef4e7] hover:text-ink",
        active && "bg-[#e8ffd6] text-[#2f5c0b]",
      )}
    >
      {active && (
        <span className="absolute top-1.5 bottom-1.5 left-0 w-0.5 rounded-full bg-duo-green" />
      )}
      {children}
      {Boolean(badge) && (
        <span className="absolute right-0.5 bottom-0.5 flex size-4 items-center justify-center rounded-full bg-duo-green text-[8px] font-bold text-white">
          {badge}
        </span>
      )}
    </button>
  );
}

function Banner({
  tone,
  children,
  onClose,
}: {
  tone: "error" | "success" | "info";
  children: ReactNode;
  onClose: () => void;
}) {
  const palette = {
    error: "border-[#ffc1bc] bg-[#ffebe9] text-[#cf222e]",
    success: "border-[#b8ef8f] bg-[#dafbe1] text-[#1a7f37]",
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
      <div className="min-w-0 flex-1 whitespace-pre-wrap">{children}</div>
      <button
        type="button"
        onClick={onClose}
        aria-label="关闭提示"
        className="shrink-0 opacity-70 hover:opacity-100"
      >
        <X className="size-3.5" />
      </button>
    </div>
  );
}

function WelcomePanel({
  repoName,
  onNew,
  onOpenScm,
  onOpenTerminal,
}: {
  repoName: string;
  onNew: () => void;
  onOpenScm: () => void;
  onOpenTerminal: () => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 bg-white px-6 text-center">
      <span className="flex size-16 items-center justify-center rounded-3xl border-2 border-[#dbe5d2] bg-[#f7faf3] text-duo-green-dark">
        <Code2 className="size-8" strokeWidth={1.6} />
      </span>
      <div>
        <p className="text-lg font-black tracking-tight text-ink">
          开始编辑真实工作区
        </p>
        <p className="mt-1 text-[10px] font-semibold text-ink-soft">
          {repoName} · 所有保存、暂存、提交都会直接执行 git
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <WelcomeButton onClick={onNew}>
          <Plus className="size-3.5" />
          新建文件
        </WelcomeButton>
        <WelcomeButton onClick={onOpenScm}>
          <GitBranch className="size-3.5" />
          源代码管理
        </WelcomeButton>
        <WelcomeButton onClick={onOpenTerminal}>
          <Code2 className="size-3.5" />
          打开终端
        </WelcomeButton>
      </div>
      <div className="mt-2 space-y-1 text-[9px] font-semibold text-[#8c9a83]">
        <p>
          <Kbd>Ctrl</Kbd> + <Kbd>S</Kbd> 保存当前文件
        </p>
        <p>
          <Kbd>Ctrl</Kbd> + <Kbd>`</Kbd> 展开 / 收起终端
        </p>
      </div>
    </div>
  );
}

function WelcomeButton({
  onClick,
  children,
}: {
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-8 items-center gap-1 rounded-lg border-2 border-[#dfe6d7] bg-white px-2.5 text-[9px] font-bold text-ink hover:border-[#b8ef8f] hover:bg-[#f7faf3]"
    >
      {children}
    </button>
  );
}

function Kbd({ children }: { children: ReactNode }) {
  return (
    <span className="rounded border border-[#dfe6d7] bg-[#fbfcf8] px-1 py-0.5 font-mono text-[8px] font-bold text-[#5f6b58]">
      {children}
    </span>
  );
}

function BinaryPreview({ path, size }: { path: string; size: number }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 bg-[#fbfcf8] px-6 text-center">
      <WorkspaceFileIcon path={path} className="size-10 text-[#8c9a83]" />
      <div>
        <p className="text-[13px] font-extrabold text-ink">
          二进制文件不支持在线编辑
        </p>
        <p className="mt-1 break-all font-mono text-[10px] font-semibold text-ink-soft">
          {path} · {formatBytes(size)}
        </p>
      </div>
    </div>
  );
}

function formatBytes(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

async function apiGet<T>(
  resource: string,
  query: Record<string, string> = {},
) {
  const params = new URLSearchParams({ resource, ...query });
  const response = await fetch(`/api/workspace?${params.toString()}`, {
    cache: "no-store",
  });
  return readJson<T>(response);
}

async function apiPost<T>(body: Record<string, unknown>) {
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
