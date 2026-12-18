import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      aria-hidden
      data-slot="skeleton"
      className={cn(
        "rounded-md bg-border motion-safe:animate-pulse",
        className
      )}
      {...props}
    />
  )
}
