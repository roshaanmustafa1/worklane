import Link from "next/link"
import { useTheme } from "next-themes"
import {
  Activity,
  Bug,
  ChartColumn,
  Columns2,
  FileText,
  FolderKanban,
  LogOut,
  Moon,
  Palette,
  Sun,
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
import { changeTheme } from "@/lib/theme-transition"
import { cn } from "@/lib/utils"
import { connected, signOut } from "../../api/client"
import { useWorkspace } from "../context"
import { useTranslation } from "react-i18next"

const navigation = [
  ["Kanban board", Columns2],
  ["Reports", ChartColumn],
  ["Documents", FileText],
  ["QA", Bug],
  ["Activity", Activity],
  ["Team", Users],
  ["Projects", FolderKanban],
] as const
// Opened from the tabs above the tasks, so the task icon stays lit for them.
const taskTabs = ["Time", "Calendar", "Deadlines"]
const item =
  "relative grid h-10 w-full shrink-0 cursor-pointer place-items-center text-navigation-muted hover:text-navigation-foreground focus-visible:outline-ring"
const active =
  "text-primary before:absolute before:inset-y-1 before:start-0 before:w-1 before:rounded-e-full before:bg-primary"

export function Rail({ close }: { close: () => void }) {
  const { t } = useTranslation()
  const { data, workspaces, switchTo, navigate, view } = useWorkspace()
  const { resolvedTheme, setTheme } = useTheme()
  const current =
    typeof view === "object" || taskTabs.includes(view) ? "Kanban board" : view
  return (
    <div className="flex h-full w-16 shrink-0 flex-col items-center gap-4 overflow-y-auto border-e bg-navigation py-4 lg:rounded-xl lg:border lg:shadow-panel">
      <DropdownMenu>
        <SideHint label={data.workspace.name}>
          <DropdownMenuTrigger
            aria-label={t("Workspace: {{name}}", { name: data.workspace.name })}
            className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl bg-primary text-base font-semibold text-primary-foreground focus-visible:outline-ring"
          >
            {data.workspace.name[0]}
          </DropdownMenuTrigger>
        </SideHint>
        <DropdownMenuContent>
          <DropdownMenuRadioGroup
            aria-label={t("Switch workspace")}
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
            {t("New or manage workspaces")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <nav aria-label={t("Workspace")} className="w-full space-y-1">
        {navigation.map(([label, Icon]) => (
          <SideHint key={label} label={t(label)}>
            <button
              type="button"
              aria-label={t(label)}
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
        <SideHint label={t("Design system")}>
          <Link
            href="/design-system"
            aria-label={t("Design system")}
            className={item}
          >
            <Palette className="size-4.5" />
          </Link>
        </SideHint>
        <SideHint label={t("Switch between light and dark")}>
          <button
            type="button"
            aria-label={t("Switch between light and dark")}
            className={item}
            onClick={(event) =>
              changeTheme(
                setTheme,
                resolvedTheme === "dark" ? "light" : "dark",
                event.currentTarget
              )
            }
          >
            <Moon className="size-4.5 dark:hidden" aria-hidden />
            <Sun className="hidden size-4.5 dark:block" aria-hidden />
          </button>
        </SideHint>
        {connected && (
          <SideHint label={t("Sign out")}>
            <button
              type="button"
              aria-label={t("Sign out")}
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
