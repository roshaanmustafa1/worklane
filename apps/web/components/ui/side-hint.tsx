import type { ReactElement } from "react"
import { Tooltip } from "@base-ui/react/tooltip"

/**
 * An instant label beside an icon control. It is portalled, so a scrolling
 * parent cannot clip it. The control keeps its own accessible name.
 */
export function SideHint({
  label,
  children,
}: {
  label: string
  children: ReactElement<Record<string, unknown>>
}) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger delay={0} render={children} />
      <Tooltip.Portal>
        <Tooltip.Positioner side="right" sideOffset={8} className="z-50">
          <Tooltip.Popup className="rounded-md bg-foreground px-2 py-1 text-xs font-medium whitespace-nowrap text-background shadow-raised">
            {label}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}
