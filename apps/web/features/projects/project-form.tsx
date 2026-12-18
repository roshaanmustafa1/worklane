import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useWorkspace } from "../dashboard/context"
import { DESCRIPTION_LIMIT, NAME_LIMIT } from "../dashboard/data/projects"
import { accents, type Project } from "../dashboard/model"

export const accentNames = { success: "Green", info: "Blue", warning: "Amber" }

export function ProjectForm({
  project,
  close,
}: {
  project?: Project
  close: () => void
}) {
  const { save } = useWorkspace()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const form = new FormData(event.currentTarget)
    const fields = {
      name: String(form.get("name") ?? ""),
      description: String(form.get("description") ?? ""),
      accent: accents.find((a) => a === form.get("accent")) ?? "info",
    }
    setPending(true)
    setError("")
    const message = await save(
      project
        ? { type: "edit-project", id: project.id, fields }
        : { type: "create-project", fields },
      true
    )
    if (message) {
      setError(message)
      setPending(false)
    } else close()
  }
  return (
    <form
      onSubmit={submit}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !pending) close()
      }}
      aria-label={project ? "Edit " + project.name : "New project"}
      className="grid gap-3 rounded-xl border border-ring bg-card p-4 text-sm font-medium"
    >
      <label className="grid gap-1.5">
        Project name
        <Input
          name="name"
          autoFocus
          required
          maxLength={NAME_LIMIT}
          defaultValue={project?.name}
        />
      </label>
      <label className="grid gap-1.5">
        Description
        <Textarea
          name="description"
          maxLength={DESCRIPTION_LIMIT}
          defaultValue={project?.description}
        />
      </label>
      <label className="grid gap-1.5">
        Color
        <Select name="accent" defaultValue={project?.accent ?? "info"}>
          {accents.map((accent) => (
            <option key={accent} value={accent}>
              {accentNames[accent]}
            </option>
          ))}
        </Select>
      </label>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {project ? "Save project" : "Create project"}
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
