import { Menu } from "@base-ui/react/menu"
import {
  ChevronDown,
  Folder,
  Layers,
  MessageSquare,
  Plus,
  Settings2,
} from "lucide-react"
import { useState } from "react"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../context"
import { ProjectForm } from "../../projects/project-form"
import type { Project } from "../model"
import { canManage } from "../modules"
import { tones } from "../shared"
import { useTranslation } from "react-i18next"

const trigger =
  "flex h-10 min-w-0 max-w-64 cursor-pointer items-center gap-2 rounded-full border bg-card ps-1.5 pe-3 text-sm font-semibold transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring data-popup-open:bg-muted"

/** The square mark of one project, or of all of them together. */
function Tile({ project }: { project?: Project | undefined }) {
  const Icon = project ? Folder : Layers
  return (
    <span
      className={cn(
        "grid size-7 shrink-0 place-items-center rounded-full",
        project ? tones[project.accent] : "bg-primary text-primary-foreground"
      )}
    >
      <Icon className="size-3.5" aria-hidden />
    </span>
  )
}

/** A menu row: mark, name, and how much is still open there. */
function Row({
  project,
  name,
  open,
}: {
  project?: Project
  name: string
  open: number
}) {
  const { t: tr } = useTranslation()
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2.5">
      <Tile project={project} />
      <span className="min-w-0">
        <span className="block truncate font-medium">{name}</span>
        <span className="block text-xs text-muted-foreground">
          {open} {tr("open")} {open === 1 ? "task" : tr("tasks")}
        </span>
      </span>
    </span>
  )
}

/** Chooses whose tasks the board shows: every project, or one of them. */
export function ProjectPicker() {
  const { t: tr } = useTranslation()
  const { data, view, navigate, openChat } = useWorkspace()
  const [adding, setAdding] = useState(false)
  const manager = canManage(data.viewer.role)
  const projects = data.projects.filter((p) => !p.archived)
  // An archived project can still be open, so it is looked up in the full list.
  const current =
    typeof view === "object"
      ? data.projects.find((p) => p.id === view.project)
      : undefined
  const only = projects.length === 1 ? projects[0] : undefined

  // Whoever can create projects needs the menu even with one or none.
  if (!projects.length && !manager) return null
  const openIn = (ids: string[]) =>
    data.tasks.filter((t) => !t.done && ids.includes(t.project)).length
  if (only && !manager && (!current || current.id === only.id))
    return (
      <button
        type="button"
        title={only.name}
        className={trigger}
        onClick={() => navigate({ project: only.id })}
      >
        <Tile project={only} />
        <span className="truncate">{only.name}</span>
      </button>
    )

  const shown = current ?? only
  const label = shown?.name ?? tr("All projects")
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          openOnHover
          delay={100}
          aria-label={tr("Project: {{name}}", { name: label })}
          title={label}
          className={trigger}
        >
          <Tile project={shown} />
          <span className="truncate">{label}</span>
          <ChevronDown className="size-4 shrink-0 opacity-60" aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <div className="w-64">
            <div className="flex items-center justify-between ps-3 pe-1">
              <p className="text-[0.6875rem] font-semibold tracking-wider text-muted-foreground uppercase">
                {tr("Projects")}
              </p>
              {manager && (
                <Menu.Item
                  aria-label={tr("New project")}
                  title={tr("New project")}
                  className="grid size-7 cursor-pointer place-items-center rounded-full bg-primary text-primary-foreground outline-none data-highlighted:ring-2 data-highlighted:ring-ring data-highlighted:ring-offset-2 data-highlighted:ring-offset-popover"
                  onClick={() => setAdding(true)}
                >
                  <Plus className="size-4" aria-hidden />
                </Menu.Item>
              )}
            </div>
            <DropdownMenuRadioGroup
              aria-label={tr("Project")}
              value={current?.id ?? ""}
              onValueChange={(id: string) =>
                navigate(id ? { project: id } : "Kanban board")
              }
            >
              <DropdownMenuRadioItem value="">
                <Row
                  name="All projects"
                  open={openIn(projects.map((p) => p.id))}
                />
              </DropdownMenuRadioItem>
              {projects.map((project) => (
                <DropdownMenuRadioItem key={project.id} value={project.id}>
                  <Row
                    project={project}
                    name={project.name}
                    open={openIn([project.id])}
                  />
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
            <div aria-hidden className="mx-2 my-1.5 h-px bg-border" />
            {current && (
              <DropdownMenuItem
                onClick={() => openChat({ project: current.id })}
              >
                <span className="flex items-center gap-2.5">
                  <MessageSquare className="size-4" aria-hidden />
                  {tr("Team chat")}
                </span>
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={() => navigate("Projects")}>
              <span className="flex items-center gap-2.5">
                <Settings2 className="size-4" aria-hidden />
                {tr("Manage projects")}
              </span>
            </DropdownMenuItem>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent
          title={tr("New project")}
          description={tr("Give it a name and choose who works on it.")}
        >
          <ProjectForm close={() => setAdding(false)} />
        </DialogContent>
      </Dialog>
    </>
  )
}
