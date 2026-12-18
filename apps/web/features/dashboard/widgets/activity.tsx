import { Button } from "@/components/ui/button"
import { useWorkspace } from "../context"
import { notificationsFor } from "../notifications"
import { Avatar, Card, Empty } from "../shared"
export function ActivityList({
  compact = false,
  notifications = false,
}: {
  compact?: boolean
  notifications?: boolean
}) {
  const { data, open } = useWorkspace()
  const entries = notifications ? notificationsFor(data) : data.activity
  if (!entries.length) return <Empty>No updates yet.</Empty>
  return entries.slice(0, compact ? 3 : undefined).map((a) => {
    const member = data.members.find((m) => m.id === a.actor)!
    const task = data.tasks.find((t) => t.id === a.task)!
    return (
      <button
        key={a.id}
        onClick={() => open(task)}
        className="flex w-full cursor-pointer items-center gap-3 border-t py-3 text-start text-sm hover:text-primary"
      >
        <Avatar member={member} />
        <span className="min-w-0 flex-1 wrap-anywhere">
          <strong className="font-medium">{member.name}</strong>{" "}
          <span className="text-muted-foreground">{a.action}</span> {task.title}
        </span>
        {notifications && !a.read && (
          <span className="size-2 rounded-full bg-success">
            <span className="sr-only">Unread</span>
          </span>
        )}
        <time
          className="text-xs text-muted-foreground"
          dateTime={new Date(a.time).toISOString()}
        >
          {new Date(a.time).toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })}
        </time>
      </button>
    )
  })
}
export function Activity({ compact = false }: { compact?: boolean }) {
  const { navigate } = useWorkspace()
  return (
    <Card
      title="Recent activity"
      action={
        compact && (
          <Button variant="link" size="xs" onClick={() => navigate("Activity")}>
            View all
          </Button>
        )
      }
    >
      <ActivityList compact={compact} />
    </Card>
  )
}
