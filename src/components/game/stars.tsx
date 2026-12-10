import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function Stars({
  count,
  className,
}: {
  count: number;
  className?: string;
}) {
  return (
    <span
      className={cn("flex items-center gap-0.5", className)}
      aria-label={`${count} 颗星`}
    >
      {[0, 1, 2].map((index) => (
        <Star
          key={index}
          className={cn(
            "size-3.5",
            index < count
              ? "fill-duo-yellow text-duo-yellow-dark"
              : "text-[#d9d9d9]",
          )}
        />
      ))}
    </span>
  );
}
