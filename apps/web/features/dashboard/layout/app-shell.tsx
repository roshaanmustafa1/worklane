import { Dialog } from "@base-ui/react/dialog"
import { X } from "lucide-react"
import { useState, type ReactNode } from "react"
import { Sidebar } from "./sidebar"
import { Header } from "./header"

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobile, setMobile] = useState(false)
  return (
    <div className="flex min-h-svh">
      {!collapsed && (
        <aside
          id="sidebar"
          className="sticky top-0 hidden h-svh w-60 shrink-0 overflow-y-auto border-e lg:block"
        >
          <Sidebar close={() => setMobile(false)} />
        </aside>
      )}
      <Dialog.Root open={mobile} onOpenChange={setMobile}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-30 bg-scrim/60" />
          <Dialog.Popup
            id="mobile-navigation"
            className="fixed inset-y-0 start-0 z-40 w-72 max-w-full overflow-y-auto bg-navigation"
          >
            <Dialog.Title className="sr-only">Navigation</Dialog.Title>
            <Dialog.Close
              aria-label="Close navigation"
              className="absolute end-4 top-5 cursor-pointer p-1 text-navigation-foreground"
            >
              <X className="size-5" />
            </Dialog.Close>
            <Sidebar close={() => setMobile(false)} />
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      <div className="min-w-0 flex-1">
        <Header
          toggle={() => setCollapsed(!collapsed)}
          collapsed={collapsed}
          menuOpen={mobile}
          showMenu={() => setMobile(true)}
        />
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto max-w-screen-2xl space-y-6 p-4 outline-none sm:p-7 xl:p-9"
        >
          {children}
        </main>
      </div>
    </div>
  )
}
