import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

export const fieldStyles =
  "h-10 w-full min-w-0 rounded-full border border-border bg-muted px-4 text-base text-card-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive sm:text-sm"

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      data-slot="input"
      className={cn(fieldStyles, className)}
      {...props}
    />
  )
}
