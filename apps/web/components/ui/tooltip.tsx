"use client"

import { Tooltip as Primitive } from "@base-ui/react/tooltip"
import { useId, useState, type ReactElement, type ReactNode } from "react"

export function Tooltip({
  children,
  content,
}: {
  children: ReactElement
  content: ReactNode
}) {
  const id = useId()
  const [open, setOpen] = useState(false)
  return (
    <Primitive.Root open={open} onOpenChange={setOpen}>
      <Primitive.Trigger
        render={children}
        aria-describedby={open ? id : undefined}
      />
      <Primitive.Portal>
        <Primitive.Positioner sideOffset={8} className="z-50">
          <Primitive.Popup
            id={id}
            role="tooltip"
            className="max-w-xs rounded-md bg-foreground px-3 py-1.5 text-xs text-background"
          >
            {content}
          </Primitive.Popup>
        </Primitive.Positioner>
      </Primitive.Portal>
    </Primitive.Root>
  )
}
