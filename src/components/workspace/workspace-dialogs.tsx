"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  Check,
  FilePlus2,
  KeyRound,
  Loader2,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const labelClass =
  "text-[9px] font-extrabold tracking-[0.1em] text-[#7a8f6c] uppercase";
const inputClass =
  "mt-1 h-10 rounded-xl border-2 border-[#dfe6d7] bg-[#fbfcf8] px-3 text-[12px] font-semibold text-ink shadow-none focus-visible:border-duo-green focus-visible:ring-2 focus-visible:ring-duo-green/20";
const primaryClass =
  "h-9 rounded-xl border-b-4 border-duo-green-dark bg-duo-green px-4 text-[10px] font-extrabold tracking-wide text-white shadow-none hover:bg-[#61dd0a] active:translate-y-0.5 active:border-b-2";
const secondaryClass =
  "h-9 rounded-xl border-2 border-line bg-white px-4 text-[10px] font-extrabold text-ink-soft shadow-none hover:bg-[#f3f6ee]";

export function DialogShell({
  icon,
  title,
  subtitle,
  tone = "green",
  className,
  onClose,
  children,
}: {
  icon: ReactNode;
  title: string;
  subtitle: string;
  tone?: "green" | "red" | "blue";
  className?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const dialog = (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#1f2937]/35 p-4 backdrop-blur-[2px]"
      role="presentation"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(event) => event.stopPropagation()}
        className={cn(
          "game-pop max-h-[calc(100dvh-2rem)] w-full overflow-y-auto rounded-2xl border-2 border-line bg-white shadow-[0_24px_80px_-24px_rgba(31,41,55,0.45)]",
          className ?? "max-w-md",
        )}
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

  if (typeof document === "undefined") return null;
  return createPortal(dialog, document.body);
}

function DialogError({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-lg border border-[#ffd0ad] bg-[#fff1e7] px-2.5 py-1.5 text-[10px] font-bold text-[#b45309]">
      {children}
    </p>
  );
}

export function DialogFooter({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center justify-end gap-2 border-t border-line bg-[#fbfcf8] px-4 py-3">
      {children}
    </div>
  );
}

export function ConnectGithubDialog({
  busy,
  error,
  envToken,
  onClose,
  onSubmit,
}: {
  busy: boolean;
  error: string | null;
  envToken: boolean;
  onClose: () => void;
  onSubmit: (token: string) => void;
}) {
  const [token, setToken] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token.trim() || busy) return;
    onSubmit(token.trim());
  }

  return (
    <DialogShell
      icon={<KeyRound className="size-4" />}
      title="连接 GitHub"
      subtitle="HTTPS 远程推送需要 Token"
      onClose={onClose}
    >
      <form onSubmit={submit}>
        <div className="space-y-3 px-4 py-4">
          {envToken && (
            <p className="rounded-xl border border-[#b8ef8f] bg-duo-green-soft px-3 py-2 text-[10px] font-bold text-duo-green-dark">
              服务器已配置 GITHUB_TOKEN，HTTPS 推送会自动使用。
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
              Token 只写入 httpOnly Cookie，8 小时后失效；SSH 远程无需 Token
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
            {busy ? "连接中…" : "连接"}
          </Button>
        </DialogFooter>
      </form>
    </DialogShell>
  );
}

export function PromptDialog({
  title,
  subtitle,
  label,
  placeholder,
  initialValue = "",
  submitLabel,
  busy,
  error,
  icon,
  example,
  onClose,
  onSubmit,
}: {
  title: string;
  subtitle: string;
  label: string;
  placeholder: string;
  initialValue?: string;
  submitLabel: string;
  busy: boolean;
  error: string | null;
  icon?: ReactNode;
  example?: ReactNode;
  onClose: () => void;
  onSubmit: (value: string) => void;
}) {
  const [value, setValue] = useState(initialValue);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!value.trim() || busy) return;
    onSubmit(value.trim());
  }

  return (
    <DialogShell
      icon={icon ?? <FilePlus2 className="size-4" />}
      title={title}
      subtitle={subtitle}
      onClose={onClose}
    >
      <form onSubmit={submit}>
        <div className="space-y-3 px-4 py-4">
          <label className="block">
            <span className={labelClass}>{label}</span>
            <Input
              value={value}
              onChange={(event) => setValue(event.target.value)}
              autoFocus
              spellCheck={false}
              placeholder={placeholder}
              disabled={busy}
              className={inputClass}
            />
          </label>
          {example}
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
            disabled={!value.trim() || busy}
            className={primaryClass}
          >
            {busy ? "处理中…" : submitLabel}
          </Button>
        </DialogFooter>
      </form>
    </DialogShell>
  );
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  busy,
  error,
  onClose,
  onConfirm,
}: {
  title: string;
  message: ReactNode;
  confirmLabel: string;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <DialogShell
      icon={<Trash2 className="size-4" />}
      title={title}
      subtitle="这个操作会直接修改工作区"
      tone="red"
      onClose={onClose}
    >
      <div className="space-y-3 px-4 py-4">
        <div className="flex items-start gap-1.5 rounded-lg border border-[#ffd0ad] bg-[#fff1e7] px-2.5 py-2 text-[10px] font-semibold text-[#b45309]">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
          <div className="whitespace-pre-wrap">{message}</div>
        </div>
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
          {busy ? "处理中…" : confirmLabel}
        </Button>
      </DialogFooter>
    </DialogShell>
  );
}
