// src/shared/ui/skeleton.tsx
//
// Generic loading-placeholder primitive. A pulsing grey block sized via
// Tailwind classes. Compose several to mimic the shape of the content that is
// loading (skeleton screens feel faster than spinners and avoid layout shift).
//
//   <Skeleton className="h-4 w-32" />        // one line
//   <Skeleton className="size-10 rounded-full" />  // avatar

import { cn } from "@/lib/utils";

export function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("animate-pulse rounded-md bg-muted", className)}
      {...props}
    />
  );
}
