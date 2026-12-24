"use client"

import { Menu } from "@base-ui/react/menu"
import { Check } from "lucide-react"
import type { ReactNode } from "react"

export const DropdownMenu = Menu.Root
export const DropdownMenuTrigger = Menu.Trigger
export const DropdownMenuRadioGroup = Menu.RadioGroup

export function DropdownMenuContent({
  children,
  align = "end",
}: {
  children: ReactNode
  align?: "start" | "end"
}) {
  return (
    <Menu.Portal>
      <Menu.Positioner className="z-50" align={align} sideOffset={6}>
        <Menu.Popup className="max-h-(--available-height) min-w-44 origin-(--transform-origin) overflow-y-auto rounded-2xl border bg-popover p-1.5 text-popover-foreground shadow-xl outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-safe:transition-[opacity,scale] motion-safe:duration-250 motion-safe:ease-out">
          {children}
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  )
}

export function DropdownMenuRadioItem({
  value,
  children,
}: {
  value: string
  children: ReactNode
}) {
  return (
    <Menu.RadioItem
      closeOnClick
      value={value}
      className="flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
    >
      {children}
      <Menu.RadioItemIndicator>
        <Check className="size-4" aria-hidden />
      </Menu.RadioItemIndicator>
    </Menu.RadioItem>
  )
}

export function DropdownMenuItem({
  onClick,
  disabled,
  children,
}: {
  onClick: () => void
  disabled?: boolean
  children: ReactNode
}) {
  return (
    <Menu.Item
      onClick={onClick}
      disabled={disabled}
      className="cursor-pointer rounded-xl px-3 py-2 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:opacity-50"
    >
      {children}
    </Menu.Item>
  )
}
