"use client"

import { Toast } from "@base-ui/react/toast"
import { X } from "lucide-react"
import type { ReactNode } from "react"
import { Button } from "./button"

export const useToast = Toast.useToastManager

function ToastList() {
  const { toasts } = useToast()
  return (
    <Toast.Portal>
      <Toast.Viewport className="fixed inset-x-4 bottom-4 z-50 flex flex-col gap-2 sm:left-auto sm:w-80">
        {toasts.map((toast) => (
          <Toast.Root
            key={toast.id}
            toast={toast}
            className="flex items-center gap-3 rounded-lg border bg-popover p-3 text-sm text-popover-foreground shadow-sm data-ending-style:opacity-0 data-limited:hidden data-starting-style:opacity-0 motion-safe:transition-opacity motion-safe:duration-400"
          >
            <div className="min-w-0 flex-1 wrap-anywhere">
              <Toast.Title className="font-medium" />
              {toast.description && (
                <Toast.Description className="text-muted-foreground" />
              )}
            </div>
            <Toast.Close
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Dismiss notification"
                />
              }
            >
              <X aria-hidden />
            </Toast.Close>
          </Toast.Root>
        ))}
      </Toast.Viewport>
    </Toast.Portal>
  )
}

export function ToastProvider({ children }: { children: ReactNode }) {
  return (
    <Toast.Provider>
      {children}
      <ToastList />
    </Toast.Provider>
  )
}
