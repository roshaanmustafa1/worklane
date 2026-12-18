"use client"

import { useWorkspace } from "../dashboard/context"
import { TaskProperties } from "./task-properties"
import { TaskDescription } from "./task-description"
import { TaskChecklist } from "./task-checklist"
import { TaskDiscussion } from "./task-discussion"
import { TaskActivity } from "./task-activity"
import { TaskTimer } from "../views/timer"

export function TaskDetail({ taskId }: { taskId: string }) {
  const { data } = useWorkspace()
  const task = data.tasks.find((entry) => entry.id === taskId)
  if (!task) return <p role="status">This task is no longer available.</p>
  return (
    <div className="grid min-w-0 gap-6 md:grid-cols-3">
      <div className="min-w-0 space-y-6 md:col-span-2">
        <TaskDescription task={task} />
        <div className="border-t pt-6">
          <TaskChecklist task={task} />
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
