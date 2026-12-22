import { useDraggable } from "@dnd-kit/core"
import {
  CalendarDays,
  Flag,
  GripVertical,
  ListChecks,
  MessageSquare,
  MoreVertical,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Hint } from "@/components/ui/hint"
import { cn } from "@/lib/utils"
import { useToast } from "@/components/ui/toast"
import { useWorkspace } from "../dashboard/context"
import { dueLabel, localDay, stages, type Task } from "../dashboard/model"
import { Avatar, labelTone } from "../dashboard/shared"
import { CardTimer } from "../views/timer"

const priorityTone = {
  High: "bg-red-600 text-white",
  Medium: "bg-amber-700 text-white",
  Low: "bg-slate-600 text-white",
}
const chip =
  "grid size-7 place-items-center rounded-md focus-visible:outline-ring"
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
  const toast = useToast()
  const checked = task.subtasks.filter((s) => s.done).length
  const late = !task.done && task.due < localDay()
  const due = (late ? "Overdue · " : "Due ") + dueLabel(task.due)
  const comments =
    task.comments.length +
    (task.comments.length === 1 ? " comment" : " comments")
  const pills = task.labels.length ? task.labels : [project.name]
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
    <div data-card={task.id} className="rounded-xl">
      <article
        ref={setDragRef}
        {...listeners}
        className={cn(
          "group cursor-grab rounded-xl border bg-card text-card-foreground shadow-panel transition-[opacity,border-color,box-shadow] duration-200 hover:border-primary/40 hover:shadow-raised",
          isDragging && "border-dashed border-input opacity-40",
          data.timer?.task === task.id &&
            "border-primary ring-2 ring-primary/40"
        )}
      >
        <div className="space-y-2 p-3.5 pb-3">
          <div className="flex items-center gap-1">
            <div className="me-auto flex min-w-0 flex-wrap gap-1">
              {pills.map((label) => (
                <span
                  key={label}
                  className={cn(
                    "rounded-md px-2 py-0.5 text-xs font-semibold wrap-anywhere text-white",
                    labelTone(label)
                  )}
                >
                  {label}
                </span>
              ))}
            </div>
            <button
              type="button"
              ref={setActivatorNodeRef}
              {...attributes}
              id={"handle-" + task.id}
              onKeyDown={moveWithKeyboard}
              aria-label={"Move " + task.title}
              className="grid size-7 shrink-0 cursor-grab touch-none place-items-center rounded-md text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
            >
              <GripVertical className="size-4" />
            </button>
            <Hint label={owner.name}>
              <span tabIndex={0} className="rounded-full">
                <span className="sr-only">{owner.name}</span>
                <Avatar member={owner} />
              </span>
            </Hint>
            <DropdownMenu>
              <DropdownMenuTrigger
                id={"edit-" + task.id}
                aria-label={"Options for " + task.title}
                className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-md hover:bg-muted focus-visible:outline-ring"
              >
                <MoreVertical className="size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => open(task)}>
                  Open details
                </DropdownMenuItem>
                <DropdownMenuItem onClick={edit}>Edit card</DropdownMenuItem>
                {stages
                  .filter((stage) => stage !== task.stage)
                  .map((stage) => (
                    <DropdownMenuItem
                      key={stage}
                      onClick={() =>
                        void save({ type: "move", id: task.id, stage })
                      }
                    >
                      Move to {stage}
                    </DropdownMenuItem>
                  ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <button
            type="button"
            className="block w-full cursor-pointer text-start text-[0.9375rem] leading-snug font-semibold wrap-anywhere hover:text-primary"
            onClick={() => open(task)}
          >
            {task.title}
          </button>
          {task.description && (
            <p className="line-clamp-2 text-xs leading-relaxed wrap-anywhere text-muted-foreground">
              {task.description}
            </p>
          )}
          {task.subtasks.length > 0 && (
            <div
              className={cn(
                "flex items-center gap-2 pt-1 text-xs text-muted-foreground",
                checked === task.subtasks.length && "text-success"
              )}
            >
              <ListChecks className="size-3.5" aria-hidden />
              <span aria-hidden className="h-1.5 flex-1 rounded-full bg-muted">
                <span
                  className={cn(
                    "block h-full rounded-full",
                    checked === task.subtasks.length
                      ? "bg-success"
                      : "bg-primary"
                  )}
                  style={{
                    width: (checked / task.subtasks.length) * 100 + "%",
                  }}
                />
              </span>
              <span className="sr-only">Checklist </span>
              {checked}/{task.subtasks.length}
            </div>
          )}
        </div>
        <div className="flex items-center gap-1.5 px-3.5 pb-3.5 text-xs text-muted-foreground">
          <Hint label={task.priority + " priority"}>
            <span
              tabIndex={0}
              className={cn(chip, priorityTone[task.priority])}
            >
              <Flag className="size-3.5" aria-hidden />
              <span className="sr-only">{task.priority} priority</span>
            </span>
          </Hint>
          <Hint label={due}>
            <time
              tabIndex={0}
              dateTime={task.due}
              className={cn(
                chip,
                late ? "bg-red-600 text-white" : "bg-blue-600 text-white"
              )}
            >
              <CalendarDays className="size-3.5" aria-hidden />
              <span className="sr-only">{due}</span>
            </time>
          </Hint>
          {task.comments.length > 0 && (
            <Hint label={comments}>
              <span tabIndex={0} className={cn(chip, "bg-muted")}>
                <MessageSquare className="size-3.5" aria-hidden />
                <span className="sr-only">{comments}</span>
              </span>
            </Hint>
          )}
          {(!task.done || data.timer?.task === task.id) && (
            <span className="ms-auto">
              <CardTimer taskId={task.id} title={task.title} />
            </span>
          )}
        </div>
      </article>
    </div>
  )
}
