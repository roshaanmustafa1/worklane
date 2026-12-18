import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { useToast } from "@/components/ui/toast"
import { useWorkspace } from "../context"
import { localDay } from "../model"

export function AddTask() {
  const { view, data, save, open } = useWorkspace()
  const [title, setTitle] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const toast = useToast()
  const projects = data.projects.filter((p) => !p.archived)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    if (pending || !title.trim()) return
    setPending(true)
    setError("")
    const message = await save(
      {
        type: "create",
        fields: {
          title,
          owner: data.viewer.id,
          stage: "To do",
          priority: "Medium",
          labels: [],
          project: String(values.get("project") ?? ""),
          due: String(values.get("due") ?? ""),
        },
      },
      true
    )
    if (message) {
      setError(message)
      setPending(false)
    } else {
      open(null)
      toast.add({ title: "Task added to My tasks" })
    }
  }
  if (!projects.length)
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Create a project before adding tasks.
      </p>
    )
  return (
    <form className="grid gap-4 text-sm" onSubmit={submit}>
      <label className="grid gap-2">
        Task name
        <Input
          required
          maxLength={120}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What needs to be done?"
        />
      </label>
      <label className="grid gap-2">
        Project
        <Select
          name="project"
          defaultValue={
            projects.find(
              (p) => typeof view === "object" && p.id === view.project
            )?.id ?? projects[0]?.id
          }
        >
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
      </label>
      <label className="grid min-w-0 gap-2">
        Due date
        <Input name="due" type="date" required defaultValue={localDay()} />
      </label>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={pending || !title.trim()}>
        Create task
      </Button>
    </form>
  )
}
