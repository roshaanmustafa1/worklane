import type { Task } from "../dashboard/model"
import { useTranslation } from "react-i18next"

export function TaskDescription({ task }: { task: Task }) {
  const { t } = useTranslation()
  return (
    <section className="space-y-3" aria-labelledby="description-heading">
      <h3 id="description-heading" className="text-sm font-semibold">
        {t("Description")}
      </h3>
      <p className="text-sm leading-6 wrap-anywhere whitespace-pre-wrap text-muted-foreground">
        {task.description || t("No description yet.")}
      </p>
    </section>
  )
}
