"use client";

import { GitBranch, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

type GameHeaderProps = {
  onReset: () => void;
};

export function GameHeader({ onReset }: GameHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b-2 border-line bg-white/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[90rem] flex-wrap items-center gap-3 px-4 py-3 md:px-6">
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl border-b-4 border-duo-green-dark bg-duo-green text-white">
            <GitBranch className="size-5" strokeWidth={2.6} />
          </span>
          <div>
            <p className="text-xl leading-none font-extrabold tracking-tight text-ink">
              git quest<span className="text-duo-green">.</span>
            </p>
            <p className="mt-1 text-[10px] font-semibold tracking-[0.08em] text-ink-soft uppercase">
              边玩边学
            </p>
          </div>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onReset}
            aria-label="重新开始游戏"
            className="size-9 rounded-2xl border-2 border-line bg-white text-ink-soft shadow-none hover:bg-[#f7f9f2]"
          >
            <RotateCcw />
          </Button>
        </div>
      </div>
    </header>
  );
}
