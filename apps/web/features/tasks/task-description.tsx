import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import type { Task } from "../dashboard/model"
import { useTaskAction } from "./use-task-action"

export function TaskDescription({ task }: { task: Task }) {
  const [draft, setDraft] = useState<string | null>(null)
  const { commit, pending, error } = useTaskAction()
  return (
    <section className="space-y-3" aria-labelledby="description-heading">
      <div className="flex items-center justify-between gap-2">
        <h3 id="description-heading" className="text-sm font-semibold">
          Description
        </h3>
        {draft === null && (
          <Button
            size="xs"
            variant="ghost"
            onClick={() => setDraft(task.description)}
          >
            Edit
          </Button>
        )}
      </div>
      {draft === null ? (
        <p className="text-sm leading-6 wrap-anywhere whitespace-pre-wrap text-muted-foreground">
          {task.description ||
            "Add context, requirements, or a definition of done for your team."}
        </p>
      ) : (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault()
            commit(
              { type: "description", id: task.id, description: draft },
              () => setDraft(null)
            )
          }}
        >
          <label className="sr-only" htmlFor="task-description">
            Task description
          </label>
          <Textarea
            id="task-description"
            autoFocus
            maxLength={10000}
            value={draft}
            disabled={pending}
            onChange={(event) => setDraft(event.target.value)}
            aria-describedby={error ? "description-error" : undefined}
          />
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={pending}>
              {pending ? "Saving…" : "Save description"}
            </Button>
            <Button
              size="sm"
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={() => setDraft(null)}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}
      {error && (
        <p
          id="description-error"
          role="alert"
          className="text-sm text-destructive"
        >
          {error}
        </p>
      )}
    </section>
  )
}
