import { CheckCircle2, Circle } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../context"
import { dueLabel, localDay, type Task } from "../model"
import { Card, Empty, tones } from "../shared"

export function TaskRow({
  task,
  showOwner = false,
}: {
  task: Task
  showOwner?: boolean
}) {
  const { data, open, save } = useWorkspace()
  const project = data.projects.find((p) => p.id === task.project)!
  const member = data.members.find((m) => m.id === task.owner)
  return (
    <div className="flex items-center gap-2 border-t py-3 text-sm">
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label={(task.done ? "Reopen " : "Complete ") + task.title}
        onClick={() => save({ type: "toggle", id: task.id })}
      >
        {task.done ? (
          <CheckCircle2 className="size-5 text-success" />
        ) : (
          <Circle className="size-5 text-input" />
        )}
      </Button>
      <button
        className="flex min-w-0 flex-1 cursor-pointer flex-wrap items-center justify-between gap-1.5 text-start hover:text-primary"
        onClick={() => open(task)}
      >
        <span
          className={cn(
            "min-w-0 font-medium wrap-anywhere",
            task.done && "text-muted-foreground line-through"
          )}
        >
          {task.title}
        </span>
        <span
          className={cn("rounded-md px-2 py-1 text-xs", tones[project.accent])}
        >
          {showOwner ? member?.name : project.name}
        </span>
      </button>
      <span
        className={cn(
          "w-18 shrink-0 text-end text-xs text-muted-foreground",
          !task.done && task.due < localDay() && "font-medium text-destructive",
          !task.done && task.due === localDay() && "font-medium text-warning"
        )}
      >
        {dueLabel(task.due)}
      </span>
    </div>
  )
}
export function TaskList({
  tasks,
  title,
  compact = false,
  showOwner = false,
}: {
  tasks: Task[]
  title: string
  compact?: boolean
  showOwner?: boolean
}) {
  const [tab, setTab] = useState("Open")
  const { navigate } = useWorkspace()
  const filtered = tasks
    .filter((t) => tab === "All" || t.done === (tab === "Done"))
    .sort((a, b) => a.due.localeCompare(b.due))
  return (
    <Card
      title={title}
      action={
        <div className="flex rounded-lg bg-muted p-1">
          {["Open", "Done", "All"].map((label) => (
            <Button
              key={label}
              variant="ghost"
              size="xs"
              aria-pressed={tab === label}
              onClick={() => setTab(label)}
              className="text-muted-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-xs"
            >
              {label}
            </Button>
          ))}
        </div>
      }
    >
      {filtered.slice(0, compact ? 5 : undefined).map((t) => (
        <TaskRow key={t.id} task={t} showOwner={showOwner} />
      ))}
      {!filtered.length && <Empty>No tasks in this view.</Empty>}
      {compact && filtered.length > 5 && (
        <Button
          className="w-full border-t"
          variant="link"
          onClick={() => navigate("My tasks")}
        >
          View all my tasks
        </Button>
      )}
    </Card>
  )
}
