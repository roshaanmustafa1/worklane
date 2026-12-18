import {
  Activity,
  CalendarDays,
  CheckSquare,
  ChevronsUpDown,
  Layers,
  LayoutDashboard,
  Columns3,
  Users,
  Palette,
  FolderKanban,
  Settings,
  List,
  Calendar,
  ChartGantt,
  Bell,
  FileText,
  Clock,
  ChartColumn,
  Bug,
} from "lucide-react"
import Link from "next/link"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../context"

const navigation = [
  ["Overview", LayoutDashboard],
  ["Kanban board", Columns3],
  ["Task list", List],
  ["Calendar", Calendar],
  ["Timeline", ChartGantt],
  ["My tasks", CheckSquare],
  ["Deadlines", CalendarDays],
  ["Activity", Activity],
  ["Team", Users],
  ["Notifications", Bell],
  ["Documents", FileText],
  ["Time", Clock],
  ["Reports", ChartColumn],
  ["QA", Bug],
  ["Projects", FolderKanban],
  ["Settings", Settings],
] as const
const dot = { success: "bg-success", warning: "bg-warning", info: "bg-info" }
const item =
  "flex w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-navigation-muted hover:bg-navigation-active/60 hover:text-navigation-foreground aria-[current=page]:bg-navigation-active aria-[current=page]:text-navigation-foreground focus-visible:outline-ring"
export function Sidebar({ close }: { close: () => void }) {
  const { data, workspaces, switchTo, navigate, view } = useWorkspace()
  return (
    <div className="flex min-h-full flex-col gap-6 bg-navigation px-4 py-5 text-navigation-foreground">
      <div className="flex items-center gap-2.5 px-2 text-xl font-semibold tracking-tight">
        <Layers className="size-6 text-primary" />
        Worklane
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg border border-navigation-muted/25 px-3 py-2.5 text-sm font-medium hover:bg-navigation-active focus-visible:outline-ring">
          <span
            aria-hidden
            className="grid size-7 place-items-center rounded-md bg-secondary text-secondary-foreground"
          >
            {data.workspace.name[0]}
          </span>
          {data.workspace.name}
          <ChevronsUpDown className="ms-auto size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuRadioGroup
            aria-label="Switch workspace"
            value={data.workspace.id}
            onValueChange={(id) => {
              close()
              switchTo(id)
            }}
          >
            {workspaces.map((w) => (
              <DropdownMenuRadioItem key={w.id} value={w.id}>
                {w.name}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          <button
            type="button"
            className="w-full cursor-pointer rounded-md px-2 py-1.5 text-start text-sm hover:bg-accent"
            onClick={() => {
              close()
              navigate("Settings")
            }}
          >
            New or manage workspaces
          </button>
        </DropdownMenuContent>
      </DropdownMenu>
      <nav aria-label="Workspace" className="space-y-1">
        {navigation.map(([label, Icon]) => (
          <button
            key={label}
            className={item}
            aria-current={view === label ? "page" : undefined}
            onClick={() => {
              close()
              navigate(label)
            }}
          >
            <Icon className="size-4.5" />
            {label}
          </button>
        ))}
      </nav>
      <nav aria-label="Projects" className="space-y-1">
        <h2 className="mb-3 px-3 text-xs font-medium tracking-wider text-navigation-muted uppercase">
          Projects
        </h2>
        {data.projects
          .filter((p) => !p.archived)
          .map((project) => (
            <button
              className={item}
              key={project.id}
              aria-current={
                typeof view === "object" && view.project === project.id
                  ? "page"
                  : undefined
              }
              onClick={() => {
                close()
                navigate({ project: project.id })
              }}
            >
              <span
                className={cn("mx-1 size-2.5 rounded-sm", dot[project.accent])}
              />
              {project.name}
            </button>
          ))}
      </nav>
      <div className="mt-auto border-t border-navigation-muted/20 pt-4">
        <Link href="/design-system" className={item}>
          <Palette className="size-4" />
          Design system
        </Link>
      </div>
    </div>
  )
}
