"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { WorkspaceEditor } from "@/components/workspace/workspace-editor";
import { WorkspaceOnboarding } from "@/components/workspace/workspace-onboarding";
import type { WorkspaceSession } from "@/lib/workspace-types";
import { cn } from "@/lib/utils";

export function WorkspaceShell({
  embedded = false,
  onSessionChange,
  onStatusChange,
  externalCommand,
  onCommandExecuted,
}: {
  embedded?: boolean;
  onSessionChange?: (session: WorkspaceSession | null) => void;
  onStatusChange?: Parameters<typeof WorkspaceEditor>[0]["onStatusChange"];
  externalCommand?: Parameters<typeof WorkspaceEditor>[0]["externalCommand"];
  onCommandExecuted?: Parameters<typeof WorkspaceEditor>[0]["onCommandExecuted"];
}) {
  const [session, setSession] = useState<WorkspaceSession | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refreshSession = useCallback(async () => {
    try {
      const response = await fetch("/api/workspace?resource=session", {
        cache: "no-store",
      });
      const data: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          data &&
            typeof data === "object" &&
            "error" in data &&
            typeof (data as { error: unknown }).error === "string"
            ? (data as { error: string }).error
            : "读取工作区失败。",
        );
      }
      const nextSession = data as WorkspaceSession;
      setSession(nextSession);
      onSessionChange?.(nextSession);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "读取工作区失败。");
    }
  }, [onSessionChange]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refreshSession();
  }, [refreshSession]);

  if (error) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center gap-2 bg-[#fbfcf8] px-4 text-center",
          embedded ? "h-[560px]" : "min-h-[100dvh]",
        )}
      >
        <p className="text-[13px] font-extrabold text-ink">无法读取工作区</p>
        <p className="max-w-md text-[10px] font-semibold text-[#b45309]">
          {error}
        </p>
        <button
          type="button"
          onClick={() => void refreshSession()}
          className="mt-2 rounded-lg border-2 border-line bg-white px-3 py-1.5 text-[10px] font-bold text-ink"
        >
          重试
        </button>
      </div>
    );
  }

  if (!session) {
    return (
      <div
        className={cn(
          "flex items-center justify-center gap-2 bg-[#fbfcf8] text-[11px] font-bold text-ink-soft",
          embedded ? "h-[560px]" : "min-h-[100dvh]",
        )}
      >
        <Loader2 className="size-4 animate-spin text-duo-green-dark" />
        正在读取项目目录…
      </div>
    );
  }

  if (!session.root || !session.isRepo) {
    return (
      <WorkspaceOnboarding
        embedded={embedded}
        onReady={() => void refreshSession()}
      />
    );
  }

  return (
    <WorkspaceEditor
      embedded={embedded}
      onStatusChange={onStatusChange}
      onWorkspaceChanged={() => void refreshSession()}
      externalCommand={externalCommand}
      onCommandExecuted={onCommandExecuted}
    />
  );
}
