"use client";

import { ArrowRight, Sparkles, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { GameButton } from "@/components/game/game-button";
import { Stars } from "@/components/game/stars";
import type { GameLevel } from "@/lib/git-game";
import type { LevelResult } from "@/components/game/types";

type ResultBannerProps = {
  level: GameLevel;
  result: LevelResult;
  nextLevel?: GameLevel;
  onNext: () => void;
};

export function ResultBanner({
  level,
  result,
  nextLevel,
  onNext,
}: ResultBannerProps) {
  return (
    <div className="game-pop relative overflow-hidden rounded-2xl border-2 border-b-4 border-[#b8ef8f] bg-duo-green-soft p-4">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-14 -right-8 size-40 rounded-full bg-duo-yellow/20 blur-3xl"
      />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full border-b-4 border-duo-green-dark bg-duo-green text-white">
          <Trophy className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold tracking-[0.08em] text-duo-green-dark uppercase">
            Level clear
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-extrabold tracking-tight text-ink">
              这一关，过了。
            </h2>
            <Stars count={result.stars} />
          </div>
          <p className="mt-1 text-[13px] leading-6 font-normal text-[#365c12]">
            {level.success}
          </p>
        </div>
        <div className="flex items-center gap-3 sm:flex-col sm:items-end">
          {nextLevel ? (
            <GameButton
              type="button"
              onClick={onNext}
              className="h-10 px-4 text-[11px]"
            >
              去下一关 <ArrowRight />
            </GameButton>
          ) : (
            <Badge className="rounded-full border-2 border-[#b8ef8f] bg-white px-2.5 py-1 text-[9px] font-bold text-duo-green-dark">
              <Sparkles /> 主线已通关
            </Badge>
          )}
        </div>
      </div>
    </div>
  );
}
