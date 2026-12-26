import { currentLocale } from "@/lib/i18n"
import { useWorkspace } from "../context"
import { dueLabel, localDay } from "../model"
import { Button } from "@/components/ui/button"
import { Card, Empty } from "../shared"
import { useTranslation } from "react-i18next"

export function Deadlines({ compact = false }: { compact?: boolean }) {
  const { t: tr } = useTranslation()
  const { data, open, navigate } = useWorkspace()
  const tasks = data.tasks
    .filter((t) => !t.done)
    .sort((a, b) => a.due.localeCompare(b.due))
  return (
    <Card
      title={compact ? tr("Upcoming deadlines") : tr("Deadlines")}
      action={
        compact && (
          <Button
            size="xs"
            variant="link"
            onClick={() => navigate("Deadlines")}
          >
            {tr("View all")}
          </Button>
        )
      }
    >
      {tasks.slice(0, compact ? 4 : undefined).map((t) => {
        const date = new Date(t.due + "T12:00:00")
        return (
          <button
            key={t.id}
            onClick={() => open(t)}
            className="flex w-full cursor-pointer items-center gap-3 border-t py-3 text-start text-sm hover:text-primary"
          >
            <span className="grid w-11 shrink-0 place-items-center rounded-lg bg-muted py-1 font-semibold">
              <span className="text-xs font-normal text-muted-foreground uppercase">
                {date.toLocaleDateString(currentLocale(), { month: "short" })}
              </span>
              {date.getDate()}
            </span>
            <span className="min-w-0 space-y-1">
              <span className="block truncate font-medium">{t.title}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {data.projects.find((p) => p.id === t.project)?.name} ·{" "}
                {t.due < localDay() ? tr("Overdue") : dueLabel(t.due)}
              </span>
            </span>
          </button>
        )
      })}
      {!tasks.length && <Empty>{tr("No upcoming deadlines.")}</Empty>}
    </Card>
  )
}
