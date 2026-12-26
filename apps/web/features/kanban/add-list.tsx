import { useState, type FormEvent } from "react"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { useWorkspace } from "../dashboard/context"
import { LIST_NAME_LIMIT } from "../dashboard/data/projects"
import { useTranslation } from "react-i18next"

/** Adds a column of its own to one project's board. */
export function AddList({ project }: { project: string }) {
  const { t } = useTranslation()
  const { data, save } = useWorkspace()
  const projects = data.projects.filter((p) => !p.archived)
  const [adding, setAdding] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  function close() {
    setAdding(false)
    setError("")
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const form = new FormData(event.currentTarget)
    setPending(true)
    const message = await save(
      {
        type: "add-list",
        id: project || String(form.get("project")),
        name: String(form.get("name")),
      },
      true
    )
    setPending(false)
    if (message) setError(message)
    else close()
  }
  if (!adding)
    return (
      <Button
        size="sm"
        variant="outline"
        className="self-start justify-self-start"
        disabled={!projects.length}
        onClick={() => setAdding(true)}
      >
        <Plus />
        {t("Add Another List")}
      </Button>
    )
  return (
    <form
      aria-label={t("Add another list")}
      onSubmit={submit}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !pending) close()
      }}
      className="grid w-64 gap-2 self-start rounded-2xl border bg-card p-3 shadow-panel motion-safe:animate-in motion-safe:duration-400 motion-safe:fade-in"
    >
      <Input
        name="name"
        aria-label={t("List name")}
        placeholder={t("List name")}
        required
        maxLength={LIST_NAME_LIMIT}
        autoFocus
      />
      {!project && (
        <Select name="project" aria-label={t("Project for this list")}>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button size="sm" type="submit" disabled={pending}>
          {pending ? t("Adding…") : t("Add list")}
        </Button>
        <Button
          size="sm"
          type="button"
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
