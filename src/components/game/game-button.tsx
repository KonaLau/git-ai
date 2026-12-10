import * as React from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type GameButtonTone = "green" | "blue" | "yellow" | "white" | "ghost";

const tones: Record<GameButtonTone, string> = {
  green:
    "border-duo-green-dark bg-duo-green text-white hover:bg-[#61d800]",
  blue: "border-duo-blue-dark bg-duo-blue text-white hover:bg-[#2fbdf8]",
  yellow:
    "border-duo-yellow-dark bg-duo-yellow text-[#5c4300] hover:bg-[#ffd21f]",
  white: "border-[#dcdcdc] bg-white text-ink hover:bg-[#f7f9f2]",
  ghost:
    "border-transparent bg-transparent text-ink-soft hover:bg-[#f0f4ea]",
};

export function GameButton({
  tone = "green",
  className,
  ...props
}: React.ComponentProps<typeof Button> & { tone?: GameButtonTone }) {
  return (
    <Button
      className={cn(
        "h-11 rounded-2xl border-0 border-b-4 px-5 text-sm font-bold tracking-normal transition-all active:translate-y-0.5 active:border-b-2 disabled:opacity-45",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
