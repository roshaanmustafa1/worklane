import { Trash2 } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { useWorkspace } from "../dashboard/context"
import type { Task } from "../dashboard/model"
import { canManage } from "../dashboard/modules"
import { confirmDeleteTask } from "./confirm-delete"
import { useTaskAction } from "./use-task-action"

export function TaskDelete({ task }: { task: Task }) {
  const { t } = useTranslation()
  const { data, open } = useWorkspace()
  const { commit, pending, error } = useTaskAction()
  if (!canManage(data.viewer.role)) return null
  return (
    // Beside the other actions, pushed to the far end.
    <div className="ms-auto space-y-2">
      <Button
        variant="destructive"
        size="sm"
        disabled={pending}
        onClick={() => {
          if (confirmDeleteTask(task.title))
            commit({ type: "delete-task", id: task.id }, () => open(null))
        }}
      >
        <Trash2 aria-hidden />
        {t("Delete task")}
      </Button>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
