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
      className="grid min-w-0 gap-2.5 rounded-lg border border-ring bg-card p-3 text-xs font-medium"
    >
      <label className="grid min-w-0 gap-1">
        Task name
        <Input
          autoFocus
          required
          maxLength={120}
          value={title}
          placeholder="Task name"
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <label className="grid min-w-0 gap-1">
        Project
        <Select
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
      <label className="grid min-w-0 gap-1">
        Status
        <Select name="stage" defaultValue={stage}>
          {stages.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
      </label>
      <label className="grid min-w-0 gap-1">
        Assignee
        <Select name="owner" defaultValue={task?.owner ?? data.viewer.id}>
          {data.members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </Select>
      </label>
      <label className="grid min-w-0 gap-1">
        Priority
        <Select name="priority" defaultValue={task?.priority ?? "Medium"}>
          {priorities.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </Select>
      </label>
      <label className="grid min-w-0 gap-1">
        Due date
        <Input
          type="date"
          name="due"
          required
          defaultValue={task?.due ?? localDay()}
        />
      </label>
      <label className="grid min-w-0 gap-1">
        Labels
        <Input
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
      <div className="flex gap-2 pt-1">
        <Button size="sm" type="submit" disabled={pending || !title.trim()}>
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
