"use client"

import { ChevronDown } from "lucide-react"
import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"
import { fieldStyles } from "./input"

export function Select({
  className,
  onKeyDown,
  ...props
}: Omit<ComponentProps<"select">, "multiple" | "size">) {
  return (
    <span className="relative block has-[select:open]:[&>svg]:rotate-180">
      <select
        className={cn(fieldStyles, "ui-select cursor-pointer pe-10", className)}
        {...props}
        onKeyDown={(event) => {
          // Escape closes an open list only, not the dialog around it.
          if (
            event.key === "Escape" &&
            CSS.supports("selector(:open)") &&
            event.currentTarget.matches(":open")
          )
            event.stopPropagation()
          onKeyDown?.(event)
        }}
      />
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground motion-safe:transition-transform motion-safe:duration-250"
      />
    </span>
  )
}
