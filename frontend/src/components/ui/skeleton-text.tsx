import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

export function SkeletonText({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex w-full min-w-0 max-w-xs flex-col gap-2",
        className
      )}
    >
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-3/4" />
    </div>
  );
}
