"use client"

import { Menu } from "@base-ui/react/menu"
import { Check } from "lucide-react"
import type { ReactNode } from "react"

export const DropdownMenu = Menu.Root
export const DropdownMenuTrigger = Menu.Trigger
export const DropdownMenuRadioGroup = Menu.RadioGroup

export function DropdownMenuContent({ children }: { children: ReactNode }) {
  return (
    <Menu.Portal>
      <Menu.Positioner className="z-50" align="end" sideOffset={6}>
        <Menu.Popup className="min-w-40 rounded-lg border bg-popover p-1 text-popover-foreground shadow-sm outline-none">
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
      className="flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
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
      className="cursor-pointer rounded-md px-3 py-2 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:opacity-50"
    >
      {children}
    </Menu.Item>
  )
}
