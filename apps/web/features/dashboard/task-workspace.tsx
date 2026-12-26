import { useState } from "react"
import { ListFilter } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useWorkspace } from "./context"
import { defaults } from "../kanban/filters"
// The landing view, so it is not split off: that flashed a loading line.
import { KanbanBoard } from "../kanban/kanban-board"
import { ProjectMembers } from "./layout/project-summary"
import { TaskTabs } from "./task-tabs"
import { useTranslation } from "react-i18next"

/** Section tabs plus the board of its tasks. */
export function TaskWorkspace() {
  const { t } = useTranslation()
  const { data, view } = useWorkspace()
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
          {project.archived && t("Archived project. ")}
          {project.description}
        </p>
      )}
      {/* Not faded in, so the tabs do not blink when switching. */}
      <div className="flex animate-none! flex-wrap items-center justify-between gap-3">
        <TaskTabs />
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
            {t("Filter")}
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
