import { useState, type FormEvent } from "react"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { useWorkspace } from "../dashboard/context"
import {
  localDay,
  priorities,
  stages,
  type Stage,
  type TaskFields,
  type Task,
} from "../dashboard/model"
import { useToast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"

// Quieter and shorter than the page forms, to suit a narrow column.
const field =
  "h-9 rounded-lg border-input/50 font-normal transition-colors hover:border-input"
const label = "grid min-w-0 gap-1.5 text-muted-foreground"

type EditorProps = {
  task?: Task
  stage: Stage
  project: string
  close: () => void
  onDirty: () => void
}
export function CardEditor({
  task,
  stage,
  project,
  close,
  onDirty,
}: EditorProps) {
  const { data, save } = useWorkspace()
  const [pending, setPending] = useState(false)
  const [title, setTitle] = useState(task?.title ?? "")
  const [error, setError] = useState("")
  const toast = useToast()
  const projects = data.projects.filter(
    (p) => !p.archived || p.id === task?.project
  )
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || !title.trim()) return
    const form = new FormData(event.currentTarget)
    const value = (key: string) => String(form.get(key) ?? "")
    const fields: TaskFields = {
      title,
      stage: stages.find((s) => s === value("stage")) ?? stage,
      project: value("project"),
      owner: value("owner"),
      due: value("due"),
      priority: priorities.find((p) => p === value("priority")) ?? "Medium",
      labels: [
        ...new Set(
          value("labels")
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean)
        ),
      ],
    }
    setPending(true)
    setError("")
    const message = await save(
      task ? { type: "edit", id: task.id, fields } : { type: "create", fields },
      true
    )
    if (!message) {
      toast.add({
        title: task ? "Card updated" : "Card created",
        description: fields.stage + " · " + title,
      })
      close()
    } else {
      setError(message)
      setPending(false)
    }
  }
  return (
    <form
      id={task ? undefined : "new-card"}
      onSubmit={submit}
      onChange={onDirty}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !pending) close()
      }}
      className="grid min-w-0 gap-3 rounded-xl border bg-card p-3.5 text-xs font-medium shadow-raised"
    >
      <h3 className="flex items-center gap-2 border-b pb-2.5 text-sm font-semibold">
        <span aria-hidden className="h-4 w-1 rounded-full bg-primary" />
        {task ? "Edit task" : "New task"}
      </h3>
      <label className={label}>
        Task name
        <Input
          className={cn(field, "h-10 font-medium")}
          autoFocus
          required
          maxLength={120}
          value={title}
          placeholder="What needs to be done?"
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <label className={label}>
        Project
        <Select
          className={field}
          name="project"
          defaultValue={
            projects.find((p) => p.id === (task?.project ?? project))?.id ??
            projects[0]?.id
          }
        >
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className={label}>
          Status
          <Select className={field} name="stage" defaultValue={stage}>
            {stages.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </Select>
        </label>
        <label className={label}>
          Priority
          <Select
            className={field}
            name="priority"
            defaultValue={task?.priority ?? "Medium"}
          >
            {priorities.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </Select>
        </label>
      </div>
      <label className={label}>
        Assignee
        <Select
          className={field}
          name="owner"
          defaultValue={task?.owner ?? data.viewer.id}
        >
          {data.members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </Select>
      </label>
      <label className={label}>
        Due date
        <Input
          className={field}
          type="date"
          name="due"
          required
          defaultValue={task?.due ?? localDay()}
        />
      </label>
      <label className={label}>
        Labels
        <Input
          className={field}
          name="labels"
          maxLength={180}
          placeholder="Design, QA"
          defaultValue={task?.labels.join(", ")}
        />
      </label>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2 border-t pt-3">
        <Button
          size="sm"
          className="flex-1"
          type="submit"
          disabled={pending || !title.trim()}
        >
          {task ? "Save" : "Add card"}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={pending}
          onClick={close}
        >
          Cancel
        </Button>
      </div>
    </form>
  )
}
