import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { DoneSpark } from "@/components/ui/done-spark"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../dashboard/context"
import { labelTone } from "../dashboard/shared"
import {
  priorities,
  stages,
  type Task,
  type TaskFields,
} from "../dashboard/model"
import { useTaskAction } from "./use-task-action"

export function TaskProperties({ task }: { task: Task }) {
  const { data } = useWorkspace()
  const [editing, setEditing] = useState(false)
  const { commit, pending, error } = useTaskAction()
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const value = (name: string) => String(form.get(name) ?? "")
    const fields: TaskFields = {
      title: value("title"),
      project: value("project"),
      owner: value("owner"),
      due: value("due"),
      stage: stages.find((stage) => stage === value("stage")) ?? task.stage,
      priority:
        priorities.find((priority) => priority === value("priority")) ??
        task.priority,
      labels: [
        ...new Set(
          value("labels")
            .split(",")
            .map((label) => label.trim())
            .filter(Boolean)
        ),
      ],
    }
    commit({ type: "edit", id: task.id, fields }, () => setEditing(false))
  }
  return (
    <section
      aria-labelledby="task-properties"
      className="space-y-4 rounded-xl border bg-card p-4 text-card-foreground"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 id="task-properties" className="text-sm font-semibold">
          Properties
        </h3>
        {!editing && (
          <Button size="xs" variant="outline" onClick={() => setEditing(true)}>
            Edit
          </Button>
        )}
      </div>
      {editing ? (
        <form
          onSubmit={submit}
          aria-describedby={error ? "properties-error" : undefined}
        >
          <fieldset disabled={pending} className="grid gap-3 text-sm">
            <label className="grid gap-1.5">
              Task name
              <Input
                name="title"
                required
                maxLength={120}
                defaultValue={task.title}
                autoFocus
              />
            </label>
            <label className="grid gap-1.5">
              Project
              <Select name="project" defaultValue={task.project}>
                {data.projects
                  .filter((p) => !p.archived || p.id === task.project)
                  .map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
              </Select>
            </label>
            <label className="grid gap-1.5">
              Status
              <Select name="stage" defaultValue={task.stage}>
                {stages.map((stage) => (
                  <option key={stage}>{stage}</option>
                ))}
              </Select>
            </label>
            <label className="grid gap-1.5">
              Assignee
              <Select name="owner" defaultValue={task.owner}>
                {data.members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </Select>
            </label>
            <label className="grid gap-1.5">
              Priority
              <Select name="priority" defaultValue={task.priority}>
                {priorities.map((priority) => (
                  <option key={priority}>{priority}</option>
                ))}
              </Select>
            </label>
            <label className="grid gap-1.5">
              Due date
              <Input type="date" name="due" required defaultValue={task.due} />
            </label>
            <label className="grid gap-1.5">
              Labels
              <Input
                name="labels"
                maxLength={180}
                defaultValue={task.labels.join(", ")}
                placeholder="Design, QA"
              />
            </label>
            <div className="flex gap-2">
              <Button type="submit" size="sm">
                {pending ? "Saving…" : "Save changes"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setEditing(false)}
              >
                Cancel
              </Button>
            </div>
          </fieldset>
        </form>
      ) : (
        <>
          <dl className="grid gap-4 text-sm">
            {[
              ["Status", task.stage],
              [
                "Assignee",
                data.members.find((member) => member.id === task.owner)?.name,
              ],
              ["Priority", task.priority],
              [
                "Project",
                data.projects.find((project) => project.id === task.project)
                  ?.name,
              ],
              [
                "Due date",
                new Date(task.due + "T12:00:00").toLocaleDateString("en-US", {
                  dateStyle: "medium",
                }),
              ],
            ].map(([label, value]) => (
              <div key={label} className="space-y-1">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="font-medium wrap-anywhere">{value}</dd>
              </div>
            ))}
            <div className="space-y-2">
              <dt className="text-xs text-muted-foreground">Labels</dt>
              <dd className="flex flex-wrap gap-1">
                {task.labels.length
                  ? task.labels.map((label) => (
                      <span
                        key={label}
                        className={cn(
                          "max-w-full rounded-md px-2 py-1 text-xs font-semibold wrap-anywhere text-white",
                          labelTone(label)
                        )}
                      >
                        {label}
                      </span>
                    ))
                  : "No labels"}
              </dd>
            </div>
          </dl>
          <DoneSpark disabled={task.done}>
            <Button
              className="w-full"
              variant={task.done ? "outline" : "default"}
              disabled={pending}
              onClick={() => commit({ type: "toggle", id: task.id })}
            >
              {task.done ? "Reopen task" : "Mark complete"}
            </Button>
          </DoneSpark>
        </>
      )}
      {error && (
        <p
          id="properties-error"
          role="alert"
          className="text-sm text-destructive"
        >
          {error}
        </p>
      )}
    </section>
  )
}
