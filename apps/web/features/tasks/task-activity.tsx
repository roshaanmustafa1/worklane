import { useWorkspace } from "../dashboard/context"
import { TaskTime } from "./task-discussion"

export function TaskActivity({ taskId }: { taskId: string }) {
  const { data } = useWorkspace()
  const entries = data.activity.filter((entry) => entry.task === taskId)
  return (
    <details className="rounded-2xl border p-4">
      <summary className="cursor-pointer text-sm font-semibold">
        Activity · {entries.length}
      </summary>
      {entries.length ? (
        <ol className="mt-4 space-y-4">
          {entries.map((entry) => (
            <li key={entry.id} className="space-y-1 text-sm">
              <p className="wrap-anywhere">
                <span className="font-medium">
                  {data.members.find((member) => member.id === entry.actor)
                    ?.name ?? "Former member"}
                </span>{" "}
                <span className="text-muted-foreground">
                  {entry.action.replace(/ ·$/, "")} this task
                </span>
              </p>
              <TaskTime time={entry.time} />
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">
          Changes to this task will appear here.
        </p>
      )}
    </details>
  )
}
