import { useTranslation } from "react-i18next"
import { useWorkspace } from "./context"

const tabs = [
  ["Tasks", "Kanban board"],
  ["Documents", "Documents"],
  ["Time", "Time"],
  ["Calendar", "Calendar"],
  ["Deadlines", "Deadlines"],
] as const

/** The views that open below the tabs, beside the task board itself. */
export const tabViews: readonly string[] = tabs.slice(1).map(([, view]) => view)

/** Stays in place while the content below it changes. */
export function TaskTabs({ onTasks }: { onTasks?: () => void }) {
  const { t } = useTranslation()
  const { view, navigate } = useWorkspace()
  const current =
    typeof view === "string" && tabViews.includes(view) ? view : "Kanban board"
  return (
    <nav
      aria-label={t("Project sections")}
      // The same pill switch as the messaging panel's tabs.
      className="flex w-fit max-w-full overflow-x-auto rounded-3xl border bg-card p-1 shadow-panel dark:border-transparent dark:bg-muted dark:shadow-none"
    >
      {tabs.map(([label, target]) => (
        <button
          key={target}
          type="button"
          aria-current={current === target ? "page" : undefined}
          className="shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-ring aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground aria-[current=page]:shadow-sm sm:px-5 dark:aria-[current=page]:bg-card dark:aria-[current=page]:text-foreground"
          onClick={() => {
            if (current === target) return
            if (label === "Tasks") onTasks?.()
            else navigate(target)
          }}
        >
          {t(label)}
        </button>
      ))}
    </nav>
  )
}
