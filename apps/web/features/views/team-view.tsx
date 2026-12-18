import { useState } from "react"
import { Button } from "@/components/ui/button"
import { useWorkspace } from "../dashboard/context"
import { localDay } from "../dashboard/model"
import { inviteRoles } from "../dashboard/modules"
import { Avatar, Card, Empty } from "../dashboard/shared"
import { RecordForm } from "./record-form"

export function TeamView() {
  const { data, open, save } = useWorkspace()
  const [expanded, setExpanded] = useState("")
  return (
    <>
      <Card title="Members">
        <ul>
          {data.members.map((member) => {
            const tasks = data.tasks.filter(
              (t) => t.owner === member.id && !t.done
            )
            const overdue = tasks.filter((t) => t.due < localDay()).length
            const shown = expanded === member.id
            return (
              <li key={member.id} className="border-t py-3 text-sm">
                <div className="flex flex-wrap items-center gap-3">
                  <Avatar member={member} />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium wrap-anywhere">{member.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {member.role} · Active (demo)
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {tasks.length} open · {overdue} overdue
                  </span>
                  <Button
                    variant="outline"
                    size="xs"
                    aria-expanded={shown}
                    onClick={() => setExpanded(shown ? "" : member.id)}
                  >
                    {shown ? "Hide tasks" : "View tasks"}
                  </Button>
                </div>
                {shown && (
                  <ul className="mt-2 space-y-1 ps-11">
                    {tasks.map((task) => (
                      <li key={task.id}>
                        <button
                          className="cursor-pointer text-start wrap-anywhere hover:text-primary"
                          onClick={() => open(task)}
                        >
                          {task.title}
                        </button>
                      </li>
                    ))}
                    {!tasks.length && (
                      <li className="text-muted-foreground">No open tasks.</li>
                    )}
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
      </Card>
      <section aria-label="Invite people" className="space-y-2">
        <h2 className="font-semibold">Invite people</h2>
        <p className="text-sm text-muted-foreground">
          Demo only: no email is sent and no access is granted.
        </p>
        <RecordForm
          label="Invite a person"
          submitLabel="Add pending invitation"
          fields={[
            {
              name: "email",
              label: "Email",
              type: "email",
              required: true,
              maxLength: 254,
            },
            {
              name: "role",
              label: "Role",
              type: "select",
              options: inviteRoles,
              value: "Member",
            },
          ]}
          toChange={(value) => ({
            type: "invite",
            email: value("email"),
            role: inviteRoles.find((r) => r === value("role")) ?? "Member",
          })}
        />
      </section>
      <Card title="Pending invitations">
        <ul>
          {data.invitations.map((invitation) => (
            <li
              key={invitation.id}
              className="flex flex-wrap items-center gap-3 border-t py-3 text-sm"
            >
              <span className="min-w-0 flex-1 wrap-anywhere">
                {invitation.email}
              </span>
              <span className="text-xs text-muted-foreground">
                {invitation.role} · Pending
              </span>
              <Button
                variant="destructive"
                size="xs"
                aria-label={"Revoke invitation for " + invitation.email}
                onClick={() =>
                  save({
                    type: "remove",
                    collection: "invitations",
                    id: invitation.id,
                  })
                }
              >
                Revoke
              </Button>
            </li>
          ))}
        </ul>
        {!data.invitations.length && <Empty>No pending invitations.</Empty>}
      </Card>
    </>
  )
}
