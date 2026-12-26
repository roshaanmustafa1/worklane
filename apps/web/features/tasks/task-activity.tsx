import { useWorkspace } from "../dashboard/context"
import { TaskTime } from "./task-discussion"
import { useTranslation } from "react-i18next"

export function TaskActivity({ taskId }: { taskId: string }) {
  const { t } = useTranslation()
  const { data } = useWorkspace()
  const entries = data.activity.filter((entry) => entry.task === taskId)
  return (
    <details className="rounded-2xl border p-4">
      <summary className="cursor-pointer text-sm font-semibold">
        {t("Activity ·")} {entries.length}
      </summary>
      {entries.length ? (
        <ol
          tabIndex={0}
          className="mt-4 max-h-48 space-y-4 overflow-y-auto overscroll-contain pe-2 focus-visible:outline-ring"
        >
          {entries.map((entry) => (
            <li key={entry.id} className="space-y-1 text-sm">
              <p className="wrap-anywhere">
                <span className="font-medium">
                  {data.members.find((member) => member.id === entry.actor)
                    ?.name ?? t("Former member")}
                </span>{" "}
                <span className="text-muted-foreground">
                  {entry.action.replace(/ ·$/, "")} {t("this task")}
                </span>
              </p>
              <TaskTime time={entry.time} />
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">
          {t("Changes to this task will appear here.")}
        </p>
      )}
    </details>
  )
}
