import { Check } from "lucide-react";
import type { GameLevel } from "@/lib/git-game";
import { cn } from "@/lib/utils";

export function QuestPanel({
  level,
  step,
}: {
  level: GameLevel;
  step: number;
}) {
  return (
    <div>
      <div className="flex items-center justify-between px-1">
        <p className="text-[9px] font-extrabold tracking-[0.16em] text-[#7a8f6c] uppercase">
          任务清单
        </p>
        <span className="text-[9px] font-bold text-[#7a8f6c]">
          {Math.min(step, level.steps.length)}/{level.steps.length}
        </span>
      </div>

      <ol className="mt-2 space-y-1">
        {level.steps.map((item, index) => {
          const completed = index < step;
          const current = index === step;

          return (
            <li
              key={`${item.command}-${index}`}
              className={cn(
                "flex items-start gap-2 rounded-lg px-2 py-2 transition-colors",
                current && "bg-[#e8ffd6]",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border text-[8px] font-bold",
                  completed
                    ? "border-[#b8ef8f] bg-white text-[#3f7d12]"
                    : current
                      ? "border-[#58cc02] bg-[#58cc02] text-white"
                      : "border-[#d9d9d9] text-[#8c8c8c]",
                )}
              >
                {completed ? (
                  <Check className="size-2.5" strokeWidth={3.5} />
                ) : (
                  index + 1
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    "text-[11px] leading-4 font-bold",
                    completed
                      ? "text-[#8c8c8c] line-through"
                      : current
                        ? "text-[#2f5c0b]"
                        : "text-[#4b4b4b]",
                  )}
                >
                  {item.label}
                </p>
                <p className="mt-0.5 text-[9px] leading-3.5 text-[#7a7a7a]">
                  {item.teaser}
                </p>
              </div>
              {current && (
                <span className="rounded-full bg-[#58cc02] px-1.5 py-0.5 text-[7px] font-extrabold tracking-[0.08em] text-white uppercase">
                  Now
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
