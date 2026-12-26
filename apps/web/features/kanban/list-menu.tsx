import { useState, type FormEvent } from "react"
import { MoreHorizontal } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { useWorkspace } from "../dashboard/context"
import { LIST_NAME_LIMIT } from "../dashboard/data/projects"
import { useTranslation } from "react-i18next"

/** The three dots on a project's own list: rename it or delete it. */
export function ListMenu({
  name,
  project,
  onEdit,
}: {
  name: string
  project: string
  onEdit: () => void
}) {
  const { t } = useTranslation()
  const { save } = useWorkspace()
  async function remove() {
    if (
      !window.confirm(
        t('Delete the list "{{name}}"? Its cards move to "To do".', { name })
      )
    )
      return
    const message = await save({ type: "delete-list", id: project, name }, true)
    if (message) window.alert(message)
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            size="icon-xs"
            variant="ghost"
            aria-label={t("List options for {{name}}", { name })}
          />
        }
      >
        <MoreHorizontal />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onClick={onEdit}>{t("Edit")}</DropdownMenuItem>
        <DropdownMenuItem onClick={remove}>{t("Delete")}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Takes the list title's place while it is being renamed. */
export function RenameList({
  name,
  project,
  close,
}: {
  name: string
  project: string
  close: () => void
}) {
  const { t } = useTranslation()
  const { save } = useWorkspace()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const newName = String(new FormData(event.currentTarget).get("name")).trim()
    if (newName === name) return close()
    setPending(true)
    const message = await save(
      { type: "rename-list", id: project, name, newName },
      true
    )
    setPending(false)
    if (message) setError(message)
    else close()
  }
  return (
    <form
      aria-label={t("Rename list {{name}}", { name })}
      onSubmit={submit}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !pending) close()
      }}
      className="grid gap-2 px-1"
    >
      <Input
        name="name"
        aria-label={t("List name")}
        defaultValue={name}
        required
        maxLength={LIST_NAME_LIMIT}
        autoFocus
        onFocus={(event) => event.target.select()}
      />
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button size="xs" type="submit" disabled={pending}>
          {pending ? t("Saving…") : t("Save")}
        </Button>
        <Button
          size="xs"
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
