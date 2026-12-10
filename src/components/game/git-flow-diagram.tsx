"use client";

import { ArrowDown, GitBranch } from "lucide-react";
import type {
  GitFlow,
  GitFlowStep,
  GitFlowTone,
} from "@/lib/workspace-types";
import { cn } from "@/lib/utils";

const tones: Record<
  GitFlowTone,
  { card: string; badge: string; arrow: string }
> = {
  start: {
    card: "border-[#b8ef8f] bg-[#f4ffe9]",
    badge: "bg-duo-green text-white",
    arrow: "text-[#8ecb62]",
  },
  cmd: {
    card: "border-[#b6d9ff] bg-[#f2f9ff]",
    badge: "bg-[#1899d6] text-white",
    arrow: "text-[#8fc6eb]",
  },
  box: {
    card: "border-[#dfe6d7] bg-white",
    badge: "bg-[#e8eee1] text-[#5f6b58]",
    arrow: "text-[#b5c0ad]",
  },
  end: {
    card: "border-[#b8ef8f] bg-[#e8ffd6]",
    badge: "bg-duo-green-dark text-white",
    arrow: "text-[#8ecb62]",
  },
  warn: {
    card: "border-[#ffd0ad] bg-[#fff7ef]",
    badge: "bg-[#ff9600] text-white",
    arrow: "text-[#e3b174]",
  },
};

export function GitFlowDiagram({ flow }: { flow: GitFlow }) {
  return (
    <div className="space-y-2">
      <div className="flex items-start gap-1.5">
        <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-lg bg-duo-green-soft text-duo-green-dark">
          <GitBranch className="size-3" />
        </span>
        <div className="min-w-0">
          <p className="text-[14px] leading-5 font-semibold text-ink">
            {flow.title}
          </p>
        </div>
      </div>

      <div>
        {flow.steps.map((step, index) => (
          <div key={`${step.label}-${index}`}>
            <FlowStepCard step={step} index={index} />
            {index < flow.steps.length - 1 && (
              <div className="flex justify-center py-0.5">
                <ArrowDown
                  className={cn("size-3.5", tones[step.tone].arrow)}
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function FlowStepCard({
  step,
  index,
}: {
  step: GitFlowStep;
  index: number;
}) {
  const tone = tones[step.tone] ?? tones.box;

  return (
    <div className={cn("rounded-xl border px-3 py-2", tone.card)}>
      <div className="flex items-center gap-1.5">
        <span
          className={cn(
            "flex size-5 shrink-0 items-center justify-center rounded-full text-[9px] font-semibold",
            tone.badge,
          )}
        >
          {index + 1}
        </span>
        <p className="min-w-0 flex-1 text-[13px] leading-5 font-semibold text-ink">
          {step.label}
        </p>
      </div>

      {step.detail && (
        <p className="mt-1 pl-6.5 text-[12.5px] leading-5 font-normal text-ink-soft">
          {step.detail}
        </p>
      )}

      {step.command && (
        <code className="mt-1.5 ml-6.5 block rounded-md border border-[#dfe6d7] bg-[#fbfcf8] px-2 py-1 font-mono text-[12.5px] leading-5 break-all text-[#2f5c0b]">
          {step.command}
        </code>
      )}
    </div>
  );
}
