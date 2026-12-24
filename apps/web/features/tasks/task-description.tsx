import type { Task } from "../dashboard/model"

export function TaskDescription({ task }: { task: Task }) {
  return (
    <section className="space-y-3" aria-labelledby="description-heading">
      <h3 id="description-heading" className="text-sm font-semibold">
        Description
      </h3>
      <p className="text-sm leading-6 wrap-anywhere whitespace-pre-wrap text-muted-foreground">
        {task.description || "No description yet."}
      </p>
    </section>
  )
}
