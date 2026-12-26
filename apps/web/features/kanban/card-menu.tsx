import { useState, type MouseEvent, type ReactNode } from "react"
import { Dialog } from "@base-ui/react/dialog"
import {
  ArrowRight,
  Calendar,
  Check,
  CircleCheck,
  Flag,
  PanelTop,
  Pencil,
  Play,
  RotateCcw,
  Share2,
  Square,
  Trash2,
  Users,
  X,
  type LucideIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../dashboard/context"
import {
  assigneesOf,
  priorities,
  stagesOf,
  type Change,
  type Task,
  type TaskFields,
} from "../dashboard/model"
import { canManage, canWrite } from "../dashboard/modules"
import { Avatar } from "../dashboard/shared"
import { confirmDeleteTask } from "../tasks/confirm-delete"
import { shareOnWhatsApp } from "../tasks/share"
import { useTranslation } from "react-i18next"

type Panel = "members" | "dates" | "priority" | "move"

const pill =
  "flex w-fit cursor-pointer items-center gap-2 rounded-xl border bg-popover px-3 py-1.5 text-sm font-medium text-popover-foreground shadow-raised hover:bg-muted focus-visible:outline-ring"
const row =
  "flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-start text-sm hover:bg-muted focus-visible:outline-ring"

/** Room the actions need beside the card. */
const SIDE = 272

/**
 * A card's quick actions, opened where the card is: its title in place, and
 * everything that can be done to it in a column alongside.
 */
export function CardMenu({
  task,
  at,
  onClose,
  preview,
}: {
  task: Task
  /** Where the card was on screen when the menu was asked for. */
  at: DOMRect
  onClose: () => void
  /** Draws the card itself, with this in place of its title. */
  preview: (titleField: ReactNode) => ReactNode
}) {
  const { t } = useTranslation()
  const { data, open, save } = useWorkspace()
  const [panel, setPanel] = useState<Panel | null>(null)
  const [title, setTitle] = useState(task.title)
  const [query, setQuery] = useState("")
  const [error, setError] = useState("")
  const [pending, setPending] = useState(false)
  const writes = canWrite(data.viewer.role)
  const assigned = assigneesOf(task)
  const running = data.timer?.task === task.id
  const stages = stagesOf(data.projects.find((p) => p.id === task.project))

  const narrow = window.innerWidth < at.width + SIDE + 16
  const leftward = !narrow && at.right + SIDE > window.innerWidth
  const place = narrow
    ? { left: 8, right: 8, top: 8 }
    : {
        top: Math.max(8, Math.min(at.top, window.innerHeight - 440)),
        ...(leftward
          ? { right: window.innerWidth - at.right }
          : { left: at.left }),
      }

  /** Right click beside the menu goes to the card underneath, if any. */
  function passOn(event: MouseEvent) {
    event.preventDefault()
    const { clientX, clientY } = event
    const card = document
      .elementsFromPoint(clientX, clientY)
      .map((element) => element.closest("[data-card] > article"))
      .find(Boolean)
    onClose()
    if (!card) return
    requestAnimationFrame(() =>
      card.dispatchEvent(
        new window.MouseEvent("contextmenu", {
          bubbles: true,
          cancelable: true,
          clientX,
          clientY,
        })
      )
    )
  }

  async function run(change: Change, then: "close" | "stay" = "close") {
    if (pending) return
    setPending(true)
    setError("")
    const message = await save(change, true)
    setPending(false)
    if (message) setError(message)
    else if (then === "close") onClose()
  }
  /** The card as it is, with some of it changed. */
  function edit(changes: Partial<TaskFields>, then?: "close" | "stay") {
    return run(
      {
        type: "edit",
        id: task.id,
        fields: {
          title: task.title,
          project: task.project,
          owner: task.owner,
          helpers: task.helpers ?? [],
          start: task.start,
          due: task.due,
          stage: task.stage,
          priority: task.priority,
          labels: task.labels,
          description: task.description,
          ...changes,
        },
      },
      then
    )
  }
  function toggleMember(id: string) {
    const next = assigned.includes(id)
      ? assigned.filter((other) => other !== id)
      : [...assigned, id]
    // Someone is always responsible for a card.
    if (!next.length) return setError(t("A card needs at least one person."))
    const owner = next.includes(task.owner) ? task.owner : next[0]!
    void edit({ owner, helpers: next.filter((m) => m !== owner) }, "stay")
  }
  function show(view: "open" | "edit") {
    onClose()
    if (view === "edit") open({ id: task.id, edit: true })
    else open(task)
  }

  function action(
    label: string,
    Icon: LucideIcon,
    onClick: () => void
  ): ReactNode {
    return (
      <button type="button" className={pill} onClick={onClick}>
        <Icon className="size-4" aria-hidden />
        {t(label)}
      </button>
    )
  }
  const headings: Record<Panel, string> = {
    members: "Change members",
    dates: "Edit dates",
    priority: "Priority",
    move: "Move card",
  }

  return (
    <Dialog.Root open onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop
          onContextMenu={passOn}
          className="fixed inset-0 z-40 bg-scrim/60 data-starting-style:opacity-0 motion-safe:transition-opacity motion-safe:duration-250"
        />
        <Dialog.Popup
          style={place}
          // The browser's own menu would cover these actions.
          onContextMenu={(event) => event.preventDefault()}
          className={cn(
            "pointer-events-none fixed z-50 flex max-h-[calc(100svh-1rem)] items-start gap-2 overflow-y-auto outline-none *:pointer-events-auto data-starting-style:opacity-0 motion-safe:transition-opacity motion-safe:duration-250",
            narrow && "flex-col",
            leftward && "flex-row-reverse"
          )}
        >
          <Dialog.Title className="sr-only">
            {t("Actions for {{name}}", { name: task.title })}
          </Dialog.Title>
          <form
            className="!pointer-events-none shrink-0 space-y-2 *:pointer-events-auto"
            style={{ width: narrow ? "100%" : at.width }}
            onSubmit={(event) => {
              event.preventDefault()
              const name = title.trim()
              if (!name || name === task.title) return onClose()
              void edit({ title: name })
            }}
          >
            {preview(
              <textarea
                aria-label={t("Card title")}
                rows={1}
                maxLength={120}
                readOnly={!writes || pending}
                value={title}
                autoFocus
                onFocus={(event) => event.target.select()}
                onChange={(event) =>
                  setTitle(event.target.value.replace(/\n/g, " "))
                }
                onKeyDown={(event) => {
                  if (event.key !== "Enter" || event.nativeEvent.isComposing)
                    return
                  event.preventDefault()
                  event.currentTarget.form?.requestSubmit()
                }}
                // Written like the title it replaces, so the card looks the same.
                className="block field-sizing-content w-full resize-none bg-transparent pe-7 text-sm leading-snug font-medium wrap-anywhere outline-none select-text"
              />
            )}
            {writes && (
              <Button type="submit" size="sm" disabled={pending}>
                {t("Save")}
              </Button>
            )}
            {error && (
              <p
                role="alert"
                className="rounded-lg bg-popover px-2 py-1 text-xs text-destructive"
              >
                {error}
              </p>
            )}
          </form>

          {!panel ? (
            <div className="!pointer-events-none flex shrink-0 flex-col items-start gap-1 *:pointer-events-auto">
              {action("Open card", PanelTop, () => show("open"))}
              {action("Share on WhatsApp", Share2, () => {
                shareOnWhatsApp(data.workspace.id, task)
                onClose()
              })}
              {writes && (
                <>
                  {action("Edit card", Pencil, () => show("edit"))}
                  {action("Change members", Users, () => setPanel("members"))}
                  {action("Edit dates", Calendar, () => setPanel("dates"))}
                  {action("Priority", Flag, () => setPanel("priority"))}
                  {action("Move", ArrowRight, () => setPanel("move"))}
                  {action(
                    task.done ? "Reopen" : "Mark complete",
                    task.done ? RotateCcw : CircleCheck,
                    () => void run({ type: "toggle", id: task.id })
                  )}
                  {(!task.done || running) &&
                    action(
                      running ? "Stop timer" : "Start timer",
                      running ? Square : Play,
                      () =>
                        void run(
                          running
                            ? { type: "stop-timer" }
                            : { type: "start-timer", task: task.id }
                        )
                    )}
                </>
              )}
              {canManage(data.viewer.role) &&
                action("Delete task", Trash2, () => {
                  if (confirmDeleteTask(task.title))
                    void run({ type: "delete-task", id: task.id })
                })}
            </div>
          ) : (
            <section
              aria-label={headings[panel]}
              className="w-64 shrink-0 space-y-2 rounded-2xl border bg-popover p-3 text-popover-foreground shadow-raised"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="ps-1 text-sm font-semibold">
                  {headings[panel]}
                </h3>
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  aria-label={t("Back to actions")}
                  onClick={() => {
                    setPanel(null)
                    setError("")
                  }}
                >
                  <X />
                </Button>
              </div>

              {panel === "members" && (
                <>
                  <Input
                    autoFocus
                    aria-label={t("Search members")}
                    placeholder={t("Search members")}
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                  <ul className="max-h-56 overflow-y-auto">
                    {data.members
                      .filter((m) =>
                        m.name.toLowerCase().includes(query.toLowerCase())
                      )
                      .map((member) => (
                        <li key={member.id}>
                          <button
                            type="button"
                            className={row}
                            aria-pressed={assigned.includes(member.id)}
                            disabled={pending}
                            onClick={() => toggleMember(member.id)}
                          >
                            <Avatar
                              member={member}
                              className="size-6 text-[0.625rem]"
                            />
                            <span className="min-w-0 flex-1 truncate">
                              {member.name}
                            </span>
                            {assigned.includes(member.id) && (
                              <Check
                                className="size-4 text-primary"
                                aria-hidden
                              />
                            )}
                          </button>
                        </li>
                      ))}
                  </ul>
                </>
              )}

              {panel === "dates" && (
                <form
                  className="grid gap-2 text-xs font-semibold text-muted-foreground"
                  onSubmit={(event) => {
                    event.preventDefault()
                    const form = new FormData(event.currentTarget)
                    void run({
                      type: "schedule",
                      id: task.id,
                      start: String(form.get("start")),
                      due: String(form.get("due")),
                    })
                  }}
                >
                  <label className="grid gap-1">
                    {t("Start date")}
                    <Input
                      type="date"
                      name="start"
                      required
                      autoFocus
                      defaultValue={task.start}
                      className="font-normal text-card-foreground"
                    />
                  </label>
                  <label className="grid gap-1">
                    {t("Due date")}
                    <Input
                      type="date"
                      name="due"
                      required
                      defaultValue={task.due}
                      className="font-normal text-card-foreground"
                    />
                  </label>
                  <Button type="submit" size="sm" disabled={pending}>
                    {t("Save dates")}
                  </Button>
                </form>
              )}

              {panel === "priority" &&
                priorities.map((priority) => (
                  <button
                    key={priority}
                    type="button"
                    className={row}
                    autoFocus={priority === task.priority}
                    aria-pressed={priority === task.priority}
                    onClick={() => void edit({ priority })}
                  >
                    <span className="flex-1">{t(priority)}</span>
                    {priority === task.priority && (
                      <Check className="size-4 text-primary" aria-hidden />
                    )}
                  </button>
                ))}

              {panel === "move" && (
                <div className="max-h-64 overflow-y-auto">
                  {stages.map((stage) => (
                    <button
                      key={stage}
                      type="button"
                      className={row}
                      disabled={stage === task.stage}
                      onClick={() =>
                        void run({ type: "move", id: task.id, stage })
                      }
                    >
                      <span className="min-w-0 flex-1 truncate">
                        {t(stage)}
                      </span>
                      {stage === task.stage && (
                        <Check className="size-4 text-primary" aria-hidden />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
