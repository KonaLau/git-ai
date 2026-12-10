"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  AlertTriangle,
  Check,
  FilePlus2,
  GitBranch,
  KeyRound,
  Loader2,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const labelClass =
  "text-[9px] font-extrabold tracking-[0.1em] text-[#7a8f6c] uppercase";
const inputClass =
  "mt-1 h-10 rounded-xl border-2 border-[#dfe6d7] bg-[#fbfcf8] px-3 text-[12px] font-semibold text-ink shadow-none focus-visible:border-duo-green focus-visible:ring-2 focus-visible:ring-duo-green/20";
const primaryClass =
  "h-9 rounded-xl border-b-4 border-duo-green-dark bg-duo-green px-4 text-[10px] font-extrabold tracking-wide text-white shadow-none hover:bg-[#61dd0a] active:border-b-2 active:translate-y-0.5";
const secondaryClass =
  "h-9 rounded-xl border-2 border-line bg-white px-4 text-[10px] font-extrabold text-ink-soft shadow-none hover:bg-[#f3f6ee]";

type DialogShellProps = {
  icon: ReactNode;
  title: string;
  subtitle: string;
  tone?: "green" | "red" | "blue";
  onClose: () => void;
  children: ReactNode;
};

function DialogShell({
  icon,
  title,
  subtitle,
  tone = "green",
  onClose,
  children,
}: DialogShellProps) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#1f2937]/35 p-4 backdrop-blur-[2px]"
      role="presentation"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(event) => event.stopPropagation()}
        className="game-pop w-full max-w-md overflow-hidden rounded-2xl border-2 border-line bg-white shadow-[0_24px_80px_-24px_rgba(31,41,55,0.45)]"
      >
        <div className="flex items-center gap-2.5 border-b border-line px-4 py-3">
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-xl",
              tone === "red"
                ? "bg-[#ffe9e9] text-[#d92d20]"
                : tone === "blue"
                  ? "bg-[#e4f4ff] text-[#0b6ea8]"
                  : "bg-duo-green-soft text-duo-green-dark",
            )}
          >
            {icon}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-extrabold text-ink">{title}</p>
            <p className="mt-0.5 truncate text-[9px] font-semibold text-ink-soft">
              {subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭弹窗"
            className="flex size-7 items-center justify-center rounded-full text-[#8c8c8c] hover:bg-[#f1f6e9] hover:text-ink"
          >
            <X className="size-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function DialogError({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-lg border border-[#ffd0ad] bg-[#fff1e7] px-2.5 py-1.5 text-[10px] font-bold text-[#b45309]">
      {children}
    </p>
  );
}

function DialogFooter({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center justify-end gap-2 border-t border-line bg-[#fbfcf8] px-4 py-3">
      {children}
    </div>
  );
}

type ConnectGitHubDialogProps = {
  busy: boolean;
  error: string | null;
  envToken: boolean;
  onClose: () => void;
  onSubmit: (token: string) => void;
};

export function ConnectGitHubDialog({
  busy,
  error,
  envToken,
  onClose,
  onSubmit,
}: ConnectGitHubDialogProps) {
  const [token, setToken] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token.trim() || busy) return;
    onSubmit(token.trim());
  }

  return (
    <DialogShell
      icon={<KeyRound className="size-4" />}
      title="连接 GitHub"
      subtitle="写入仓库需要 Token 授权"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit}>
        <div className="space-y-3 px-4 py-4">
          {envToken && (
            <p className="rounded-xl border border-[#b8ef8f] bg-duo-green-soft px-3 py-2 text-[10px] font-bold text-duo-green-dark">
              服务器已配置 GITHUB_TOKEN，写入时会优先使用服务器 Token。
            </p>
          )}

          <label className="block">
            <span className={labelClass}>Personal access token</span>
            <Input
              type="password"
              value={token}
              onChange={(event) => setToken(event.target.value)}
              autoFocus
              autoComplete="off"
              spellCheck={false}
              placeholder="github_pat_..."
              disabled={busy}
              className={inputClass}
            />
          </label>

          <div className="space-y-1.5 rounded-xl border border-[#dfe6d7] bg-[#f7faf3] px-3 py-2.5 text-[9px] font-semibold text-ink-soft">
            <p className="flex items-start gap-1.5">
              <Check className="mt-0.5 size-3 shrink-0 text-duo-green-dark" />
              Fine-grained PAT：仓库权限 Contents 选择 Read and write
            </p>
            <p className="flex items-start gap-1.5">
              <Check className="mt-0.5 size-3 shrink-0 text-duo-green-dark" />
              Classic PAT：勾选 repo 作用域
            </p>
            <p className="flex items-start gap-1.5">
              <Check className="mt-0.5 size-3 shrink-0 text-duo-green-dark" />
              Token 只写入 httpOnly Cookie，8 小时后失效
            </p>
          </div>

          {error && <DialogError>{error}</DialogError>}

          {busy && (
            <p className="flex items-center gap-1.5 text-[10px] font-bold text-duo-green-dark">
              <Loader2 className="size-3 animate-spin" />
              正在验证 Token…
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
            disabled={!token.trim() || busy}
            className={primaryClass}
          >
            {busy ? "连接中…" : "连接并启用写入"}
          </Button>
        </DialogFooter>
      </form>
    </DialogShell>
  );
}

type NewFileDialogProps = {
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (path: string) => void;
};

export function NewFileDialog({
  busy,
  error,
  onClose,
  onSubmit,
}: NewFileDialogProps) {
  const [path, setPath] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!path.trim() || busy) return;
    onSubmit(path.trim());
  }

  return (
    <DialogShell
      icon={<FilePlus2 className="size-4" />}
      title="New file"
      subtitle="先本地编辑，提交后才会写入仓库"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit}>
        <div className="space-y-3 px-4 py-4">
          <label className="block">
            <span className={labelClass}>File path</span>
            <Input
              value={path}
              onChange={(event) => setPath(event.target.value)}
              autoFocus
              spellCheck={false}
              placeholder="例如 src/lib/hello.ts"
              disabled={busy}
              className={inputClass}
            />
          </label>
          <p className="text-[9px] font-semibold text-ink-soft">
            支持多级目录，提交时 GitHub 会自动创建不存在的文件夹。
          </p>
          {error && <DialogError>{error}</DialogError>}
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
            disabled={!path.trim() || busy}
            className={primaryClass}
          >
            创建文件
          </Button>
        </DialogFooter>
      </form>
    </DialogShell>
  );
}

type DeleteFileDialogProps = {
  path: string;
  branch: string;
  isNew: boolean;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => void;
};

export function DeleteFileDialog({
  path,
  branch,
  isNew,
  busy,
  error,
  onClose,
  onConfirm,
}: DeleteFileDialogProps) {
  return (
    <DialogShell
      icon={<Trash2 className="size-4" />}
      title={isNew ? "放弃新文件" : "Delete file"}
      subtitle={isNew ? "这个文件还没有提交" : `将从 ${branch} 分支删除`}
      tone="red"
      onClose={onClose}
    >
      <div className="space-y-3 px-4 py-4">
        <p className="break-all rounded-xl border border-[#dfe6d7] bg-[#f7faf3] px-3 py-2 font-mono text-[11px] font-bold text-ink">
          {path}
        </p>
        <p className="flex items-start gap-1.5 rounded-lg border border-[#ffd0ad] bg-[#fff1e7] px-2.5 py-2 text-[10px] font-semibold text-[#b45309]">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
          {isNew
            ? "会丢弃本地编辑内容，且不会产生 commit。"
            : "删除会生成一次真实 commit，可从 GitHub 仓库历史恢复。"}
        </p>
        {error && <DialogError>{error}</DialogError>}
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
          onClick={onConfirm}
          disabled={busy}
          className="h-9 rounded-xl border-b-4 border-[#c62828] bg-duo-red px-4 text-[10px] font-extrabold text-white shadow-none hover:bg-[#ff5f5f] active:translate-y-0.5 active:border-b-2"
        >
          {busy ? "处理中…" : isNew ? "放弃文件" : "删除并提交"}
        </Button>
      </DialogFooter>
    </DialogShell>
  );
}

type CommitChangesDialogProps = {
  path: string;
  branch: string;
  isNew: boolean;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (message: string) => void;
};

export function CommitChangesDialog({
  path,
  branch,
  isNew,
  busy,
  error,
  onClose,
  onConfirm,
}: CommitChangesDialogProps) {
  const [message, setMessage] = useState(() => defaultMessage(path, isNew));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!message.trim() || busy) return;
    onConfirm(message.trim());
  }

  return (
    <DialogShell
      icon={<GitBranch className="size-4" />}
      title="Commit changes"
      subtitle={`提交到 ${branch} · 真实写入 GitHub`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit}>
        <div className="space-y-3 px-4 py-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex max-w-full items-center gap-1 rounded-md border border-[#dfe6d7] bg-[#f7faf3] px-2 py-1 font-mono text-[9px] font-semibold text-ink">
              <span
                className={cn(
                  "rounded px-1 text-[7px] font-extrabold",
                  isNew
                    ? "bg-[#dafbe1] text-[#1a7f37]"
                    : "bg-[#fff8c5] text-[#7d4e00]",
                )}
              >
                {isNew ? "A" : "M"}
              </span>
              <span className="truncate">{path}</span>
            </span>
          </div>

          <label className="block">
            <span className={labelClass}>Commit message</span>
            <Textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={3}
              autoFocus
              aria-label="提交信息"
              className="mt-1 min-h-20 resize-none rounded-xl border-2 border-[#dfe6d7] bg-[#fbfcf8] px-3 py-2 text-[12px] font-semibold text-ink shadow-none focus-visible:border-duo-green focus-visible:ring-2 focus-visible:ring-duo-green/20"
            />
          </label>

          {error && <DialogError>{error}</DialogError>}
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
            disabled={!message.trim() || busy}
            className={primaryClass}
          >
            {busy ? "提交中…" : "Commit changes"}
          </Button>
        </DialogFooter>
      </form>
    </DialogShell>
  );
}

function defaultMessage(path: string, isNew: boolean) {
  const name = path.slice(path.lastIndexOf("/") + 1);
  return `${isNew ? "Create" : "Update"} ${name}`;
}
