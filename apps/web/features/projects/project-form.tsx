import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useWorkspace } from "../dashboard/context"
import { DESCRIPTION_LIMIT, NAME_LIMIT } from "../dashboard/data/projects"
import { accents, type Project } from "../dashboard/model"
import { useTranslation } from "react-i18next"

export const accentNames = { success: "Green", info: "Blue", warning: "Amber" }

export function ProjectForm({
  project,
  close,
}: {
  project?: Project
  close: () => void
}) {
  const { t } = useTranslation()
  const { data, save } = useWorkspace()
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
      members: form.getAll("members").map(String),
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
      aria-label={
        project ? t("Edit {{name}}", { name: project.name }) : t("New project")
      }
      className="grid gap-3 rounded-2xl border border-ring bg-card p-4 text-sm font-medium shadow-panel motion-safe:animate-in motion-safe:duration-400 motion-safe:fade-in"
    >
      <label className="grid gap-1.5">
        {t("Project name")}
        <Input
          name="name"
          autoFocus
          required
          maxLength={NAME_LIMIT}
          defaultValue={project?.name}
        />
      </label>
      <label className="grid gap-1.5">
        {t("Description")}
        <Textarea
          name="description"
          maxLength={DESCRIPTION_LIMIT}
          defaultValue={project?.description}
        />
      </label>
      <label className="grid gap-1.5">
        {t("Color")}
        <Select name="accent" defaultValue={project?.accent ?? "info"}>
          {accents.map((accent) => (
            <option key={accent} value={accent}>
              {t(accentNames[accent])}
            </option>
          ))}
        </Select>
      </label>
      <fieldset className="grid gap-1.5">
        <legend className="mb-1.5">{t("Team members")}</legend>
        {data.members.map((member) => (
          <label
            key={member.id}
            className="flex items-center gap-2 font-normal"
          >
            <input
              type="checkbox"
              name="members"
              value={member.id}
              defaultChecked={project?.members?.includes(member.id)}
              className="size-4 accent-primary"
            />
            {member.name}
          </label>
        ))}
      </fieldset>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {project ? t("Save project") : t("Create project")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={pending}
          onClick={close}
        >
          {t("Cancel")}
        </Button>
      </div>
    </form>
  )
}
