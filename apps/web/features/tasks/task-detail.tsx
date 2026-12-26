"use client"

import { Share2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { shareOnWhatsApp } from "./share"
import { useWorkspace } from "../dashboard/context"
import { canWrite } from "../dashboard/modules"
import { TaskProperties } from "./task-properties"
import { TaskEditForm } from "./task-edit-form"
import { TaskDescription } from "./task-description"
import { TaskChecklist } from "./task-checklist"
import { TaskDiscussion } from "./task-discussion"
import { TaskFiles } from "./task-files"
import { TaskActivity } from "./task-activity"
import { TaskDelete } from "./task-delete"
import { TaskTimer } from "../views/timer"
import { useTranslation } from "react-i18next"

export function TaskDetail({
  taskId,
  editing = false,
}: {
  taskId: string
  editing?: boolean
}) {
  const { t } = useTranslation()
  const { data } = useWorkspace()
  const task = data.tasks.find((entry) => entry.id === taskId)
  if (!task)
    return <p role="status">{t("This task is no longer available.")}</p>
  if (editing && canWrite(data.viewer.role)) return <TaskEditForm task={task} />
  return (
    // The task on the left with its properties at the foot; the talk beside it.
    <div className="grid min-w-0 gap-5 md:grid-cols-5">
      <div className="min-w-0 space-y-4 md:col-span-3">
        <TaskDescription task={task} />
        <div className="border-t pt-4">
          <TaskChecklist task={task} readOnly />
        </div>
        <div className="border-t pt-4">
          <TaskFiles task={task} readOnly />
        </div>
        <TaskProperties task={task} />
        <div className="flex flex-wrap items-center gap-3 border-t pt-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => shareOnWhatsApp(data.workspace.id, task)}
          >
            <Share2 aria-hidden />
            {t("Share on WhatsApp")}
          </Button>
          <TaskTimer taskId={task.id} />
          <TaskDelete task={task} />
        </div>
        <TaskActivity taskId={task.id} />
      </div>
      <aside className="min-w-0 md:col-span-2 md:flex md:flex-col md:border-s md:ps-5">
        <TaskDiscussion task={task} />
      </aside>
    </div>
  )
}
