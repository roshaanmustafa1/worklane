import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"
import { fieldStyles } from "./input"

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        fieldStyles,
        "h-auto min-h-28 resize-y rounded-2xl py-2.5",
        className
      )}
      {...props}
    />
  )
}
