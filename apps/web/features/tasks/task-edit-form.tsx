import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../dashboard/context"
import {
  assigneesOf,
  priorities,
  stagesOf,
  type Task,
  type TaskFields,
} from "../dashboard/model"
import { AssigneePicker, readAssignees } from "./assignee-picker"
import { TaskChecklist } from "./task-checklist"
import { TaskFiles } from "./task-files"
import { useTranslation } from "react-i18next"

const formId = "task-edit"
const label =
  "grid min-w-0 content-start gap-1.5 text-xs font-semibold text-muted-foreground"
const control = "font-normal text-card-foreground hover:border-primary/40"
const panel = "min-w-0 rounded-2xl border p-4"

/** Everything about a task, open for editing. */
export function TaskEditForm({ task }: { task: Task }) {
  const { t } = useTranslation()
  const { data, save, open } = useWorkspace()
  const toast = useToast()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  // The columns on offer follow the chosen project.
  const [projectId, setProjectId] = useState(task.project)
  const stages = stagesOf(data.projects.find((p) => p.id === projectId))
  const close = () => open({ id: task.id })
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const form = new FormData(event.currentTarget)
    const value = (name: string) => String(form.get(name) ?? "")
    const fields: TaskFields = {
      title: value("title"),
      project: value("project"),
      ...readAssignees(form, task.owner),
      start: value("start"),
      due: value("due"),
      stage: stages.find((stage) => stage === value("stage")) ?? task.stage,
      priority:
        priorities.find((priority) => priority === value("priority")) ??
        task.priority,
      labels: task.labels,
      description: value("description"),
    }
    setPending(true)
    setError("")
    const message = await save({ type: "edit", id: task.id, fields }, true)
    if (message) {
      setError(message)
      setPending(false)
    } else {
      toast.add({ title: t("Card updated"), description: fields.title })
      close()
    }
  }
  return (
    <div className="min-w-0">
      {/* Fields join this form by id, so checklist and files can sit between
          them without nesting one form in another. */}
      <form id={formId} onSubmit={submit} />
      <div className="grid min-w-0 gap-5 md:grid-cols-3">
        <div className="min-w-0 space-y-5 md:col-span-2">
          <fieldset disabled={pending} className="space-y-5">
            <label className={label}>
              {t("Task name")}
              <Input
                name="title"
                form={formId}
                required
                maxLength={120}
                defaultValue={task.title}
                autoFocus
                className={cn(control, "h-11 font-medium")}
              />
            </label>
            <label className={label}>
              {t("Description")}
              <Textarea
                name="description"
                form={formId}
                className={cn(control, "min-h-32 rounded-2xl")}
                maxLength={10000}
                defaultValue={task.description}
                placeholder={t(
                  "Add context, requirements, or a definition of done."
                )}
              />
            </label>
            <AssigneePicker form={formId} selected={assigneesOf(task)} />
          </fieldset>
          <div className={panel}>
            <TaskChecklist task={task} />
          </div>
          <div className={panel}>
            <TaskFiles task={task} />
          </div>
        </div>
        <aside className="min-w-0">
          <fieldset
            disabled={pending}
            className={cn(panel, "space-y-4 bg-muted/50 md:sticky md:top-0")}
          >
            <legend className="sr-only">{t("Properties")}</legend>
            <label className={label}>
              {t("Project")}
              <Select
                name="project"
                form={formId}
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className={control}
              >
                {data.projects
                  .filter((p) => !p.archived || p.id === task.project)
                  .map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
              </Select>
            </label>
            <label className={label}>
              {t("Status")}
              <Select
                name="stage"
                form={formId}
                defaultValue={task.stage}
                className={control}
              >
                {stages.map((stage) => (
                  <option key={stage} value={stage}>
                    {t(stage)}
                  </option>
                ))}
              </Select>
            </label>
            <label className={label}>
              {t("Priority")}
              <Select
                name="priority"
                form={formId}
                defaultValue={task.priority}
                className={control}
              >
                {priorities.map((priority) => (
                  <option key={priority} value={priority}>
                    {t(priority)}
                  </option>
                ))}
              </Select>
            </label>
            <label className={label}>
              {t("Start date")}
              <Input
                type="date"
                name="start"
                form={formId}
                required
                defaultValue={task.start}
                className={control}
              />
            </label>
            <label className={label}>
              {t("Due date")}
              <Input
                type="date"
                name="due"
                form={formId}
                required
                defaultValue={task.due}
                className={control}
              />
            </label>
          </fieldset>
        </aside>
      </div>
      {/* Stays in reach while the popup scrolls. */}
      <div className="sticky -bottom-6 z-10 -mx-6 mt-6 -mb-6 flex flex-wrap items-center justify-end gap-2 border-t bg-popover px-6 py-4">
        {error && (
          <p
            id="task-edit-error"
            role="alert"
            className="me-auto text-sm text-destructive"
          >
            {error}
          </p>
        )}
        <Button
          type="button"
          variant="ghost"
          disabled={pending}
          onClick={close}
        >
          {t("Cancel")}
        </Button>
        <Button type="submit" form={formId} disabled={pending}>
          {pending ? t("Saving…") : t("Save changes")}
        </Button>
      </div>
    </div>
  )
}
