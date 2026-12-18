import dynamic from "next/dynamic"
import { ThemeSwitcher } from "@/components/theme-switcher"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import Link from "next/link"
import { connected, signOut } from "../../api/client"
import { useWorkspace } from "../context"
import { notificationsFor } from "../notifications"
import { ActivityList } from "../widgets/activity"
import { AddTask } from "./add-task"
import { Customize } from "./customize"
import { Search } from "./search"

const TaskDetail = dynamic(
  () => import("../../tasks/task-detail").then((module) => module.TaskDetail),
  {
    loading: () => (
      <p role="status" className="text-sm text-muted-foreground">
        Loading task details…
      </p>
    ),
  }
)

export function Panels() {
  const { data, panel, open, save, navigate } = useWorkspace()
  if (!panel) return null
  const task =
    typeof panel === "object"
      ? data.tasks.find((entry) => entry.id === panel.id)
      : null
  const headings = {
    search: ["Search workspace", data.workspace.name],
    profile: [data.viewer.name, data.viewer.role + " · " + data.workspace.name],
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
          task?.title ?? "Task unavailable",
          data.projects.find((p) => p.id === task?.project)?.name ??
            "This task may have been removed.",
        ]
  return (
    <Dialog
      key={typeof panel === "string" ? panel : panel.id}
      open
      onOpenChange={(next) => {
        if (!next) open(null)
      }}
    >
      <DialogContent
        title={title}
        description={description}
        className={task ? "max-w-5xl" : undefined}
      >
        {panel === "search" && <Search />}
        {panel === "profile" && (
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            Appearance
            <ThemeSwitcher />
            {connected ? (
              <Button
                variant="outline"
                className="w-full"
                onClick={() => signOut()}
              >
                Sign out
              </Button>
            ) : (
              <Link
                href="/sign-in"
                className="w-full font-medium text-primary underline-offset-4 hover:underline"
              >
                Preview account screens
              </Link>
            )}
          </div>
        )}
        {panel === "notifications" && (
          <>
            <ActivityList notifications />
            <Button
              variant="outline"
              className="mt-3"
              disabled={notificationsFor(data).every((a) => a.read)}
              onClick={() => save({ type: "read" })}
            >
              Mark all as read
            </Button>
            <Button
              variant="link"
              className="mt-3"
              onClick={() => navigate("Notifications")}
            >
              View all
            </Button>
          </>
        )}
        {panel === "customize" && <Customize />}
        {panel === "add" && <AddTask />}
        {task && <TaskDetail taskId={task.id} />}
      </DialogContent>
    </Dialog>
  )
}
