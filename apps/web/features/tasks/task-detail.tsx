"use client"

import { useWorkspace } from "../dashboard/context"
import { canWrite } from "../dashboard/modules"
import { TaskProperties } from "./task-properties"
import { TaskEditForm } from "./task-edit-form"
import { TaskDescription } from "./task-description"
import { TaskChecklist } from "./task-checklist"
import { TaskDiscussion } from "./task-discussion"
import { TaskFiles } from "./task-files"
import { TaskActivity } from "./task-activity"
import { TaskTimer } from "../views/timer"

export function TaskDetail({
  taskId,
  editing = false,
}: {
  taskId: string
  editing?: boolean
}) {
  const { data } = useWorkspace()
  const task = data.tasks.find((entry) => entry.id === taskId)
  if (!task) return <p role="status">This task is no longer available.</p>
  if (editing && canWrite(data.viewer.role)) return <TaskEditForm task={task} />
  return (
    <div className="grid min-w-0 gap-6 md:grid-cols-3">
      <div className="min-w-0 space-y-6 md:col-span-2">
        <TaskDescription task={task} />
        <div className="border-t pt-6">
          <TaskChecklist task={task} readOnly />
        </div>
        <div className="border-t pt-6">
          <TaskFiles task={task} readOnly />
        </div>
        <div className="border-t pt-6">
          <TaskDiscussion task={task} />
        </div>
        <TaskActivity taskId={task.id} />
      </div>
      <aside className="min-w-0">
        <TaskProperties task={task} />
        <div className="mt-4">
          <TaskTimer taskId={task.id} />
        </div>
      </aside>
    </div>
  )
}
