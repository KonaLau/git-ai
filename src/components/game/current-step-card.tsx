"use client";

import { ArrowRight, Lightbulb, Play } from "lucide-react";
import { GameButton } from "@/components/game/game-button";
import type { GameStep } from "@/lib/git-game";

export function CurrentStepCard({
  step,
  index,
  total,
  action,
  waitingLabel,
}: {
  step: GameStep;
  index: number;
  total: number;
  action?: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
  };
  waitingLabel?: string;
}) {
  return (
    <section className="duo-card relative overflow-hidden p-4 md:p-5">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-12 -right-10 size-36 rounded-full bg-duo-yellow/15 blur-3xl"
      />
      <div className="relative">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-duo-yellow px-2.5 py-1 text-[9px] font-extrabold tracking-[0.08em] text-[#5c4300] uppercase">
            当前步骤 {index + 1} / {total}
          </span>
          <span className="text-[10px] font-bold tracking-[0.06em] text-ink-soft uppercase">
            {step.teaser}
          </span>
        </div>

        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-extrabold tracking-tight text-ink">
              {step.label}
            </h2>
            <code className="mt-2 block w-fit max-w-full overflow-x-auto rounded-lg border border-[#dfe6d7] bg-[#f7faf3] px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[#2f5c0b]">
              {step.command}
            </code>
          </div>

          {action ? (
            <GameButton
              type="button"
              onClick={action.onClick}
              disabled={action.disabled}
              className="h-10 shrink-0 px-4 text-[11px]"
            >
              <Play className="size-3.5" fill="currentColor" />
              {action.label}
              <ArrowRight className="size-3.5" />
            </GameButton>
          ) : (
            <span className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border-2 border-[#ebd26e] bg-[#fff8d9] px-3 text-[10px] font-bold text-[#8a6d00]">
              <span className="size-1.5 animate-pulse rounded-full bg-[#d5a600]" />
              {waitingLabel ?? "等待操作自动完成"}
            </span>
          )}
        </div>

        <div className="mt-3 flex items-start gap-2 rounded-xl bg-[#f7faf3] px-3 py-2">
          <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-duo-green-dark" />
          <p className="text-[11px] leading-5 font-medium text-[#56624d]">
            {step.note}
          </p>
        </div>
      </div>
    </section>
  );
}
