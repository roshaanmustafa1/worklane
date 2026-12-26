import { assigneesOf } from "../model"
import { useWorkspace } from "../context"
import { roleName } from "../modules"
import { Avatar, Card } from "../shared"
import { useTranslation } from "react-i18next"
export function Team() {
  const { t: tr } = useTranslation()
  const { data } = useWorkspace()
  return (
    <Card
      title={tr("Team")}
      action={
        <span className="text-xs text-muted-foreground">
          {data.members.length} {tr("members")}
        </span>
      }
    >
      {data.members.map((member) => {
        const count = data.tasks.filter(
          (t) => assigneesOf(t).includes(member.id) && !t.done
        ).length
        return (
          <div
            key={member.id}
            className="flex items-center gap-3 border-t py-3 text-sm"
          >
            <Avatar member={member} />
            <div>
              <p className="font-medium">{member.name}</p>
              <p className="text-xs text-muted-foreground">
                {tr(roleName(member.role))}
              </p>
            </div>
            <span className="ms-auto text-xs text-muted-foreground">
              {count} {tr("open")}
            </span>
          </div>
        )
      })}
    </Card>
  )
}
