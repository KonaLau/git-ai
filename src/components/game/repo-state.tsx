import { GitBranch } from "lucide-react";
import type { GameLevel, RepoSnapshot } from "@/lib/git-game";

export function RepoState({
  level,
  snapshot,
}: {
  level: GameLevel;
  snapshot: RepoSnapshot;
}) {
  const behind = snapshot.behind ?? 0;
  const branch = snapshot.branch ?? level.branch;
  const remoteValue = behind > 0 ? behind : snapshot.ahead;
  const remoteLabel = behind > 0 ? "落后远端" : "待推送";

  return (
    <div>
      <div className="flex items-center gap-1.5 px-1 text-[10px] font-bold text-[#4b4b4b]">
        <GitBranch className="size-3 text-duo-green-dark" />
        {branch}
        <span className="ml-auto text-[9px] text-[#8c8c8c]">
          HEAD {snapshot.head}
        </span>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-1.5">
        <Stat label="工作区" value={snapshot.working} />
        <Stat label="暂存区" value={snapshot.staged} />
        <Stat label="本地提交" value={snapshot.commits} />
        <Stat label={remoteLabel} value={remoteValue} />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-[#e5e5e5] bg-white px-2 py-1.5">
      <p className="text-[8px] font-bold tracking-[0.08em] text-[#7a8f6c] uppercase">
        {label}
      </p>
      <p className="mt-0.5 font-mono text-lg leading-none font-bold text-[#3c3c3c]">
        {value}
      </p>
    </div>
  );
}
