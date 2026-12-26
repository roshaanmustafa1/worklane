import { Check } from "lucide-react"
import { useWorkspace } from "../dashboard/context"
import { Avatar } from "../dashboard/shared"
import { useTranslation } from "react-i18next"

/** Checkboxes named "assignees"; read them with readAssignees. */
export function AssigneePicker({
  selected,
  form,
}: {
  selected: string[]
  /** The id of the form, when the picker is drawn outside it. */
  form?: string
}) {
  const { t } = useTranslation()
  const { data } = useWorkspace()
  return (
    <fieldset>
      <legend className="mb-2 text-xs font-semibold text-muted-foreground">
        {t("Assignees")}
      </legend>
      <div className="flex flex-wrap gap-2">
        {data.members.map((member) => (
          <label
            key={member.id}
            className="group flex cursor-pointer items-center gap-2 rounded-full border py-1 ps-1 pe-3 text-sm transition-colors select-none hover:border-primary/40 has-checked:border-primary has-checked:bg-primary/10 has-focus-visible:ring-2 has-focus-visible:ring-ring has-disabled:opacity-50"
          >
            <input
              type="checkbox"
              name="assignees"
              form={form}
              value={member.id}
              defaultChecked={selected.includes(member.id)}
              className="peer sr-only"
            />
            <Avatar member={member} className="size-6 text-[0.625rem]" />
            {member.name}
            <Check
              className="hidden size-3.5 text-primary peer-checked:block"
              aria-hidden
            />
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** The current primary assignee stays primary while still checked. */
export function readAssignees(form: FormData, current: string) {
  const ids = form.getAll("assignees").map(String)
  const owner = ids.includes(current) ? current : (ids[0] ?? current)
  return { owner, helpers: ids.filter((id) => id !== owner) }
}
