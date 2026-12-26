import dynamic from "next/dynamic"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { connected } from "../../api/client"
import { useWorkspace, type Panel } from "../context"
import { TaskDetailSkeleton } from "../skeletons"
import { notificationsFor } from "../notifications"
import { ActivityList } from "../widgets/activity"
import { AddTask } from "./add-task"
import { Customize } from "./customize"
import { Search } from "./search"
import { useTranslation } from "react-i18next"

const TaskDetail = dynamic(
  () => import("../../tasks/task-detail").then((module) => module.TaskDetail),
  {
    loading: () => <TaskDetailSkeleton />,
  }
)

const panelKey = (panel: Panel) =>
  typeof panel === "string"
    ? panel
    : panel && panel.id + (panel.edit ? ":edit" : "")

export function Panels() {
  const { panel, open } = useWorkspace()
  // Kept after closing, so the dialog still has content while it fades out.
  const [last, setLast] = useState(panel)
  if (panel && panelKey(panel) !== panelKey(last)) setLast(panel)
  const shown = panel ?? last
  return (
    // Stays mounted while closed: a dialog that mounts open does not animate.
    <Dialog
      open={Boolean(panel)}
      onOpenChange={(next) => {
        if (!next) open(null)
      }}
    >
      {shown && <PanelContent key={panelKey(shown)} panel={shown} />}
    </Dialog>
  )
}

function PanelContent({ panel }: { panel: NonNullable<Panel> }) {
  const { t } = useTranslation()
  const { data, save, navigate } = useWorkspace()
  const task =
    typeof panel === "object"
      ? data.tasks.find((entry) => entry.id === panel.id)
      : null
  const editing = typeof panel === "object" && Boolean(panel.edit)
  const headings = {
    search: ["Search workspace", data.workspace.name],
    notifications: ["Notifications", "Updates from your team"],
    customize: [
      "Customize dashboard",
      "Choose at least one widget to show in this workspace.",
    ],
    add: [
      "Add task",
      connected
        ? "The task is assigned to you."
        : "Assigned to you in this demo workspace.",
    ],
  } as const
  const [title, description] =
    typeof panel === "string"
      ? headings[panel]
      : [
          task
            ? editing
              ? t("Edit task")
              : task.title
            : t("Task unavailable"),
          data.projects.find((p) => p.id === task?.project)?.name ??
            "This task may have been removed.",
        ]
  return (
    <DialogContent
      title={t(title)}
      description={t(description)}
      bare={panel === "search"}
      banner={Boolean(task) && !editing}
      className={
        task
          ? // As tall as the task needs, centred, up to most of the screen.
            "max-h-[90vh] max-w-6xl"
          : undefined
      }
    >
      {panel === "search" && <Search />}
      {panel === "notifications" && (
        <>
          <ActivityList notifications />
          <Button
            variant="outline"
            className="mt-3"
            disabled={notificationsFor(data).every((a) => a.read)}
            onClick={() => save({ type: "read" })}
          >
            {t("Mark all as read")}
          </Button>
          <Button
            variant="link"
            className="mt-3"
            onClick={() => navigate("Notifications")}
          >
            {t("View all")}
          </Button>
        </>
      )}
      {panel === "customize" && <Customize />}
      {panel === "add" && <AddTask />}
      {task && <TaskDetail taskId={task.id} editing={editing} />}
    </DialogContent>
  )
}
