import { useState, type ReactNode } from "react"
import { useDraggable } from "@dnd-kit/core"
import {
  AlignLeft,
  ArrowRight,
  Flag,
  GripVertical,
  ListChecks,
  MessageSquare,
  Paperclip,
  Pencil,
  Trash2,
} from "lucide-react"
import { Hint } from "@/components/ui/hint"
import { cn } from "@/lib/utils"
import { useToast } from "@/components/ui/toast"
import { useWorkspace } from "../dashboard/context"
import {
  assigneesOf,
  dueLabel,
  localDay,
  stagesOf,
  type Task,
} from "../dashboard/model"
import { canManage } from "../dashboard/modules"
import { Avatar } from "../dashboard/shared"
import { confirmDeleteTask } from "../tasks/confirm-delete"
import { CardTimer } from "../views/timer"
import { CardMenu } from "./card-menu"
import { useTranslation } from "react-i18next"

const priorityTone = {
  High: "bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300",
  Medium:
    "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
  Low: "bg-blue-100 text-blue-800 dark:bg-slate-500/20 dark:text-slate-300",
}
type CardProps = {
  task: Task
  manual?: boolean
  before?: Task | undefined
  after?: Task | undefined
  /** The copy that follows the pointer while the card is dragged. */
  floating?: boolean
  /** Stands in for the title on the copy shown with the card's menu. */
  titleField?: ReactNode
}

export function TaskCard({
  task,
  manual,
  before,
  after,
  floating = false,
  titleField,
}: CardProps) {
  const { t } = useTranslation()
  const { data, open, save } = useWorkspace()
  const assigned = assigneesOf(task)
  const people = data.members.filter((m) => assigned.includes(m.id))
  const {
    setNodeRef: setDragRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    isDragging,
  } = useDraggable({
    id: floating ? task.id + ":floating" : task.id,
    disabled: floating,
  })
  const toast = useToast()
  // Set while the card's menu is open, to where the card was.
  const [menu, setMenu] = useState<DOMRect | null>(null)
  function openMenu(element: Element) {
    const card = element.closest("article")
    if (card) setMenu(card.getBoundingClientRect())
  }
  const checked = task.subtasks.filter((s) => s.done).length
  const comments = t("commentCount", { count: task.comments.length })
  const running = data.timer?.task === task.id
  const stages = stagesOf(data.projects.find((p) => p.id === task.project))
  async function moveWithKeyboard(
    event: React.KeyboardEvent<HTMLButtonElement>
  ) {
    const { key } = event
    if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(key))
      return
    event.preventDefault()
    if (event.repeat) return
    const horizontal = key === "ArrowRight" || key === "ArrowLeft"
    // Columns run right to left in Arabic, so the arrows swap.
    const forward = document.dir === "rtl" ? "ArrowLeft" : "ArrowRight"
    const stage = horizontal
      ? stages[stages.indexOf(task.stage) + (key === forward ? 1 : -1)]
      : task.stage
    const anchor = key === "ArrowDown" ? after : before
    if (!stage || (!horizontal && (!manual || !anchor))) return
    const error = await save({
      type: "move",
      id: task.id,
      stage,
      ...(!horizontal && anchor
        ? { anchor: anchor.id, after: key === "ArrowDown" }
        : {}),
    })
    if (!error) {
      const title = horizontal
        ? t("Moved to {{stage}}", { stage: t(stage) })
        : t("Card reordered")
      toast.add({ title, description: task.title })
      const status = document.getElementById("board-status")
      if (status) status.textContent = title + ": " + task.title
      requestAnimationFrame(() =>
        document.getElementById("handle-" + task.id)?.focus()
      )
    }
  }
  return (
    <div data-card={floating ? undefined : task.id} className="rounded-xl">
      <article
        ref={setDragRef}
        {...listeners}
        // Right click, or the menu key while the card has focus.
        onContextMenu={(event) => {
          if (floating) return
          event.preventDefault()
          openMenu(event.currentTarget)
        }}
        className={cn(
          "group relative cursor-grab rounded-2xl border bg-card text-card-foreground shadow-panel transition-[border-color,box-shadow] duration-200 select-none hover:border-primary/40 hover:shadow-raised",
          isDragging && "opacity-0",
          floating &&
            (titleField ? "shadow-raised" : "cursor-grabbing shadow-raised"),
          data.timer?.task === task.id
            ? "border-primary ring-2 ring-primary/40"
            : "hover:ring-1 hover:ring-primary/40"
        )}
      >
        <div className="space-y-2 p-3">
          <div className="flex flex-wrap items-center gap-2 pe-7 text-[10px]">
            <span
              className={cn(
                "flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold",
                priorityTone[task.priority]
              )}
            >
              <Flag className="size-3" aria-hidden />
              {t(task.priority)}
              <span className="sr-only"> {t("priority")}</span>
            </span>
            <span className="flex items-center gap-1.5 rounded-full border px-2 py-0.5 whitespace-nowrap">
              <span className="text-muted-foreground">
                {t("Start")}{" "}
                <time
                  dateTime={task.start}
                  className="font-medium text-foreground"
                >
                  {dueLabel(task.start)}
                </time>
              </span>
              <ArrowRight
                className="size-3 text-muted-foreground rtl:rotate-180"
                aria-hidden
              />
              <span
                className={cn(
                  "text-muted-foreground",
                  !task.done && task.due < localDay() && "text-destructive",
                  !task.done && task.due === localDay() && "text-warning"
                )}
              >
                {t("Due")}{" "}
                <time
                  dateTime={task.due}
                  className={cn(
                    "font-semibold",
                    (task.done || task.due > localDay()) && "text-foreground"
                  )}
                >
                  {dueLabel(task.due)}
                </time>
              </span>
            </span>
          </div>
          {titleField ?? (
            <button
              type="button"
              className="block w-full cursor-pointer pe-7 text-start text-sm leading-snug font-medium wrap-anywhere hover:text-primary"
              onClick={() => open(task)}
            >
              {task.title}
            </button>
          )}
          <div className="flex min-h-6 items-center gap-3 text-[10px] text-muted-foreground">
            {task.description && (
              <span title={t("Has a description")}>
                <AlignLeft className="size-3.5" aria-hidden />
                <span className="sr-only">{t("Has a description")}</span>
              </span>
            )}
            {task.subtasks.length > 0 && (
              <span
                className={cn(
                  "flex items-center gap-1",
                  checked === task.subtasks.length && "text-success"
                )}
              >
                <ListChecks className="size-3.5" aria-hidden />
                <span className="sr-only">{t("Checklist")} </span>
                {checked}/{task.subtasks.length}
              </span>
            )}
            {!!task.attachments?.length && (
              <span
                className="flex items-center gap-1"
                title={t("fileCount", { count: task.attachments.length })}
              >
                <Paperclip className="size-3.5" aria-hidden />
                <span aria-hidden>{task.attachments.length}</span>
                <span className="sr-only">
                  {task.attachments.length} {t("files")}
                </span>
              </span>
            )}
            {task.comments.length > 0 && (
              <span title={comments} className="flex items-center gap-1">
                <MessageSquare className="size-3.5" aria-hidden />
                <span aria-hidden>{task.comments.length}</span>
                <span className="sr-only">{comments}</span>
              </span>
            )}
            <span className="ms-auto flex items-center gap-1">
              {(!task.done || running) && (
                <span
                  className={cn(
                    !running &&
                      "opacity-0 group-hover:opacity-100 focus-within:opacity-100 [@media(hover:none)]:opacity-100"
                  )}
                >
                  <CardTimer taskId={task.id} title={task.title} />
                </span>
              )}
              <span className="flex -space-x-1.5">
                {people.map((person) => (
                  <Hint key={person.id} label={person.name}>
                    <span
                      tabIndex={0}
                      className="rounded-full ring-2 ring-card"
                    >
                      <span className="sr-only">{person.name}</span>
                      <Avatar
                        member={person}
                        className="size-6 text-[0.625rem]"
                      />
                    </span>
                  </Hint>
                ))}
              </span>
              {!titleField && !floating && canManage(data.viewer.role) && (
                <button
                  type="button"
                  aria-label={t("Delete {{name}}", { name: task.title })}
                  title={t("Delete task")}
                  // A press here must not start dragging the card.
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={() => {
                    if (confirmDeleteTask(task.title))
                      void save({ type: "delete-task", id: task.id })
                  }}
                  // Takes no room until wanted, so the faces sit in the corner and
                  // slide over when it appears.
                  className="-ms-1 grid h-6 w-0 cursor-pointer place-items-center overflow-hidden rounded-full text-destructive opacity-0 group-hover:ms-0 group-hover:w-6 group-hover:opacity-100 hover:bg-destructive/10 focus-visible:ms-0 focus-visible:w-6 focus-visible:opacity-100 focus-visible:outline-ring motion-safe:transition-[width,margin,opacity] motion-safe:duration-200 [@media(hover:none)]:ms-0 [@media(hover:none)]:w-6 [@media(hover:none)]:opacity-100"
                >
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </span>
          </div>
        </div>
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          id={floating ? undefined : "handle-" + task.id}
          onKeyDown={moveWithKeyboard}
          aria-label={t("Move {{name}}", { name: task.title })}
          // Hidden with a mouse, which drags the card itself. Keyboard and
          // touch users still need it to move a card.
          className="pointer-events-none absolute end-9 top-1.5 grid size-7 cursor-grab touch-none place-items-center rounded-md bg-card text-muted-foreground opacity-0 focus-visible:opacity-100 [@media(hover:none)]:pointer-events-auto [@media(hover:none)]:opacity-100"
        >
          <GripVertical className="size-4" />
        </button>
        {!titleField && (
          <button
            type="button"
            id={floating ? undefined : "edit-" + task.id}
            aria-label={t("Options for {{name}}", { name: task.title })}
            aria-haspopup="dialog"
            onClick={(event) => openMenu(event.currentTarget)}
            className="absolute end-1.5 top-1.5 grid size-7 cursor-pointer place-items-center rounded-full border bg-card opacity-0 shadow-sm group-hover:opacity-100 hover:bg-muted focus-visible:opacity-100 focus-visible:outline-ring [@media(hover:none)]:opacity-100"
          >
            <Pencil className="size-3.5" />
          </button>
        )}
      </article>
      {menu && (
        <CardMenu
          task={task}
          at={menu}
          onClose={() => setMenu(null)}
          preview={(field) => (
            <TaskCard task={task} floating titleField={field} />
          )}
        />
      )}
    </div>
  )
}
