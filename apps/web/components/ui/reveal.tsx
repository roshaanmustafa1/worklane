"use client"

import { Collapsible } from "@base-ui/react/collapsible"
import { useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"

/** A section that slides and fades open, and closed again, instead of popping. */
export function Reveal({
  open,
  children,
}: {
  open: boolean
  children: ReactNode
}) {
  // Clipped only while it moves, so menus inside can reach past its edges.
  const [settled, setSettled] = useState(open)
  if (!open && settled) setSettled(false)
  return (
    <Collapsible.Root open={open} className="contents">
      <Collapsible.Panel
        onTransitionEnd={(event) => {
          if (open && event.target === event.currentTarget) setSettled(true)
        }}
        className={cn(
          "h-(--collapsible-panel-height) data-ending-style:mb-0! data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:mb-0! data-starting-style:h-0 data-starting-style:opacity-0 motion-safe:transition-[height,margin,opacity] motion-safe:duration-400 motion-safe:ease-out",
          !settled && "motion-safe:overflow-clip"
        )}
      >
        {children}
      </Collapsible.Panel>
    </Collapsible.Root>
  )
}
