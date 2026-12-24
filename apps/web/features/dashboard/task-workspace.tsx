import { useState } from "react"
import { ListFilter } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useWorkspace } from "./context"
import { defaults } from "../kanban/filters"
// The landing view, so it is not split off: that flashed a loading line.
import { KanbanBoard } from "../kanban/kanban-board"
import { ProjectMembers } from "./layout/project-summary"

const tabs = [
  ["Tasks", "Kanban board"],
  ["Documents", "Documents"],
  ["Time", "Time"],
  ["Calendar", "Calendar"],
  ["Deadlines", "Deadlines"],
] as const

/** Section tabs plus the board of its tasks. */
export function TaskWorkspace() {
  const { data, view, navigate } = useWorkspace()
  const [filtering, setFiltering] = useState(false)
  const [filters, setFilters] = useState(defaults)
  const project =
    typeof view === "object"
      ? data.projects.find((p) => p.id === view.project)
      : undefined
  return (
    <>
      {project && (project.description || project.archived) && (
        <p className="text-sm wrap-anywhere text-muted-foreground">
          {project.archived && "Archived project. "}
          {project.description}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="Project sections"
          // The same pill switch as the messaging panel's tabs.
          className="flex max-w-full flex-wrap rounded-3xl bg-column p-1 dark:bg-muted"
        >
          {tabs.map(([label, target]) => (
            <button
              key={label}
              type="button"
              aria-current={label === "Tasks" ? "page" : undefined}
              className="cursor-pointer rounded-full px-5 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-ring aria-[current=page]:bg-card aria-[current=page]:text-foreground aria-[current=page]:shadow-sm"
              onClick={() => label !== "Tasks" && navigate(target)}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="flex flex-wrap items-center gap-3">
          <ProjectMembers
            selected={filters.owner}
            onSelect={(owner) => setFilters({ ...filters, owner })}
          />
          <Button
            variant="ghost"
            size="sm"
            aria-pressed={filtering}
            className="aria-pressed:bg-secondary"
            onClick={() => setFiltering(!filtering)}
          >
            <ListFilter />
            Filter
          </Button>
        </div>
      </div>
      <KanbanBoard
        project={project?.id}
        archived={project?.archived}
        filtering={filtering}
        filters={filters}
        onFilters={setFilters}
      />
    </>
  )
}
