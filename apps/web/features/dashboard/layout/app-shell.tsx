import { Dialog } from "@base-ui/react/dialog"
import { X } from "lucide-react"
import { useState, type ReactNode } from "react"
import { Sidebar } from "./sidebar"
import { Rail } from "./rail"
import { Header } from "./header"

export function AppShell({ children }: { children: ReactNode }) {
  const [mobile, setMobile] = useState(false)
  const close = () => setMobile(false)
  return (
    <div className="flex min-h-svh gap-[5px] p-[5px]">
      <aside className="sticky top-[5px] hidden h-[calc(100svh-10px)] shrink-0 gap-[5px] lg:flex">
        <Rail close={close} />
        <div className="w-56 overflow-y-auto rounded-xl border bg-navigation shadow-panel">
          <Sidebar close={close} />
        </div>
      </aside>
      <Dialog.Root open={mobile} onOpenChange={setMobile}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-30 bg-scrim/60" />
          <Dialog.Popup
            id="mobile-navigation"
            className="fixed inset-y-0 start-0 z-40 flex w-80 max-w-full bg-navigation"
          >
            <Dialog.Title className="sr-only">Navigation</Dialog.Title>
            <Rail close={close} />
            <div className="relative min-w-0 flex-1 overflow-y-auto">
              <Dialog.Close
                aria-label="Close navigation"
                className="absolute end-3 top-3.5 cursor-pointer p-1 text-navigation-foreground"
              >
                <X className="size-5" />
              </Dialog.Close>
              <Sidebar close={close} />
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      <div className="min-w-0 flex-1">
        <Header menuOpen={mobile} showMenu={() => setMobile(true)} />
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto max-w-screen-2xl space-y-5 p-4 outline-none sm:p-6"
        >
          {children}
        </main>
      </div>
    </div>
  )
}
