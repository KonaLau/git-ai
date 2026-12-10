import { Badge } from "@/components/ui/badge";
import { Check, FolderGit2, Lightbulb, MapPin } from "lucide-react";
import type { GameLevel } from "@/lib/git-game";

type LevelIntroProps = {
  level: GameLevel;
  stage: number;
  done: boolean;
};

export function LevelIntro({ level, stage, done }: LevelIntroProps) {
  return (
    <div className="duo-card relative overflow-hidden p-5 md:p-6">
      <div
        aria-hidden
        className="game-float pointer-events-none absolute -top-16 -right-10 size-48 rounded-full bg-duo-green/15 blur-3xl"
      />

      <div className="relative">
        <div className="flex flex-wrap items-center gap-2">
          <Badge className="rounded-full border-2 border-[#b8ef8f] bg-duo-green-soft px-2.5 py-1 text-[10px] font-bold tracking-[0.06em] text-duo-green-dark uppercase">
            Stage {String(stage).padStart(2, "0")}
          </Badge>
          <span className="text-[10px] font-bold tracking-[0.08em] text-ink-soft uppercase">
            {level.chapter}
          </span>
          {level.real && (
            <Badge className="rounded-full border-2 border-[#b6d9ff] bg-[#f2f9ff] px-2.5 py-1 text-[10px] font-bold tracking-[0.06em] text-[#0b6ea8] uppercase">
              <FolderGit2 className="size-3" /> 真实仓库
            </Badge>
          )}
          {done && (
            <Badge className="rounded-full border-2 border-[#b8ef8f] bg-white px-2.5 py-1 text-[10px] font-bold tracking-[0.06em] text-duo-green-dark uppercase">
              <Check className="size-3" strokeWidth={3} /> 已通关
            </Badge>
          )}
        </div>

        <h1 className="mt-3 max-w-2xl text-[clamp(1.75rem,3.2vw,2.55rem)] leading-[1.15] font-extrabold tracking-[-0.02em] text-ink">
          {level.title}
        </h1>
        <p className="mt-1.5 text-[15px] font-semibold text-ink-soft">
          {level.subtitle}
        </p>
        <p className="mt-3 max-w-3xl text-[14px] leading-7 font-normal text-[#4b4b4b]">
          {level.scene}
        </p>

        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border-2 border-[#b8ef8f] bg-duo-green-soft px-3.5 py-3">
          <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-white text-duo-green-dark">
            <Lightbulb className="size-3.5" />
          </span>
          <div>
            <p className="text-[10px] font-bold tracking-[0.08em] text-duo-green-dark uppercase">
              本关目标
            </p>
            <p className="mt-1 text-[13px] leading-6 font-medium text-[#365c12]">
              {level.goal}
            </p>
          </div>
        </div>

        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#f1f3ee] px-2.5 py-1 font-mono text-[10px] font-semibold text-ink-soft">
          <MapPin className="size-3" />
          {level.branch}
        </p>
      </div>
    </div>
  );
}
