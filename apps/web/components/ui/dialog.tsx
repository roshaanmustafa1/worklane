"use client"

import { Dialog as Primitive } from "@base-ui/react/dialog"
import { X } from "lucide-react"
import type { ReactNode } from "react"
import { Button } from "./button"
import { cn } from "@/lib/utils"

export const Dialog = Primitive.Root
export const DialogTrigger = Primitive.Trigger
export const DialogClose = Primitive.Close

export function DialogContent({
  title,
  description,
  children,
  className,
  bare = false,
}: {
  title: ReactNode
  description: ReactNode
  children: ReactNode
  className?: string | undefined
  /** The content draws its own header; the title is only read aloud. */
  bare?: boolean
}) {
  return (
    <Primitive.Portal>
      <Primitive.Backdrop className="fixed inset-0 z-40 bg-scrim/60 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-safe:transition-opacity motion-safe:duration-400" />
      <Primitive.Popup
        className={cn(
          "fixed inset-x-4 top-1/2 z-50 mx-auto max-h-5/6 max-w-md -translate-y-1/2 overflow-auto rounded-3xl border bg-popover p-6 text-popover-foreground shadow-2xl data-ending-style:scale-[0.97] data-ending-style:opacity-0 data-starting-style:scale-[0.97] data-starting-style:opacity-0 motion-safe:transition-[opacity,scale] motion-safe:duration-400 motion-safe:ease-out",
          bare &&
            "top-[12vh] max-w-xl translate-y-0 overflow-hidden rounded-2xl p-0 shadow-raised",
          className
        )}
      >
        <Primitive.Title
          className={
            bare
              ? "sr-only"
              : "pe-9 text-lg font-semibold tracking-tight wrap-anywhere"
          }
        >
          {title}
        </Primitive.Title>
        <Primitive.Description
          className={
            bare
              ? "sr-only"
              : "mt-2 mb-6 text-sm leading-6 text-muted-foreground"
          }
        >
          {description}
        </Primitive.Description>
        {children}
        {!bare && (
          <Primitive.Close
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Close dialog"
                className="absolute end-4 top-4"
              />
            }
          >
            <X aria-hidden />
          </Primitive.Close>
        )}
      </Primitive.Popup>
    </Primitive.Portal>
  )
}
