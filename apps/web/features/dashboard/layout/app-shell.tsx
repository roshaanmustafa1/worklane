import { Dialog } from "@base-ui/react/dialog"
import { X } from "lucide-react"
import { useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { useWorkspace, isWide } from "../context"
import { MessagingDock } from "../../messages/messaging-dock"
import { Rail } from "./rail"
import { Header } from "./header"
import { tabViews } from "../task-tabs"
import { useTranslation } from "react-i18next"

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const [mobile, setMobile] = useState(false)
  const close = () => setMobile(false)
  const { view } = useWorkspace()
  // These pages run edge to edge, in line with the header above them.
  const board = isWide(view)
  // Views under the task tabs keep the board's spacing, so the tabs stay put.
  const tabbed = typeof view === "string" && tabViews.includes(view)
  const tasks =
    typeof view === "object" || view === "Kanban board" || view === "Task list"
  return (
    <div className="flex min-h-svh gap-[5px] p-[5px]">
      <aside className="sticky top-[5px] hidden h-[calc(100svh-10px)] shrink-0 lg:flex">
        <Rail close={close} />
      </aside>
      <Dialog.Root open={mobile} onOpenChange={setMobile}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-30 bg-scrim/60 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-safe:transition-opacity motion-safe:duration-400" />
          <Dialog.Popup
            id="mobile-navigation"
            className="fixed inset-y-0 start-0 z-40 flex max-w-full bg-navigation data-ending-style:-translate-x-full data-starting-style:-translate-x-full motion-safe:transition-[translate] motion-safe:duration-400 motion-safe:ease-out rtl:data-ending-style:translate-x-full rtl:data-starting-style:translate-x-full"
          >
            <Dialog.Title className="sr-only">{t("Navigation")}</Dialog.Title>
            <Rail close={close} />
            <Dialog.Close
              aria-label={t("Close navigation")}
              className="m-2 cursor-pointer self-start p-1 text-navigation-foreground"
            >
              <X className="size-5" />
            </Dialog.Close>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      <div className="min-w-0 flex-1">
        <Header menuOpen={mobile} showMenu={() => setMobile(true)} />
        <main
          id="main-content"
          tabIndex={-1}
          className={cn(
            // Room below for the messaging bar, so it covers nothing.
            "space-y-5 pb-16 outline-none",
            board || tabbed
              ? "px-4 pt-4"
              : "mx-auto max-w-screen-2xl px-4 pt-4 sm:px-6 sm:pt-6",
            // The task board fills the screen itself: 20px with the outer 5px.
            tasks && "pb-[15px]"
          )}
        >
          {children}
        </main>
      </div>
      <MessagingDock />
    </div>
  )
}
