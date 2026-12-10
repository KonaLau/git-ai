"use client";

import { X } from "lucide-react";
import { WorkspaceFileIcon } from "@/components/workspace/workspace-file-icon";
import { cn } from "@/lib/utils";

export type WorkspaceTabItem = {
  path: string;
  dirty: boolean;
};

export function WorkspaceTabs({
  tabs,
  activePath,
  onSelect,
  onClose,
}: {
  tabs: WorkspaceTabItem[];
  activePath?: string;
  onSelect: (path: string) => void;
  onClose: (path: string) => void;
}) {
  if (tabs.length === 0) return null;

  return (
    <div className="flex h-9 shrink-0 items-stretch overflow-x-auto border-b border-line bg-[#eef4e7]">
      {tabs.map((tab) => {
        const name = tab.path.slice(tab.path.lastIndexOf("/") + 1);
        const active = tab.path === activePath;

        return (
          <div
            key={tab.path}
            className={cn(
              "group flex min-w-0 max-w-56 shrink-0 items-center border-r border-line",
              active
                ? "border-t-2 border-t-duo-green bg-white"
                : "border-t-2 border-t-transparent text-ink-soft hover:bg-white/60",
            )}
          >
            <button
              type="button"
              onClick={() => onSelect(tab.path)}
              title={tab.path}
              className="flex min-w-0 flex-1 items-center gap-1.5 py-2 pl-2.5 text-left"
            >
              <WorkspaceFileIcon path={tab.path} />
              <span
                className={cn(
                  "truncate text-[11px] font-semibold",
                  active ? "text-ink" : "text-ink-soft",
                )}
              >
                {name}
              </span>
              {tab.dirty && (
                <span
                  className="size-1.5 shrink-0 rounded-full bg-[#e2a400]"
                  aria-label="未保存"
                />
              )}
            </button>
            <button
              type="button"
              onClick={() => onClose(tab.path)}
              aria-label={`关闭 ${name}`}
              className={cn(
                "mr-1 flex size-5 shrink-0 items-center justify-center rounded text-ink-soft hover:bg-[#e8eee1] hover:text-ink",
                !tab.dirty && "opacity-0 group-hover:opacity-100",
              )}
            >
              <X className="size-3" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
