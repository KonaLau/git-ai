"use client";

import { Files, GitBranch, ListChecks } from "lucide-react";
import { cn } from "@/lib/utils";
import type { WorkspaceView } from "@/components/game/types";

const views = [
  { id: "explorer", label: "资源管理器", Icon: Files },
  { id: "scm", label: "源代码管理", Icon: GitBranch },
  { id: "quest", label: "任务清单", Icon: ListChecks },
] as const;

export function VSCodeActivityBar({
  view,
  changeCount,
  onChange,
}: {
  view: WorkspaceView;
  changeCount: number;
  onChange: (view: WorkspaceView) => void;
}) {
  return (
    <nav
      aria-label="VS Code 边栏"
      className="hidden w-12 shrink-0 flex-col items-center gap-1 border-r border-[#e2e8db] bg-[#f7faf3] py-2 md:flex"
    >
      {views.map(({ id, label, Icon }) => {
        const active = view === id;

        return (
          <button
            key={id}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={active}
            onClick={() => onChange(id)}
            className={cn(
              "relative flex size-10 items-center justify-center rounded-md text-[#7a8f6c] transition-colors hover:bg-[#eef4e7] hover:text-[#3c3c3c]",
              active && "bg-[#e8ffd6] text-[#2f5c0b]",
            )}
          >
            {active && (
              <span className="absolute top-1.5 bottom-1.5 left-0 w-0.5 rounded-full bg-[#58cc02]" />
            )}
            <Icon className="size-[18px]" strokeWidth={1.7} />
            {id === "scm" && changeCount > 0 && (
              <span className="absolute right-0.5 bottom-0.5 flex size-4 items-center justify-center rounded-full bg-[#58cc02] text-[8px] font-bold text-white">
                {changeCount}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
