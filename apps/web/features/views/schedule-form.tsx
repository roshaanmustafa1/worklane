import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { Task } from "../dashboard/model"
import { useTaskAction } from "../tasks/use-task-action"
import { useTranslation } from "react-i18next"

/** Edits a task's due date, and its start date when withStart is set. */
export function ScheduleForm({
  task,
  withStart = false,
}: {
  task: Task
  withStart?: boolean
}) {
  const { t } = useTranslation()
  const [start, setStart] = useState(task.start)
  const [due, setDue] = useState(task.due)
  const [seen, setSeen] = useState({ start: task.start, due: task.due })
  const { commit, pending, error } = useTaskAction()
  // Follow dates changed elsewhere without remounting, which would lose focus.
  // A date you are still editing is kept, for example after a refused save.
  if (seen.start !== task.start || seen.due !== task.due) {
    setSeen({ start: task.start, due: task.due })
    if (start === seen.start) setStart(task.start)
    if (due === seen.due) setDue(task.due)
  }
  const changed = due !== task.due || (withStart && start !== task.start)
  function submit(event: FormEvent) {
    event.preventDefault()
    if (!changed) return
    commit({
      type: "schedule",
      id: task.id,
      due,
      ...(withStart ? { start } : {}),
    })
  }
  return (
    <form onSubmit={submit} className="space-y-1">
      <div className="flex flex-wrap items-end gap-2">
        {withStart && (
          <label className="grid gap-1 text-xs font-medium">
            {t("Start date")}
            <Input
              type="date"
              required
              value={start}
              max={due}
              onChange={(e) => setStart(e.target.value)}
            />
          </label>
        )}
        <label className="grid gap-1 text-xs font-medium">
          {t("Due date")}
          <Input
            type="date"
            required
            value={due}
            onChange={(e) => setDue(e.target.value)}
          />
        </label>
        {/* aria-disabled, not disabled: a disabled button drops focus. */}
        <Button
          type="submit"
          variant="outline"
          aria-disabled={pending || !changed}
          className="aria-disabled:opacity-50"
        >
          {t("Save dates")}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </form>
  )
}
