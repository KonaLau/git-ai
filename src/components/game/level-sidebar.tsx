"use client";

import {
  Check,
  GitMerge,
  Lightbulb,
  Lock,
  Play,
  Tag,
  Trophy,
} from "lucide-react";
import {
  levels,
  type GameLevel,
} from "@/lib/git-game";
import { cn } from "@/lib/utils";
import { Stars } from "@/components/game/stars";
import type { LevelResult } from "@/components/game/types";

const futureChapters = [
  {
    title: "变基与拣选",
    note: "rebase / cherry-pick",
    Icon: GitMerge,
  },
  {
    title: "发布与标签",
    note: "tag / release",
    Icon: Tag,
  },
  {
    title: "冲突诊所",
    note: "merge conflict",
    Icon: Lightbulb,
  },
];

type LevelSidebarProps = {
  levelIndex: number;
  unlocked: number;
  results: Record<string, LevelResult>;
  onSelect: (index: number) => void;
};

export function LevelSidebar({
  levelIndex,
  unlocked,
  results,
  onSelect,
}: LevelSidebarProps) {
  const completedCount = Object.keys(results).length;

  return (
    <aside className="min-w-0 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:pr-2">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold tracking-[0.08em] text-ink-soft uppercase">
          我的旅程
        </p>
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-ink-soft">
          <Trophy className="size-3.5 text-duo-yellow-dark" />
          {completedCount}/{levels.length}
        </span>
      </div>

      <div className="mt-3 flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible">
        {levels.map((level, index) => (
          <LevelCard
            key={level.id}
            level={level}
            index={index}
            active={index === levelIndex}
            unlocked={index < unlocked}
            result={results[level.id]}
            onSelect={() => onSelect(index)}
          />
        ))}
      </div>

      <div className="mt-5 hidden lg:block">
        <p className="text-[10px] font-bold tracking-[0.08em] text-ink-soft uppercase">
          后续章节
        </p>
        <div className="mt-2 space-y-1.5">
          {futureChapters.map(({ title, note, Icon }) => (
            <div
              key={title}
              className="flex items-center gap-2 rounded-xl border-2 border-dashed border-line px-3 py-2 text-ink-soft"
            >
              <Icon className="size-3.5 shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] font-bold">{title}</p>
                <p className="font-mono text-[9px]">{note}</p>
              </div>
              <Lock className="ml-auto size-3" />
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}

function LevelCard({
  level,
  index,
  active,
  unlocked,
  result,
  onSelect,
}: {
  level: GameLevel;
  index: number;
  active: boolean;
  unlocked: boolean;
  result?: LevelResult;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      disabled={!unlocked}
      onClick={onSelect}
      className={cn(
        "group flex min-w-[176px] items-start gap-2.5 rounded-2xl border-2 border-b-4 p-3 text-left transition-all lg:min-w-0",
        active
          ? "border-duo-green bg-duo-green-soft shadow-[0_3px_0_#9fdd6d]"
          : "border-line bg-white hover:-translate-y-0.5 hover:border-[#b8ef8f]",
        !unlocked && "cursor-not-allowed opacity-55 hover:translate-y-0",
      )}
    >
      <span
        className={cn(
          "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-[10px]",
          active
            ? "border-duo-green-dark bg-duo-green text-white"
            : result
              ? "border-[#b8ef8f] bg-white text-duo-green-dark"
              : "border-line text-ink-soft",
        )}
      >
        {result ? (
          <Check className="size-3.5" strokeWidth={3.5} />
        ) : unlocked ? (
          <Play className="size-3 fill-current" />
        ) : (
          <Lock className="size-3" />
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-[9.5px] font-bold tracking-[0.06em] text-ink-soft uppercase">
          0{index + 1} · {level.chapter}
        </span>
        <span className="mt-1 block text-[15px] leading-snug font-bold text-ink">
          {level.title}
        </span>
        {result ? (
          <Stars count={result.stars} className="mt-1.5" />
        ) : (
          <span className="mt-1 block text-[11px] font-normal text-ink-soft">
            {unlocked ? "可以挑战" : "完成上一关解锁"}
          </span>
        )}
      </span>
    </button>
  );
}
