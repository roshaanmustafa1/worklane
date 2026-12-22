import { Building2 } from "lucide-react"
import { useWorkspace } from "../context"
import { Avatar } from "../shared"

/** Name and progress of the project (or workspace) whose tasks are open. */
export function ProjectSummary() {
  const { data, view } = useWorkspace()
  const project =
    typeof view === "object"
      ? data.projects.find((p) => p.id === view.project)
      : undefined
  const tasks = project
    ? data.tasks.filter((t) => t.project === project.id)
    : data.tasks
  const percent = tasks.length
    ? Math.round((tasks.filter((t) => t.done).length / tasks.length) * 100)
    : 0
  const name = project?.name ?? data.workspace.name
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <span className="hidden size-10 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground sm:grid">
        <Building2 className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 space-y-1">
        <h1 className="truncate text-base font-semibold tracking-tight">
          {name}
        </h1>
        <div className="hidden items-center gap-2 text-xs whitespace-nowrap text-muted-foreground sm:flex">
          <div
            role="progressbar"
            aria-label={name + " progress"}
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-1 w-32 overflow-hidden rounded-full bg-border"
          >
            <div
              className="h-full bg-primary"
              style={{ width: percent + "%" }}
            />
          </div>
          {percent}% complete
        </div>
      </div>
    </div>
  )
}

export function ProjectMembers() {
  const { data } = useWorkspace()
  const shown = data.members.slice(0, 4)
  return (
    <div className="hidden shrink-0 -space-x-2 xl:flex">
      {shown.map((member) => (
        <span key={member.id} className="rounded-full ring-2 ring-card">
          <Avatar member={member} />
        </span>
      ))}
      {data.members.length > shown.length && (
        <span className="grid size-8 place-items-center rounded-full border border-primary bg-card text-xs font-medium">
          +{data.members.length - shown.length}
        </span>
      )}
    </div>
  )
}
