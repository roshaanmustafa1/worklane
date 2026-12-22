import { useState } from "react"
import dynamic from "next/dynamic"
import { Columns2, ListChecks, ListFilter, Plus, Table2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useWorkspace } from "./context"
import { canWrite } from "./modules"
import { TaskList } from "./widgets/task-list"

const loading = () => (
  <p role="status" className="text-sm text-muted-foreground">
    Loading tasks…
  </p>
)
const KanbanBoard = dynamic(
  () => import("../kanban/kanban-board").then((m) => m.KanbanBoard),
  { loading }
)
const TaskTable = dynamic(
  () => import("../views/task-table").then((m) => m.TaskTable),
  { loading }
)

const modes = [
  ["Board", Columns2],
  ["Table", Table2],
  ["List", ListChecks],
] as const
const tabs = [
  ["Tasks", "Kanban board"],
  ["Documents", "Documents"],
  ["Questions", "QA"],
  ["Activity", "Activity"],
] as const

/** Section tabs plus the board, table or list of its tasks. */
export function TaskWorkspace() {
  const { data, view, open, navigate } = useWorkspace()
  const [mode, setMode] = useState<(typeof modes)[number][0]>(
    view === "Task list" ? "Table" : "Board"
  )
  const [filtering, setFiltering] = useState(false)
  const project =
    typeof view === "object"
      ? data.projects.find((p) => p.id === view.project)
      : undefined
  const tasks = project
    ? data.tasks.filter((t) => t.project === project.id)
    : data.tasks
  return (
    <>
      {project && (project.description || project.archived) && (
        <p className="text-sm wrap-anywhere text-muted-foreground">
          {project.archived && "Archived project. "}
          {project.description}
        </p>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b">
        <nav aria-label="Project sections" className="flex gap-6">
          {tabs.map(([label, target]) => (
            <button
              key={label}
              type="button"
              aria-current={label === "Tasks" ? "page" : undefined}
              className="cursor-pointer border-b-2 border-transparent pb-2.5 text-sm font-medium aria-[current=page]:border-primary"
              onClick={() => label !== "Tasks" && navigate(target)}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="flex flex-wrap items-center gap-1 pb-1.5">
          {mode === "Board" ? (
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
          ) : !canWrite(data.viewer.role) ? null : (
            <Button
              variant="ghost"
              size="sm"
              disabled={
                project?.archived || !data.projects.some((p) => !p.archived)
              }
              onClick={() => open("add")}
            >
              <Plus />
              Add task
            </Button>
          )}
          {modes.map(([label, Icon]) => (
            <Button
              key={label}
              variant="ghost"
              size="sm"
              aria-pressed={mode === label}
              className={cn(
                mode === label && "bg-secondary text-secondary-foreground"
              )}
              onClick={() => setMode(label)}
            >
              <Icon />
              {label}
            </Button>
          ))}
        </div>
      </div>
      {mode === "Board" && (
        <KanbanBoard
          project={project?.id}
          archived={project?.archived}
          filtering={filtering}
        />
      )}
      {mode === "Table" && <TaskTable project={project?.id} />}
      {mode === "List" && <TaskList title="Tasks" tasks={tasks} showOwner />}
    </>
  )
}
