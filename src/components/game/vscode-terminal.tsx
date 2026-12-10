"use client";

import { useState } from "react";
import type { FormEvent, RefObject } from "react";
import { PanelBottom, Terminal } from "lucide-react";
import type { TerminalLine } from "@/components/game/types";
import { cn } from "@/lib/utils";

type TerminalProps = {
  lines: TerminalLine[];
  terminalRef: RefObject<HTMLDivElement | null>;
  branch: string;
  head: string;
  done: boolean;
  onCommand: (command: string) => void;
};

export function VSCodeTerminal({
  lines,
  terminalRef,
  branch,
  head,
  done,
  onCommand,
}: TerminalProps) {
  const [draft, setDraft] = useState("");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const command = draft.trim();

    if (!command || done) return;
    onCommand(command);
    setDraft("");
  }

  return (
    <section
      aria-label="集成终端"
      className="flex h-[210px] shrink-0 flex-col border-t border-[#dfe6d7] bg-[#fbfcf8] md:h-[228px]"
    >
      <div className="flex h-8 shrink-0 items-center gap-3 border-b border-[#dfe6d7] bg-[#eef4e7] px-3 text-[9px] font-bold tracking-[0.08em] uppercase">
        <span className="inline-flex h-full items-center gap-1.5 border-b-2 border-duo-green text-[#2f5c0b]">
          <Terminal className="size-3" />
          终端
        </span>
        <span className="text-[#8c8c8c]">输出</span>
        <span className="text-[#8c8c8c]">问题</span>
        <span className="ml-auto flex items-center gap-1 font-mono text-[8px] font-medium tracking-normal text-[#7a8f6c] normal-case">
          <PanelBottom className="size-3" />
          {branch} · {head}
        </span>
      </div>

      <div
        ref={terminalRef}
        aria-live="polite"
        className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3 py-2 font-mono text-[10.5px] leading-[1.7]"
      >
        {lines.map((line) => (
          <div
            key={line.id}
            className="animate-in fade-in slide-in-from-bottom-1 duration-300"
          >
            {line.command && (
              <p>
                <span className="mr-1.5 font-bold text-[#3f7d12]">$</span>
                <span className="text-[#3c3c3c]">{line.command}</span>
              </p>
            )}
            <p
              className={cn(
                "whitespace-pre-wrap",
                line.command && "pl-3.5",
                line.tone === "hint"
                  ? "text-[#8a6d00]"
                  : line.tone === "system"
                    ? "text-[#8c8c8c]"
                    : "text-[#4b4b4b]",
              )}
            >
              {line.output}
            </p>
          </div>
        ))}
      </div>

      <form
        onSubmit={onSubmit}
        className="flex h-9 shrink-0 items-center gap-1.5 border-t border-[#e5e5e5] bg-white px-3"
      >
        <span className="font-mono text-[11px] font-bold text-[#3f7d12]">
          $
        </span>
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          disabled={done}
          spellCheck={false}
          autoComplete="off"
          aria-label="终端命令输入"
          placeholder={
            done ? "本关已完成，点击下一关继续" : "输入命令后按 Enter…"
          }
          className="min-w-0 flex-1 bg-transparent font-mono text-[11px] text-[#3c3c3c] caret-[#58cc02] outline-none placeholder:text-[#a0a0a0] disabled:cursor-not-allowed"
        />
        <span className="hidden shrink-0 font-mono text-[8px] text-[#9a9a9a] sm:block">
          Enter 执行 · help 提示 · clear 清屏
        </span>
      </form>

      <div className="flex h-5 shrink-0 items-center gap-1.5 border-t border-[#e5e5e5] px-3 text-[8px] font-bold tracking-[0.08em] text-[#8c8c8c] uppercase">
        <span className="size-1.5 rounded-full bg-[#58cc02]" />
        local simulation · 不会执行真实命令
      </div>
    </section>
  );
}
