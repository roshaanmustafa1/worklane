import { Button } from "@/components/ui/button"
import { DoneSpark } from "@/components/ui/done-spark"
import { useWorkspace } from "../dashboard/context"
import { assigneesOf, type Task } from "../dashboard/model"
import { canWrite } from "../dashboard/modules"
import { useTaskAction } from "./use-task-action"

export function TaskProperties({ task }: { task: Task }) {
  const { data, open } = useWorkspace()
  const { commit, pending, error } = useTaskAction()
  return (
    <section
      aria-labelledby="task-properties"
      className="space-y-4 rounded-2xl border bg-card p-4 text-card-foreground shadow-panel"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 id="task-properties" className="text-sm font-semibold">
          Properties
        </h3>
        {canWrite(data.viewer.role) && (
          <Button
            size="xs"
            variant="outline"
            onClick={() => open({ id: task.id, edit: true })}
          >
            Edit task
          </Button>
        )}
      </div>
      <dl className="grid gap-4 text-sm">
        {[
          ["Status", task.stage],
          [
            "Assignees",
            data.members
              .filter((member) => assigneesOf(task).includes(member.id))
              .map((member) => member.name)
              .join(", "),
          ],
          ["Priority", task.priority],
          [
            "Project",
            data.projects.find((project) => project.id === task.project)?.name,
          ],
          [
            "Start date",
            new Date(task.start + "T12:00:00").toLocaleDateString("en-US", {
              dateStyle: "medium",
            }),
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
