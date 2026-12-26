import { connected } from "../../api/client"
import { Popover } from "@base-ui/react/popover"
import { Bell, Menu, Search, Settings } from "lucide-react"
import { LanguageSwitcher } from "@/components/language-switcher"
import { Button } from "@/components/ui/button"
import { useWorkspace } from "../context"
import { notificationsFor } from "../notifications"
import { Profile } from "../panels/profile"
import { Avatar } from "../shared"
import { ProjectPicker } from "./project-picker"
import { ProjectSummary } from "./project-summary"
import { tabViews } from "../task-tabs"
import { useTranslation } from "react-i18next"

export function Header({
  showMenu,
  menuOpen,
}: {
  showMenu: () => void
  menuOpen: boolean
}) {
  const { t } = useTranslation()
  const shortcut = /Mac|iPhone|iPad/.test(navigator.userAgent)
    ? "⌘ K"
    : "Ctrl K"
  const { data, view, open, navigate } = useWorkspace()
  const onTasks =
    typeof view === "object" ||
    view === "Kanban board" ||
    view === "Task list" ||
    tabViews.includes(view)
  const count = notificationsFor(data).filter((a) => !a.read).length
  return (
    <header className="sticky top-[5px] z-20 flex h-16 items-center gap-1 rounded-2xl border bg-card px-2 shadow-panel before:absolute before:inset-x-0 before:-top-[6px] before:h-[5px] before:bg-background sm:gap-2 sm:px-4">
      <Button
        variant="ghost"
        size="icon-sm"
        className="lg:hidden"
        aria-label={t("Open navigation")}
        aria-expanded={menuOpen}
        aria-controls={menuOpen ? "mobile-navigation" : undefined}
        onClick={showMenu}
      >
        <Menu />
      </Button>
      {onTasks && <ProjectSummary />}
      <button
        type="button"
        className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-full bg-muted text-sm text-muted-foreground focus-visible:outline-ring sm:w-44 sm:justify-start sm:px-3 2xl:w-64"
        onClick={() => open("search")}
        aria-label={t("Search workspace")}
      >
        <Search className="size-4" />
        <span className="hidden sm:inline">{t("Search")}</span>
        <kbd className="ms-auto hidden rounded border bg-card px-1.5 text-xs sm:inline">
          {shortcut}
        </kbd>
      </button>
      {!connected && (
        <span className="rounded-md bg-primary px-2 py-1 text-xs font-semibold text-primary-foreground">
          {t("Demo")}
        </span>
      )}
      <ProjectPicker />
      <LanguageSwitcher className="ms-auto" />
      <Button
        variant="ghost"
        size="icon-sm"
        // Phones reach settings from the profile panel.
        className="max-sm:hidden"
        aria-label={t("Workspace settings")}
        onClick={() => navigate("Settings")}
      >
        <Settings />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        className="relative"
        aria-label={t("Notifications, {{count}} unread", { count })}
        onClick={() => open("notifications")}
      >
        <Bell />
        {count > 0 && (
          <span className="absolute end-1 top-1 size-2 rounded-full bg-destructive ring-2 ring-card" />
        )}
      </Button>
      {/* A panel under the avatar, leaving the page usable behind it. */}
      <Popover.Root>
        <Popover.Trigger
          className="flex cursor-pointer items-center gap-2 rounded-full text-sm font-medium focus-visible:outline-ring"
          aria-label={t("Profile, {{name}}", { name: data.viewer.name })}
        >
          <Avatar member={data.viewer} />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner className="z-50" align="end" sideOffset={8}>
            <Popover.Popup className="max-h-(--available-height) w-72 max-w-[calc(100vw-1.5rem)] origin-(--transform-origin) overflow-y-auto rounded-2xl border bg-popover text-popover-foreground shadow-xl outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-safe:transition-[opacity,scale] motion-safe:duration-250 motion-safe:ease-out">
              <Popover.Title className="sr-only">
                {data.viewer.name}
              </Popover.Title>
              <Profile />
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </header>
  )
}
