"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Check, GitBranch, X } from "lucide-react";
import { GameButton } from "@/components/game/game-button";
import { Textarea } from "@/components/ui/textarea";

type GitHubCommitDialogProps = {
  files: string[];
  branch: string;
  onClose: () => void;
  onCommit: (message: string) => void;
};

export function GitHubCommitDialog({
  files,
  branch,
  onClose,
  onCommit,
}: GitHubCommitDialogProps) {
  const [message, setMessage] = useState(defaultMessage(files));

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = message.trim();
    if (!trimmed) return;
    onCommit(trimmed);
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/30 p-4"
      role="presentation"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Commit changes"
        onMouseDown={(event) => event.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-2xl border-2 border-[#dbe5d2] bg-white shadow-[0_24px_80px_-24px_rgba(0,0,0,0.45)]"
      >
        <div className="flex items-center gap-2 border-b border-[#e5e5e5] px-4 py-3">
          <span className="flex size-8 items-center justify-center rounded-xl bg-[#e8ffd6] text-[#3f7d12]">
            <GitBranch className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-extrabold text-[#24292f]">
              Commit changes
            </p>
            <p className="mt-0.5 text-[9px] font-semibold text-[#7a8f6c]">
              提交到 {branch} · {files.length} 个文件
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭提交弹窗"
            className="flex size-7 items-center justify-center rounded-full text-[#8c8c8c] hover:bg-[#f1f6e9] hover:text-[#3c3c3c]"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={onSubmit}>
          <div className="space-y-3 px-4 py-3">
            <div className="flex flex-wrap gap-1.5">
              {files.map((file) => (
                <span
                  key={file}
                  className="inline-flex items-center gap-1 rounded-md border border-[#dfe6d7] bg-[#f7faf3] px-2 py-1 font-mono text-[9px] font-semibold text-[#4b4b4b]"
                >
                  <Check className="size-2.5 text-[#3f7d12]" />
                  {file}
                </span>
              ))}
            </div>
            <p className="text-[9px] font-semibold text-[#8c8c8c]">
              提交会写入下方模拟终端；关卡进度仍由命令卡或终端命令推进。
            </p>

            <label className="block">
              <span className="text-[9px] font-extrabold tracking-[0.1em] text-[#7a8f6c] uppercase">
                Commit message
              </span>
              <Textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                rows={3}
                autoFocus
                aria-label="提交信息"
                className="mt-1 min-h-20 resize-none rounded-xl border-2 border-[#dfe6d7] bg-[#fbfcf8] px-3 py-2 text-[12px] font-semibold text-[#3c3c3c] shadow-none focus-visible:border-duo-green focus-visible:ring-2 focus-visible:ring-duo-green/20"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[#e5e5e5] bg-[#fbfcf8] px-4 py-3">
            <GameButton
              type="button"
              tone="white"
              onClick={onClose}
              className="h-9 rounded-xl px-3 text-[10px]"
            >
              取消
            </GameButton>
            <GameButton
              type="submit"
              disabled={!message.trim()}
              className="h-9 rounded-xl px-3 text-[10px]"
            >
              Commit changes
            </GameButton>
          </div>
        </form>
      </div>
    </div>
  );
}

function defaultMessage(files: string[]) {
  if (files.length === 1) {
    const name = files[0].slice(files[0].lastIndexOf("/") + 1);
    return `Update ${name}`;
  }
  return `Update ${files.length} files`;
}
