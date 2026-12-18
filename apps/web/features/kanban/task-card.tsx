import { useDraggable, useDroppable } from "@dnd-kit/core"
import { CalendarDays, GripVertical, Pencil, Flag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useToast } from "@/components/ui/toast"
import { useWorkspace } from "../dashboard/context"
import { dueLabel, localDay, stages, type Task } from "../dashboard/model"
import { Avatar, tones } from "../dashboard/shared"

const priorityTone = {
  High: "text-destructive",
  Medium: "text-warning",
  Low: "text-muted-foreground",
}
type CardProps = {
  task: Task
  edit: () => void
  manual: boolean
  before: Task | undefined
  after: Task | undefined
}

export function TaskCard({ task, edit, manual, before, after }: CardProps) {
  const { data, open, save } = useWorkspace()
  const project = data.projects.find((p) => p.id === task.project)!
  const owner = data.members.find((m) => m.id === task.owner)!
  const {
    setNodeRef: setDragRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    isDragging,
  } = useDraggable({ id: task.id })
  const { setNodeRef: setDropRef, isOver } = useDroppable({ id: task.id })
  const toast = useToast()
  async function moveWithKeyboard(
    event: React.KeyboardEvent<HTMLButtonElement>
  ) {
    const { key } = event
    if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(key))
      return
    event.preventDefault()
    if (event.repeat) return
    const horizontal = key === "ArrowRight" || key === "ArrowLeft"
    const stage = horizontal
      ? stages[stages.indexOf(task.stage) + (key === "ArrowRight" ? 1 : -1)]
      : task.stage
    const anchor = key === "ArrowDown" ? after : before
    if (!stage || (!horizontal && (!manual || !anchor))) return
    const error = await save({
      type: "move",
      id: task.id,
      stage,
      ...(!horizontal && anchor
        ? { anchor: anchor.id, after: key === "ArrowDown" }
        : {}),
    })
    if (!error) {
      const title = horizontal ? "Moved to " + stage : "Card reordered"
      toast.add({ title, description: task.title })
      const status = document.getElementById("board-status")
      if (status) status.textContent = title + ": " + task.title
      requestAnimationFrame(() =>
        document.getElementById("handle-" + task.id)?.focus()
      )
    }
  }
  return (
    <div
      ref={setDropRef}
      className={cn("rounded-lg", isOver && !isDragging && "ring-2 ring-ring")}
    >
      <article
        ref={setDragRef}
        className={cn(
          "group space-y-3 rounded-lg border bg-card p-3 text-card-foreground hover:border-input",
          isDragging && "opacity-40"
        )}
      >
        <div className="flex items-center gap-1">
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            id={"handle-" + task.id}
            onKeyDown={moveWithKeyboard}
            aria-label={"Move " + task.title}
            className="grid size-7 shrink-0 cursor-grab touch-none place-items-center rounded-md text-muted-foreground hover:bg-muted active:cursor-grabbing"
          >
            <GripVertical className="size-4" />
          </button>
          <span
            className={cn(
              "me-auto truncate rounded-md px-2 py-1 text-xs font-medium",
              tones[project.accent]
            )}
          >
            {project.name}
          </span>
          <Button
            id={"edit-" + task.id}
            variant="ghost"
            size="icon-xs"
            aria-label={"Edit " + task.title}
            onClick={edit}
          >
            <Pencil />
          </Button>
        </div>
        <button
          className="block w-full cursor-pointer text-start text-sm font-semibold wrap-anywhere hover:text-primary"
          onClick={() => open(task)}
        >
          {task.title}
        </button>
        {task.labels.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {task.labels.map((label) => (
              <span
                key={label}
                className="max-w-full rounded-md border px-1.5 py-0.5 text-xs wrap-anywhere text-muted-foreground"
              >
                {label}
              </span>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span
            className={cn(
              "flex items-center gap-1",
              priorityTone[task.priority]
            )}
          >
            <Flag className="size-3" />
            {task.priority}
          </span>
          <time
            dateTime={task.due}
            className={cn(
              "flex items-center gap-1 text-muted-foreground",
              !task.done && task.due < localDay() && "text-destructive"
            )}
          >
            <CalendarDays className="size-3.5" />
            {!task.done && task.due < localDay() && "Overdue · "}
            {dueLabel(task.due)}
          </time>
          <span className="ms-auto">
            <span className="sr-only">{owner.name}</span>
            <Avatar member={owner} />
          </span>
        </div>
      </article>
    </div>
  )
}
