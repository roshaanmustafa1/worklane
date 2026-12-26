import { ArrowUpRight, Globe, Smartphone, Megaphone } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../context"
import { tones } from "../shared"
import { useTranslation } from "react-i18next"

const icons = { success: Globe, info: Smartphone, warning: Megaphone }
export function Projects() {
  const { t: tr } = useTranslation()
  const { data, navigate } = useWorkspace()
  const active = data.projects.filter((p) => !p.archived)
  if (!active.length)
    return (
      <section className="space-y-3 rounded-2xl border bg-card p-5 text-sm shadow-panel">
        <h2 className="font-semibold">{tr("No projects yet")}</h2>
        <p className="text-muted-foreground">
          {tr("Create a project to start planning tasks.")}
        </p>
        <Button onClick={() => navigate("Projects")}>
          {tr("Create a project")}
        </Button>
      </section>
    )
  return (
    <section
      aria-label={tr("Projects")}
      className="stagger grid gap-4 md:grid-cols-3"
    >
      <h2 className="sr-only">{tr("Projects")}</h2>
      {active.map((project) => {
        const tasks = data.tasks.filter((t) => t.project === project.id)
        const done = tasks.filter((t) => t.done).length
        const percent = tasks.length
          ? Math.round((done / tasks.length) * 100)
          : 0
        const Icon = icons[project.accent]
        return (
          <button
            key={project.id}
            onClick={() => navigate({ project: project.id })}
            className="group min-w-0 cursor-pointer space-y-4 rounded-2xl border bg-card p-5 text-start shadow-panel hover:border-ring motion-safe:transition-colors"
          >
            <span className="flex items-center gap-3">
              <span
                className={cn(
                  "grid size-10 shrink-0 place-items-center rounded-lg",
                  tones[project.accent]
                )}
              >
                <Icon className="size-5" />
              </span>
              <span className="text-sm font-semibold">{project.name}</span>
              <ArrowUpRight className="ms-auto size-4 shrink-0 text-muted-foreground group-hover:text-primary" />
            </span>
            <span className="block space-y-2">
              <span className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {done} {tr("of")} {tasks.length} {tr("tasks")}
                </span>
                <strong className="text-foreground">{percent}%</strong>
              </span>
              <svg
                aria-hidden
                width="100%"
                height="6"
                className={cn(
                  "rounded-full bg-border",
                  {
                    success: "text-success",
                    info: "text-info",
                    warning: "text-warning",
                  }[project.accent]
                )}
              >
                <line
                  x1="0"
                  x2={percent + "%"}
                  y1="3"
                  y2="3"
                  stroke="currentColor"
                  strokeWidth="6"
                />
              </svg>
            </span>
          </button>
        )
      })}
    </section>
  )
}
