import { connected } from "../../api/client"
import { Bell, Menu, Search, Settings } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useWorkspace } from "../context"
import { notificationsFor } from "../notifications"
import { Avatar } from "../shared"
import { ProjectPicker } from "./project-picker"
import { ProjectSummary } from "./project-summary"

export function Header({
  showMenu,
  menuOpen,
}: {
  showMenu: () => void
  menuOpen: boolean
}) {
  const shortcut = /Mac|iPhone|iPad/.test(navigator.userAgent)
    ? "⌘ K"
    : "Ctrl K"
  const { data, view, open, navigate } = useWorkspace()
  const onTasks =
    typeof view === "object" || view === "Kanban board" || view === "Task list"
  const count = notificationsFor(data).filter((a) => !a.read).length
  return (
    <header className="sticky top-[5px] z-20 flex h-16 items-center gap-2 rounded-2xl border bg-card px-4 shadow-panel before:absolute before:inset-x-0 before:-top-[6px] before:h-[5px] before:bg-background">
      <Button
        variant="ghost"
        size="icon-sm"
        className="lg:hidden"
        aria-label="Open navigation"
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
        aria-label="Search workspace"
      >
        <Search className="size-4" />
        <span className="hidden sm:inline">Search</span>
        <kbd className="ms-auto hidden rounded border bg-card px-1.5 text-xs sm:inline">
          {shortcut}
        </kbd>
      </button>
      {!connected && (
        <span className="rounded-md bg-primary px-2 py-1 text-xs font-semibold text-primary-foreground">
          Demo
        </span>
      )}
      <ProjectPicker />
      <Button
        variant="ghost"
        size="icon-sm"
        className="ms-auto"
        aria-label="Workspace settings"
        onClick={() => navigate("Settings")}
      >
        <Settings />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        className="relative"
        aria-label={"Notifications, " + count + " unread"}
        onClick={() => open("notifications")}
      >
        <Bell />
        {count > 0 && (
          <span className="absolute end-1 top-1 size-2 rounded-full bg-destructive ring-2 ring-card" />
        )}
      </Button>
      <button
        type="button"
        className="flex cursor-pointer items-center gap-2 rounded-full text-sm font-medium focus-visible:outline-ring"
        aria-label={"Profile, " + data.viewer.name}
        onClick={() => open("profile")}
      >
        <Avatar member={data.viewer} />
        <span className="hidden max-w-40 truncate 2xl:inline">
          {data.viewer.name}
        </span>
      </button>
    </header>
  )
}
