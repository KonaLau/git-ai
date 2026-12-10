"use client";

import {
  AlertTriangle,
  ArrowRight,
  Check,
  Cloud,
  GitCommitHorizontal,
  Lightbulb,
  RotateCcw,
  Terminal,
} from "lucide-react";
import type { GameCommand, GameLevel } from "@/lib/git-game";
import { cn } from "@/lib/utils";

type CommandDeckProps = {
  level: GameLevel;
  step: number;
  done: boolean;
  autoComplete: boolean;
  mistakes: number;
  onRun: (command: GameCommand) => void;
};

export function CommandDeck({
  level,
  step,
  done,
  autoComplete,
  mistakes,
  onRun,
}: CommandDeckProps) {
  return (
    <div className="duo-card p-4 md:p-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold tracking-[0.08em] text-ink-soft uppercase">
            命令卡组
          </p>
          <p className="mt-1 text-[13px] font-normal text-[#4b4b4b]">
            {autoComplete
              ? "完成一项，下面的卡片会自动打勾，不需要点这里。"
              : "选一张卡执行。走错了也有提示。"}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#f0df9a] bg-[#fff8d9] px-2.5 py-1 text-[10px] font-bold text-[#8a6d00]">
          {autoComplete ? (
            <>
              <Check className="size-3" strokeWidth={3} />
              自动完成
            </>
          ) : (
            <>
              <Lightbulb className="size-3" />
              {mistakes} 次提示
            </>
          )}
        </span>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {level.commands.map((command) => {
          const Icon = commandIcon(command);
          const danger = Boolean(command.danger);
          const stepIndex = level.steps.findIndex(
            (item) => item.command === command.command,
          );
          const completed =
            autoComplete && stepIndex >= 0 && stepIndex < step;
          const current = autoComplete && stepIndex === step;
          const status = !autoComplete
            ? null
            : completed
              ? "已完成"
              : current
                ? "当前任务"
                : stepIndex >= 0
                  ? "待完成"
                  : "参考命令";

          const content = (
            <>
              <span
                className={cn(
                  "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl border-2",
                  completed
                    ? "border-[#b8ef8f] bg-white text-[#3f7d12]"
                    : danger
                      ? "border-[#ffd0d0] bg-[#fff1f1] text-duo-red"
                      : "border-line bg-[#f7f9f2] text-ink-soft",
                  !autoComplete &&
                    !danger &&
                    "group-hover:border-[#b8ef8f] group-hover:text-duo-green-dark",
                )}
              >
                {completed ? (
                  <Check className="size-3.5" strokeWidth={3.5} />
                ) : (
                  <Icon className="size-3.5" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span
                  className={cn(
                    "block text-[13px] font-bold",
                    completed ? "text-[#5f6b58]" : "text-ink",
                  )}
                >
                  {command.label}
                </span>
                <code className="mt-0.5 block font-mono text-[10.5px] leading-4 font-normal break-words text-[#6b6b6b]">
                  {command.command}
                </code>
                {status && (
                  <span
                    className={cn(
                      "mt-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-semibold",
                      completed
                        ? "bg-[#e8ffd6] text-[#3f7d12]"
                        : current
                          ? "bg-[#fff8d9] text-[#8a6d00]"
                          : "bg-[#f1f3ee] text-[#87917f]",
                    )}
                  >
                    {completed && <Check className="size-2.5" strokeWidth={3} />}
                    {status}
                  </span>
                )}
              </span>
              {!autoComplete &&
                (danger ? (
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-duo-red/70" />
                ) : (
                  <ArrowRight className="mt-0.5 size-3.5 shrink-0 text-[#c9c9c9] transition-transform group-hover:translate-x-0.5 group-hover:text-duo-green-dark" />
                ))}
            </>
          );

          if (autoComplete) {
            return (
              <div
                key={command.id}
                className={cn(
                  "flex items-start gap-2.5 rounded-2xl border px-3 py-3 transition-colors",
                  completed
                    ? "border-[#b8ef8f] bg-[#f7ffef]"
                    : current
                      ? "border-[#e6d48f] bg-[#fffdf5]"
                      : "border-[#e3e7de] bg-white",
                )}
              >
                {content}
              </div>
            );
          }

          return (
            <button
              key={command.id}
              type="button"
              disabled={done}
              onClick={() => onRun(command)}
              className={cn(
                "group flex items-start gap-2.5 rounded-2xl border-2 border-b-4 bg-white px-3 py-2.5 text-left transition-all",
                danger
                  ? "border-[#ffd0d0] hover:border-[#ff9b9b]"
                  : "border-line hover:-translate-y-0.5 hover:border-[#b8ef8f]",
                done && "cursor-not-allowed opacity-45 hover:translate-y-0",
              )}
            >
              {content}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function commandIcon(command: GameCommand) {
  if (command.command.includes("commit")) return GitCommitHorizontal;
  if (
    command.command.includes("push") ||
    command.command.includes("pull") ||
    command.command.includes("fetch") ||
    command.command.includes("remote")
  ) {
    return Cloud;
  }
  if (
    command.command.includes("reset") ||
    command.command.includes("restore") ||
    command.command.includes("stash")
  ) {
    return RotateCcw;
  }
  return Terminal;
}
