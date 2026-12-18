import { ChevronDown } from "lucide-react"
import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"
import { fieldStyles } from "./input"

export function Select({
  className,
  ...props
}: Omit<ComponentProps<"select">, "multiple" | "size">) {
  return (
    <span className="relative block">
      <select
        className={cn(
          fieldStyles,
          "cursor-pointer appearance-none pe-10",
          className
        )}
        {...props}
      />
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2"
      />
    </span>
  )
}
