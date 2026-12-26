import { currentLocale } from "@/lib/i18n"
import { MessageSquare } from "lucide-react"
import { useWorkspace } from "../dashboard/context"
import type { Task } from "../dashboard/model"
import { Avatar } from "../dashboard/shared"
import { useTranslation } from "react-i18next"
import { CommentEditor, FILE_MARK } from "./comment-editor"
import { CommentFile } from "./comment-file"
import { RichText } from "./rich-text"

export function TaskDiscussion({ task }: { task: Task }) {
  const { t } = useTranslation()
  const { data } = useWorkspace()
  return (
    <section
      className="flex flex-col gap-3 md:flex-1"
      aria-labelledby="comments-heading"
    >
      <h3
        id="comments-heading"
        className="flex items-center gap-2 text-sm font-semibold"
      >
        <MessageSquare className="size-4 text-muted-foreground" aria-hidden />
        {t("Comments")}{" "}
        <span className="text-muted-foreground">{task.comments.length}</span>
      </h3>
      {/* Fills the column and scrolls there, never making the panel taller. */}
      <div className="relative min-h-24 md:flex-1">
        <div
          tabIndex={0}
          className="max-h-[40vh] overflow-y-auto overscroll-contain pe-2 focus-visible:outline-ring md:absolute md:inset-0 md:max-h-none"
        >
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
                          {author?.name ?? t("Former member")}
                        </span>
                        <TaskTime time={comment.time} />
                      </div>
                      <CommentBody task={task} body={comment.body} />
                    </article>
                  </li>
                )
              })}
            </ol>
          ) : (
            <p className="text-sm text-muted-foreground">
              {t(
                "No comments yet. Start the conversation with an update or a question."
              )}
            </p>
          )}
        </div>
      </div>
      <CommentEditor task={task} />
    </section>
  )
}

/** The words, then the files the comment was sent with. */
function CommentBody({ task, body }: { task: Task; body: string }) {
  const words: string[] = []
  const files = []
  for (const line of body.split("\n")) {
    // The newest file of that name; a removed one stays as its line of text.
    const file =
      line.startsWith(FILE_MARK) &&
      task.attachments?.findLast((a) => a.name === line.slice(FILE_MARK.length))
    if (file) files.push(file)
    else words.push(line)
  }
  return (
    <div className="mt-2">
      {words.length > 0 && <RichText text={words.join("\n")} />}
      {files.map((file, index) => (
        <CommentFile key={index} task={task} file={file} />
      ))}
    </div>
  )
}

export function TaskTime({ time }: { time: number }) {
  return (
    <time
      dateTime={new Date(time).toISOString()}
      className="text-xs text-muted-foreground"
    >
      {new Date(time).toLocaleString(currentLocale(), {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })}
    </time>
  )
}
