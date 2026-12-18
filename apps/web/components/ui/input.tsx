import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

export const fieldStyles =
  "h-10 w-full min-w-0 rounded-md border border-input bg-card px-3 text-base text-card-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive sm:text-sm"

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      data-slot="input"
      className={cn(fieldStyles, className)}
      {...props}
    />
  )
}
