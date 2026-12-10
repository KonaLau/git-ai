"use client";

import { Check, Lock } from "lucide-react";
import type { GameStep } from "@/lib/git-game";
import { cn } from "@/lib/utils";

export function StepProgress({
  steps,
  current,
  done,
  condensed,
}: {
  steps: GameStep[];
  current: number;
  done: boolean;
  condensed: boolean;
}) {
  const completedCount = done ? steps.length : current;
  const percent = Math.round((completedCount / steps.length) * 100);

  return (
    <div className="sticky top-[76px] z-30 lg:top-0">
      <div
        data-scrolled={condensed ? "true" : "false"}
        className={cn(
          "rounded-2xl border-2 backdrop-blur-xl transition-all duration-300",
          condensed
            ? "border-[#c9e4b4] bg-white/95 px-3 py-2 shadow-[0_14px_30px_-24px_rgba(70,163,2,0.75)]"
            : "border-line bg-white/86 px-3.5 py-3 shadow-none",
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-center gap-1.5 text-[10px] font-extrabold tracking-[0.08em] text-ink-soft uppercase">
            <span className="size-1.5 rounded-full bg-duo-green" />
            关卡流程
          </p>
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[9px] font-bold transition-colors",
              done
                ? "bg-duo-green-soft text-duo-green-dark"
                : "bg-[#fff8d9] text-[#8a6d00]",
            )}
          >
            {done ? "全部完成" : `第 ${current + 1} / ${steps.length} 步`}
          </span>
        </div>

        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#edf2e8]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-duo-green to-[#9ddf5e] transition-[width] duration-500"
            style={{ width: `${percent}%` }}
          />
        </div>

        <ol className="mt-2 flex gap-1.5 overflow-x-auto pb-0.5">
          {steps.map((step, index) => {
            const completed = done || index < current;
            const active = !done && index === current;
            const locked = !completed && !active;

            return (
              <li
                key={`${step.label}-${index}`}
                aria-current={active ? "step" : undefined}
                data-locked={locked || undefined}
                title={locked ? "完成上一步后自动解锁" : step.teaser}
                className={cn(
                  "flex min-w-[8.25rem] flex-1 items-center gap-1.5 rounded-xl border px-2 py-1.5 transition-colors",
                  completed
                    ? "border-[#c9e4b4] bg-[#f7ffef]"
                    : active
                      ? "border-[#ebd26e] bg-[#fffdf2]"
                      : "border-[#e7eae3] bg-[#f8faf5] opacity-70",
                )}
              >
                <span
                  className={cn(
                    "flex size-5 shrink-0 items-center justify-center rounded-full text-[9px] font-extrabold",
                    completed
                      ? "bg-duo-green text-white"
                      : active
                        ? "bg-duo-yellow text-[#5c4300]"
                        : "bg-[#e8ece3] text-[#93a089]",
                  )}
                >
                  {completed ? (
                    <Check className="size-3" strokeWidth={3.5} />
                  ) : locked ? (
                    <Lock className="size-2.5" />
                  ) : (
                    index + 1
                  )}
                </span>
                <span
                  className={cn(
                    "min-w-0 truncate text-[10px] font-bold",
                    completed
                      ? "text-[#4f6b3d]"
                      : active
                        ? "text-ink"
                        : "text-[#87917f]",
                  )}
                >
                  {step.label}
                </span>
              </li>
            );
          })}
        </ol>

        <p
          className={cn(
            "overflow-hidden text-[9px] font-semibold text-ink-soft transition-all duration-300",
            condensed ? "mt-0 max-h-0 opacity-0" : "mt-1.5 max-h-4 opacity-100",
          )}
        >
          {done
            ? "本关流程已完成。"
            : `当前：${steps[current]?.label ?? "已完成"}，完成这一项后下一步会自动解锁。`}
        </p>
      </div>
    </div>
  );
}
