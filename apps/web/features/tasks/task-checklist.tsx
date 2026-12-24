import { useState } from "react"
import { Trash2, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { Task } from "../dashboard/model"
import { useTaskAction } from "./use-task-action"

export function TaskChecklist({
  task,
  readOnly = false,
}: {
  task: Task
  readOnly?: boolean
}) {
  const [title, setTitle] = useState("")
  const { commit, pending, error } = useTaskAction()
  const completed = task.subtasks.filter((item) => item.done).length
  return (
    <section className="space-y-3" aria-labelledby="checklist-heading">
      <div className="flex items-center justify-between gap-2">
        <h3 id="checklist-heading" className="text-sm font-semibold">
          Checklist
        </h3>
        <span className="text-xs text-muted-foreground" aria-live="polite">
          {completed} of {task.subtasks.length} complete
        </span>
      </div>
      {task.subtasks.length > 0 ? (
        <ul className="divide-y rounded-2xl border">
          {task.subtasks.map((item) => (
            <li key={item.id} className="flex items-center gap-3 px-3 py-2">
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  className="size-4 shrink-0 accent-primary"
                  checked={item.done}
                  disabled={pending || readOnly}
                  onChange={() =>
                    commit({
                      type: "toggle-subtask",
                      id: task.id,
                      subtask: item.id,
                    })
                  }
                />
                <span
                  className={
                    item.done
                      ? "wrap-anywhere text-muted-foreground line-through"
                      : "wrap-anywhere"
                  }
                >
                  {item.title}
                </span>
              </label>
              {!readOnly && (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={"Remove " + item.title}
                  disabled={pending}
                  onClick={() =>
                    commit({
                      type: "remove-subtask",
                      id: task.id,
                      subtask: item.id,
                    })
                  }
                >
                  <Trash2 aria-hidden />
                </Button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          {readOnly ? "No checklist." : "Break this task into smaller steps."}
        </p>
      )}
      {!readOnly && (
        <form
          className="flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            commit({ type: "add-subtask", id: task.id, title }, () =>
              setTitle("")
            )
          }}
        >
          <label className="grid min-w-0 flex-1 gap-1.5 text-xs font-medium">
            New checklist item
            <Input
              value={title}
              required
              maxLength={120}
              disabled={pending}
              placeholder="What needs to be done?"
              onChange={(event) => setTitle(event.target.value)}
              aria-describedby={error ? "checklist-error" : undefined}
            />
          </label>
          <Button
            type="submit"
            variant="outline"
            disabled={pending || !title.trim()}
            aria-label="Add checklist item"
          >
            <Plus aria-hidden />
            Add
          </Button>
        </form>
      )}
      {error && (
        <p
          id="checklist-error"
          role="alert"
          className="text-sm text-destructive"
        >
          {error}
        </p>
      )}
    </section>
  )
}
