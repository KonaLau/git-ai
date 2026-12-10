"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  ChevronDown,
  ChevronUp,
  Loader2,
  Terminal,
  Trash2,
} from "lucide-react";
import type { WorkspaceTerminalLine } from "@/lib/workspace-types";
import { cn } from "@/lib/utils";

type WorkspaceTerminalProps = {
  lines: WorkspaceTerminalLine[];
  cwd: string;
  branch: string;
  busy: boolean;
  open: boolean;
  onToggle: () => void;
  onRun: (command: string) => void;
  onClear: () => void;
};

export function WorkspaceTerminal({
  lines,
  cwd,
  branch,
  busy,
  open,
  onToggle,
  onRun,
  onClear,
}: WorkspaceTerminalProps) {
  const [draft, setDraft] = useState("");
  const [panel, setPanel] = useState<"terminal" | "output" | "problems">(
    "terminal",
  );
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [lines, open, panel]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const command = draft.trim();
    if (!command || busy) return;
    setHistory((current) => [...current, command]);
    setHistoryIndex(-1);
    setDraft("");
    onRun(command);
  }

  function recall(direction: -1 | 1) {
    if (history.length === 0) return;
    const current =
      historyIndex === -1 ? history.length : historyIndex;
    const next = Math.min(Math.max(current + direction, 0), history.length);
    setHistoryIndex(next === history.length ? -1 : next);
    setDraft(next === history.length ? "" : history[next]);
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={onToggle}
        className="flex h-8 shrink-0 items-center gap-2 border-t border-[#dfe6d7] bg-[#eef4e7] px-3 text-[9px] font-bold text-[#5f6b58] hover:bg-[#e8eee1]"
      >
        <Terminal className="size-3" />
        终端
        <span className="font-mono text-[8px] font-medium text-[#8c9a83]">
          {branch}
        </span>
        <ChevronUp className="ml-auto size-3" />
      </button>
    );
  }

  return (
    <section
      aria-label="集成终端"
      className="flex h-[200px] shrink-0 flex-col border-t border-[#dfe6d7] bg-[#fbfcf8] md:h-[230px]"
    >
      <div className="flex h-8 shrink-0 items-center gap-2 border-b border-[#dfe6d7] bg-[#eef4e7] px-3">
        <PanelTab
          active={panel === "terminal"}
          onClick={() => setPanel("terminal")}
          icon={<Terminal className="size-3" />}
        >
          终端
        </PanelTab>
        <PanelTab
          active={panel === "output"}
          onClick={() => setPanel("output")}
        >
          输出
        </PanelTab>
        <PanelTab
          active={panel === "problems"}
          onClick={() => setPanel("problems")}
        >
          问题
          <span className="rounded-full bg-[#e2e8db] px-1 text-[7px] text-[#5f6b58]">
            0
          </span>
        </PanelTab>

        <div className="ml-auto flex items-center gap-1">
          {busy && (
            <span className="flex items-center gap-1 text-[8px] font-bold text-[#7a8f6c]">
              <Loader2 className="size-2.5 animate-spin" />
              执行中
            </span>
          )}
          <button
            type="button"
            onClick={onClear}
            aria-label="清空终端"
            title="清空"
            className="flex size-5 items-center justify-center rounded text-[#7a8f6c] hover:bg-[#dfe6d7] hover:text-ink"
          >
            <Trash2 className="size-3" />
          </button>
          <button
            type="button"
            onClick={onToggle}
            aria-label="收起终端"
            title="收起"
            className="flex size-5 items-center justify-center rounded text-[#7a8f6c] hover:bg-[#dfe6d7] hover:text-ink"
          >
            <ChevronDown className="size-3" />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2 font-mono text-[10.5px] leading-[1.75]">
        {panel === "terminal" ? (
          <>
            {lines.length === 0 && (
              <p className="text-[#8c9a83]">
                输入 <span className="font-bold text-[#3f7d12]">git status</span>{" "}
                查看真实工作区，或运行{" "}
                <span className="font-bold text-[#3f7d12]">git remote -v</span>{" "}
                查看远程关联。
              </p>
            )}
            {lines.map((line) => (
              <div key={line.id} className="mb-1.5">
                {line.command && (
                  <p>
                    <span className="mr-1.5 font-bold text-[#3f7d12]">$</span>
                    <span className="text-ink">{line.command}</span>
                  </p>
                )}
                <p
                  className={cn(
                    "whitespace-pre-wrap",
                    line.command && "pl-3.5",
                    line.tone === "error"
                      ? "text-[#b91c1c]"
                      : line.tone === "hint"
                        ? "text-[#8a6d00]"
                        : line.tone === "system"
                          ? "text-[#8c9a83]"
                          : "text-[#4b4b4b]",
                  )}
                >
                  {line.output || " "}
                </p>
              </div>
            ))}
          </>
        ) : panel === "output" ? (
          lines.length === 0 ? (
            <p className="text-[#8c9a83]">还没有 Git 操作输出。</p>
          ) : (
            lines
              .filter((line) => line.command)
              .map((line) => (
                <div key={line.id} className="mb-1.5">
                  <p className="text-[#8c9a83]">{line.command}</p>
                  <p className="whitespace-pre-wrap text-[#4b4b4b]">
                    {line.output || "(无输出)"}
                  </p>
                </div>
              ))
          )
        ) : (
          <p className="text-[#8c9a83]">暂无问题。</p>
        )}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={submit}
        className="flex h-9 shrink-0 items-center gap-1.5 border-t border-[#e5e5e5] bg-white px-3"
      >
        <span className="font-mono text-[11px] font-bold text-[#3f7d12]">
          $
        </span>
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "ArrowUp") {
              event.preventDefault();
              recall(-1);
            } else if (event.key === "ArrowDown") {
              event.preventDefault();
              recall(1);
            }
          }}
          disabled={busy}
          spellCheck={false}
          autoComplete="off"
          aria-label="终端命令输入"
          placeholder="git status · git add . · git commit -m &quot;...&quot;"
          className="min-w-0 flex-1 bg-transparent font-mono text-[11px] text-ink caret-[#58cc02] outline-none placeholder:text-[#a8b3a0] disabled:cursor-not-allowed"
        />
        <span className="hidden shrink-0 font-mono text-[8px] text-[#9aa795] sm:block">
          ↑↓ 历史 · Enter 执行
        </span>
      </form>

      <div className="flex h-5 shrink-0 items-center gap-1.5 border-t border-[#e5e5e5] px-3 text-[8px] font-bold tracking-[0.06em] text-[#8c9a83] uppercase">
        <span className="size-1.5 rounded-full bg-[#58cc02]" />
        真实工作区 · {cwd} · {branch}
      </div>
    </section>
  );
}

function PanelTab({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex h-full items-center gap-1 border-b-2 px-1 text-[8px] font-bold tracking-[0.08em] uppercase",
        active
          ? "border-duo-green text-[#2f5c0b]"
          : "border-transparent text-[#8c9a83] hover:text-ink",
      )}
    >
      {icon}
      {children}
    </button>
  );
}
