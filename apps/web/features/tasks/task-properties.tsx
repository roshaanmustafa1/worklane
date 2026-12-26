import { currentLocale } from "@/lib/i18n"
import { Button } from "@/components/ui/button"
import { DoneSpark } from "@/components/ui/done-spark"
import { useWorkspace } from "../dashboard/context"
import { assigneesOf, type Task } from "../dashboard/model"
import { canWrite } from "../dashboard/modules"
import { useTaskAction } from "./use-task-action"
import { useTranslation } from "react-i18next"

export function TaskProperties({ task }: { task: Task }) {
  const { t } = useTranslation()
  const { data, open } = useWorkspace()
  const { commit, pending, error } = useTaskAction()
  return (
    <section
      aria-labelledby="task-properties"
      className="space-y-3 rounded-2xl border bg-card p-4 text-card-foreground shadow-panel"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 id="task-properties" className="text-sm font-semibold">
          {t("Properties")}
        </h3>
        {canWrite(data.viewer.role) && (
          <Button
            size="xs"
            variant="outline"
            onClick={() => open({ id: task.id, edit: true })}
          >
            {t("Edit task")}
          </Button>
        )}
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-3">
        {[
          ["Status", t(task.stage)],
          [
            "Assignees",
            data.members
              .filter((member) => assigneesOf(task).includes(member.id))
              .map((member) => member.name)
              .join(", "),
          ],
          ["Priority", t(task.priority)],
          [
            "Project",
            data.projects.find((project) => project.id === task.project)?.name,
          ],
          [
            "Start date",
            new Date(task.start + "T12:00:00").toLocaleDateString(
              currentLocale(),
              {
                dateStyle: "medium",
              }
            ),
          ],
          [
            "Due date",
            new Date(task.due + "T12:00:00").toLocaleDateString(
              currentLocale(),
              {
                dateStyle: "medium",
              }
            ),
          ],
        ].map(([label, value]) => (
          <div key={label} className="space-y-1">
            <dt className="text-xs text-muted-foreground">{t(label ?? "")}</dt>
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
          {task.done ? t("Reopen task") : t("Mark complete")}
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
