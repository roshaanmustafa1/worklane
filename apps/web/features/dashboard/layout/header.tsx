import { connected } from "../../api/client"
import { Bell, ChevronRight, Menu, PanelLeft, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useWorkspace } from "../context"
import { notificationsFor } from "../notifications"
import { Avatar } from "../shared"

export function Header({
  toggle,
  showMenu,
  collapsed,
  menuOpen,
}: {
  toggle: () => void
  showMenu: () => void
  collapsed: boolean
  menuOpen: boolean
}) {
  const shortcut = /Mac|iPhone|iPad/.test(navigator.userAgent)
    ? "⌘ K"
    : "Ctrl K"
  const { view, data, open, navigate } = useWorkspace()
  const title =
    typeof view === "string"
      ? view
      : data.projects.find((p) => p.id === view.project)?.name
  const count = notificationsFor(data).filter((a) => !a.read).length
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b bg-card px-3 sm:px-6">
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
      <Button
        variant="ghost"
        size="icon-sm"
        className="hidden lg:inline-flex"
        aria-label="Toggle sidebar"
        aria-expanded={!collapsed}
        aria-controls={collapsed ? undefined : "sidebar"}
        onClick={toggle}
      >
        <PanelLeft />
      </Button>
      <nav
        aria-label="Breadcrumb"
        className="flex min-w-0 items-center gap-2 text-sm"
      >
        <button
          className="hidden cursor-pointer text-muted-foreground hover:text-foreground sm:block"
          onClick={() => navigate("Overview")}
        >
          {data.workspace.name}
        </button>
        <ChevronRight className="hidden size-3.5 text-muted-foreground sm:block" />
        <span className="truncate font-medium" aria-current="page">
          {title}
        </span>
      </nav>
      {!connected && (
        <span className="rounded-md bg-secondary px-2 py-1 text-xs font-medium text-secondary-foreground">
          Demo
        </span>
      )}
      <Button
        variant="ghost"
        size="sm"
        className="ms-auto text-muted-foreground sm:w-44 sm:justify-start sm:border sm:bg-background"
        onClick={() => open("search")}
        aria-label="Search workspace"
      >
        <Search />
        <span className="hidden sm:inline">Search</span>
        <kbd className="ms-auto hidden rounded border bg-card px-1.5 text-xs sm:inline">
          {shortcut}
        </kbd>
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
      <Button
        variant="ghost"
        size="icon-sm"
        className="rounded-full"
        aria-label="Profile"
        onClick={() => open("profile")}
      >
        <Avatar member={data.viewer} />
      </Button>
    </header>
  )
}
