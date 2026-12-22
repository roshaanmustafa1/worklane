import Link from "next/link"
import {
  Activity,
  Bug,
  Calendar,
  CalendarClock,
  ChartColumn,
  ChartGantt,
  CheckSquare,
  Clock,
  Columns2,
  FileText,
  FolderKanban,
  LogOut,
  MessageSquare,
  Palette,
  Users,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SideHint } from "@/components/ui/side-hint"
import { cn } from "@/lib/utils"
import { connected, signOut } from "../../api/client"
import { useWorkspace } from "../context"

const navigation = [
  ["Kanban board", Columns2],
  ["My tasks", CheckSquare],
  ["Messages", MessageSquare],
  ["Time", Clock],
  ["Calendar", Calendar],
  ["Timeline", ChartGantt],
  ["Deadlines", CalendarClock],
  ["Reports", ChartColumn],
  ["Documents", FileText],
  ["QA", Bug],
  ["Activity", Activity],
  ["Team", Users],
  ["Projects", FolderKanban],
] as const
const item =
  "relative grid h-10 w-full shrink-0 cursor-pointer place-items-center text-navigation-muted hover:text-navigation-foreground focus-visible:outline-ring"
const active =
  "text-primary before:absolute before:inset-y-1 before:start-0 before:w-1 before:rounded-e-full before:bg-primary"

export function Rail({ close }: { close: () => void }) {
  const { data, workspaces, switchTo, navigate, view } = useWorkspace()
  const current = typeof view === "object" ? "Kanban board" : view
  return (
    <div className="flex h-full w-16 shrink-0 flex-col items-center gap-4 overflow-y-auto border-e bg-navigation py-4 lg:rounded-xl lg:border lg:shadow-panel">
      <DropdownMenu>
        <SideHint label={data.workspace.name}>
          <DropdownMenuTrigger
            aria-label={"Workspace: " + data.workspace.name}
            className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl bg-primary text-base font-semibold text-primary-foreground focus-visible:outline-ring"
          >
            {data.workspace.name[0]}
          </DropdownMenuTrigger>
        </SideHint>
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
          <DropdownMenuItem
            onClick={() => {
              close()
              navigate("Settings")
            }}
          >
            New or manage workspaces
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <nav aria-label="Workspace" className="w-full space-y-1">
        {navigation.map(([label, Icon]) => (
          <SideHint key={label} label={label}>
            <button
              type="button"
              aria-label={label}
              aria-current={current === label ? "page" : undefined}
              className={cn(item, current === label && active)}
              onClick={() => {
                close()
                navigate(label)
              }}
            >
              <Icon className="size-4.5" />
            </button>
          </SideHint>
        ))}
      </nav>
      <div className="mt-auto w-full space-y-1">
        <SideHint label="Design system">
          <Link
            href="/design-system"
            aria-label="Design system"
            className={item}
          >
            <Palette className="size-4.5" />
          </Link>
        </SideHint>
        {connected && (
          <SideHint label="Sign out">
            <button
              type="button"
              aria-label="Sign out"
              className={item}
              onClick={() => signOut()}
            >
              <LogOut className="size-4.5" />
            </button>
          </SideHint>
        )}
      </div>
    </div>
  )
}
