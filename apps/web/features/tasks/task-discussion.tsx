import { connected } from "../api/client"
import { useState } from "react"
import { MessageSquare } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useWorkspace } from "../dashboard/context"
import type { Task } from "../dashboard/model"
import { Avatar } from "../dashboard/shared"
import { useTaskAction } from "./use-task-action"

export function TaskDiscussion({ task }: { task: Task }) {
  const { data } = useWorkspace()
  const [body, setBody] = useState("")
  const { commit, pending, error } = useTaskAction()
  return (
    <section className="space-y-4" aria-labelledby="comments-heading">
      <h3
        id="comments-heading"
        className="flex items-center gap-2 text-sm font-semibold"
      >
        <MessageSquare className="size-4 text-muted-foreground" aria-hidden />
        Comments{" "}
        <span className="text-muted-foreground">{task.comments.length}</span>
      </h3>
      {task.comments.length ? (
        <ol className="space-y-4">
          {task.comments.map((comment) => {
            const author = data.members.find(
              (member) => member.id === comment.author
            )
            return (
              <li key={comment.id} className="flex gap-3">
                {author && <Avatar member={author} />}
                <article className="min-w-0 flex-1 rounded-2xl border bg-card p-3 text-card-foreground">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="text-sm font-medium">
                      {author?.name ?? "Former member"}
                    </span>
                    <TaskTime time={comment.time} />
                  </div>
                  <p className="mt-2 text-sm leading-6 wrap-anywhere whitespace-pre-wrap">
                    {comment.body}
                  </p>
                </article>
              </li>
            )
          })}
        </ol>
      ) : (
        <p className="text-sm text-muted-foreground">
          No comments yet. Start the conversation with an update or a question.
        </p>
      )}
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault()
          commit({ type: "comment", id: task.id, body }, () => setBody(""))
        }}
      >
        <label htmlFor="task-comment" className="block text-sm font-medium">
          Comment as {data.viewer.name}
        </label>
        <Textarea
          id="task-comment"
          required
          maxLength={4000}
          value={body}
          disabled={pending}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Share an update…"
          aria-describedby={error ? "comment-error" : undefined}
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            {connected
              ? "Everyone in this workspace can read comments."
              : "Comments are saved in this browser demo."}
          </p>
          <Button type="submit" disabled={pending || !body.trim()}>
            {pending ? "Posting…" : "Post comment"}
          </Button>
        </div>
        {error && (
          <p
            id="comment-error"
            role="alert"
            className="text-sm text-destructive"
          >
            {error}
          </p>
        )}
      </form>
    </section>
  )
}

export function TaskTime({ time }: { time: number }) {
  return (
    <time
      dateTime={new Date(time).toISOString()}
      className="text-xs text-muted-foreground"
    >
      {new Date(time).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })}
    </time>
  )
}
