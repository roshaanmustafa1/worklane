import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { Task } from "../dashboard/model"
import { useTaskAction } from "../tasks/use-task-action"

/** Edits a task's due date, and its start date when withStart is set. */
export function ScheduleForm({
  task,
  withStart = false,
}: {
  task: Task
  withStart?: boolean
}) {
  const [start, setStart] = useState(task.start)
  const [due, setDue] = useState(task.due)
  const { commit, pending, error } = useTaskAction()
  const changed = due !== task.due || (withStart && start !== task.start)
  function submit(event: FormEvent) {
    event.preventDefault()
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
            Start date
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
          Due date
          <Input
            type="date"
            required
            value={due}
            onChange={(e) => setDue(e.target.value)}
          />
        </label>
        <Button type="submit" variant="outline" disabled={pending || !changed}>
          Save dates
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
