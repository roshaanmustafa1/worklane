import {
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react"
import {
  AlignLeft,
  Calendar,
  CalendarClock,
  Flag,
  FolderKanban,
  ListChecks,
  Paperclip,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../dashboard/context"
import {
  localDay,
  priorities,
  projectMembers,
  type NewFile,
  type Priority,
  type Stage,
} from "../dashboard/model"
import { Avatar } from "../dashboard/shared"
import { ACCEPTED, fileSize, readFiles } from "../tasks/files"
import { dayChoices, dayLabel } from "./quick-dates"
import { useTranslation } from "react-i18next"

/** What "/" can add to the new card. */
const commands = [
  ["start", "Start date", CalendarClock],
  ["due", "Due date", Calendar],
  ["priority", "Priority", Flag],
  ["project", "Project", FolderKanban],
  ["description", "Description", AlignLeft],
  ["checklist", "Checklist", ListChecks],
  ["file", "Image or document", Paperclip],
] as const
type Command = (typeof commands)[number][0]
/** Details chosen from a list under the title, without leaving it. */
type Listed = "start" | "due" | "priority" | "project"
const isListed = (key: string): key is Listed =>
  ["start", "due", "priority", "project"].includes(key)

/** The "@..." or "/..." being typed just before the cursor. */
function triggerAt(text: string, cursor: number) {
  const match = /(^|\s)([@/])([^\s@/]*)$/.exec(text.slice(0, cursor))
  if (!match) return null
  const query = match[3]!.toLowerCase()
  return { sign: match[2]!, query, from: cursor - query.length - 1, to: cursor }
}

/**
 * A title is all a new card needs. Typing "@" assigns people and "/" adds
 * details, all from the keyboard: the cursor stays in the title. It stays
 * open so several cards can be added in a row.
 */
export function QuickAdd({
  stage,
  project,
  owner,
  close,
  onDirty,
  onSaved,
}: {
  stage: Stage
  /** The open or filtered project; empty when showing all of them. */
  project: string
  /** The member whose cards are showing; empty assigns the viewer. */
  owner: string
  close: () => void
  onDirty: () => void
  onSaved: () => void
}) {
  const { t } = useTranslation()
  const { data, save } = useWorkspace()
  const [title, setTitle] = useState("")
  const [cursor, setCursor] = useState(0)
  const [highlight, setHighlight] = useState(0)
  const [dismissed, setDismissed] = useState(false)
  const [assignees, setAssignees] = useState<string[]>([])
  const [shown, setShown] = useState<Command[]>([])
  const [chosenProject, setChosenProject] = useState("")
  const [start, setStart] = useState("")
  const [due, setDue] = useState("")
  const [priority, setPriority] = useState<Priority | "">("")
  // The detail being chosen, and where its typed value starts in the title.
  const [asking, setAsking] = useState<{ key: Listed; from: number } | null>(
    null
  )
  const [description, setDescription] = useState("")
  const [checklist, setChecklist] = useState<string[]>([])
  const [item, setItem] = useState("")
  const [files, setFiles] = useState<NewFile[]>([])
  const picker = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const input = useRef<HTMLTextAreaElement>(null)

  const active = data.projects.filter((p) => !p.archived)
  const wanted = chosenProject || project
  const target = active.find((p) => p.id === wanted) ?? active[0]
  // One project's people when it is the one in view, otherwise everyone.
  const people = wanted ? projectMembers(data, wanted) : data.members

  const today = localDay()
  const trigger = dismissed || asking ? null : triggerAt(title, cursor)
  // What has been typed to narrow or name the detail being chosen.
  const typed = asking ? title.slice(asking.from, cursor) : ""
  const query = typed.trim().toLowerCase()
  const options: {
    key: string
    label: string
    hint?: string
    icon: ReactNode
  }[] = asking
    ? asking.key === "priority"
      ? priorities
          .filter((p) => p.toLowerCase().startsWith(query))
          .map((p) => ({
            key: p,
            label: p,
            icon: <Flag className="size-4" aria-hidden />,
          }))
      : asking.key === "project"
        ? active
            .filter((p) => p.name.toLowerCase().includes(query))
            .map((p) => ({
              key: p.id,
              label: p.name,
              icon: <FolderKanban className="size-4" aria-hidden />,
            }))
        : dayChoices(query, today).map(({ day, label }) => ({
            key: day,
            label,
            hint: label === dayLabel(day) ? "" : dayLabel(day),
            icon: <Calendar className="size-4" aria-hidden />,
          }))
    : !trigger
      ? []
      : trigger.sign === "@"
        ? people
            .filter(
              (m) =>
                !assignees.includes(m.id) &&
                m.name.toLowerCase().includes(trigger.query)
            )
            .map((m) => ({
              key: m.id,
              label: m.name,
              icon: <Avatar member={m} className="size-6 text-[0.625rem]" />,
            }))
        : commands
            .filter(([, label]) => label.toLowerCase().includes(trigger.query))
            .map(([key, label, Icon]) => ({
              key,
              label,
              icon: <Icon className="size-4" aria-hidden />,
            }))
  const current = Math.min(highlight, options.length - 1)

  /** Returns to the title, with the cursor where the user left off. */
  function backToTitle(at?: number) {
    requestAnimationFrame(() => {
      input.current?.focus()
      if (at !== undefined) input.current?.setSelectionRange(at, at)
    })
  }

  /** Takes the typed value back out of the title and closes its list. */
  function stopAsking() {
    if (!asking) return
    const end = Math.max(cursor, asking.from)
    setTitle(title.slice(0, asking.from) + title.slice(end))
    setCursor(asking.from)
    setAsking(null)
    setHighlight(0)
    backToTitle(asking.from)
  }

  function choose(key: string) {
    if (asking) {
      if (asking.key === "start") setStart(key)
      else if (asking.key === "due") setDue(key)
      else if (asking.key === "project") setChosenProject(key)
      else setPriority(priorities.find((p) => p === key) ?? "")
      onDirty()
      return stopAsking()
    }
    if (!trigger) return
    const next = title.slice(0, trigger.from) + title.slice(trigger.to)
    setTitle(next)
    setCursor(trigger.from)
    setHighlight(0)
    onDirty()
    if (trigger.sign === "@") {
      setAssignees([...assignees, key])
      return backToTitle(trigger.from)
    }
    if (isListed(key)) {
      setAsking({ key, from: trigger.from })
      return backToTitle(trigger.from)
    }
    if (key === "file") {
      // Opened here, while the key or click still counts as the user's.
      picker.current?.click()
      return backToTitle(trigger.from)
    }
    if (!shown.includes(key as Command)) setShown([...shown, key as Command])
    // A text box takes the cursor until the user is done with it.
    requestAnimationFrame(() =>
      document.getElementById("new-card-" + key)?.focus()
    )
  }

  function keys(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing) return
    if (asking || options.length) {
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
      if (step) {
        event.preventDefault()
        if (options.length)
          setHighlight((current + step + options.length) % options.length)
      } else if (event.key === "Enter" || event.key === "Tab") {
        // Also with nothing to pick, so a half-typed value is not submitted.
        event.preventDefault()
        if (options.length) choose(options[current]!.key)
      } else if (event.key === "Escape") {
        event.preventDefault()
        event.stopPropagation()
        if (asking) stopAsking()
        else setDismissed(true)
      }
      return
    }
    if (event.key === "Escape" && !pending) close()
    if (event.key === "Enter") {
      event.preventDefault()
      void submit()
    }
  }

  async function submit(event?: FormEvent) {
    event?.preventDefault()
    // A value still being typed is not part of the title.
    const name = (
      asking ? title.slice(0, asking.from) + title.slice(cursor) : title
    ).trim()
    if (pending || !name || !target) return
    setPending(true)
    setError("")
    // Whichever date was left alone gives way to the one that was chosen.
    const first = start || (due && due < today ? due : today)
    const [lead = owner || data.viewer.id, ...helpers] = assignees
    const message = await save(
      {
        type: "create",
        fields: {
          title: name,
          stage,
          project: target.id,
          owner: lead,
          helpers,
          start: first,
          due: due || (first > today ? first : today),
          dueDefaulted: !due,
          priority: priority || "Medium",
          labels: [],
          description,
          checklist: item.trim() ? [...checklist, item.trim()] : checklist,
          files,
        },
      },
      true
    )
    setPending(false)
    if (message) setError(message)
    else {
      setTitle("")
      setAssignees([])
      setShown([])
      setChosenProject("")
      setStart("")
      setDue("")
      setPriority("")
      setAsking(null)
      setDescription("")
      setChecklist([])
      setItem("")
      setFiles([])
      onSaved()
    }
    input.current?.focus()
  }

  function addItem() {
    if (!item.trim()) return
    setChecklist([...checklist, item.trim()])
    setItem("")
  }

  const chips = [
    ...data.members
      .filter((m) => assignees.includes(m.id))
      .map((m) => ({
        key: m.id,
        label: m.name,
        remove: () => setAssignees(assignees.filter((id) => id !== m.id)),
      })),
    ...(start
      ? [
          {
            key: "start",
            label: t("Start {{date}}", { date: dayLabel(start) }),
            remove: () => setStart(""),
          },
        ]
      : []),
    ...(due
      ? [
          {
            key: "due",
            label: t("Due {{date}}", { date: dayLabel(due) }),
            remove: () => setDue(""),
          },
        ]
      : []),
    ...(priority
      ? [
          {
            key: "priority",
            label: t("{{priority}} priority", { priority: t(priority) }),
            remove: () => setPriority(""),
          },
        ]
      : []),
    ...active
      .filter((p) => p.id === chosenProject)
      .map((p) => ({
        key: "project",
        label: p.name,
        remove: () => setChosenProject(""),
      })),
  ]

  async function attach(input: HTMLInputElement) {
    if (!input.files?.length) return
    setError("")
    try {
      const ready = await readFiles(input.files)
      setFiles((old) => [...old, ...ready].slice(0, 10))
      onDirty()
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : t("Could not read it.")
      )
    }
    input.value = ""
    backToTitle()
  }

  const field = "h-9 w-full font-normal"
  return (
    <form id="new-card" onSubmit={submit} className="space-y-2">
      <div className="space-y-2 rounded-2xl border bg-card p-3 shadow-panel focus-within:border-primary">
        <textarea
          ref={input}
          autoFocus
          rows={2}
          maxLength={120}
          aria-label={t("Title of the new card in {{stage}}", {
            stage: t(stage),
          })}
          aria-controls={options.length ? "new-card-options" : undefined}
          aria-activedescendant={
            options.length ? "option-" + options[current]!.key : undefined
          }
          placeholder={t("Enter a title, @ to assign, / for more")}
          className="block w-full resize-none bg-transparent text-sm outline-none"
          value={title}
          readOnly={pending}
          onChange={(event) => {
            setTitle(event.target.value.replace(/\n/g, " "))
            setCursor(event.target.selectionStart)
            setDismissed(false)
            setHighlight(0)
            if (asking && event.target.selectionStart < asking.from)
              setAsking(null)
            onDirty()
          }}
          onSelect={(event) => {
            const at = event.currentTarget.selectionStart
            setCursor(at)
            if (asking && at < asking.from) setAsking(null)
          }}
          onKeyDown={keys}
        />
        {(trigger || asking) && (
          <div className="border-t pt-1">
            {asking && (
              <p className="px-2 py-1 text-xs text-muted-foreground">
                {commands.find(([key]) => key === asking.key)?.[1]}
                {(asking.key === "due" || asking.key === "start") &&
                  t(": pick one, or type 28 dec, fri, +3")}
              </p>
            )}
            <ul
              id="new-card-options"
              role="listbox"
              aria-label={
                asking
                  ? commands.find(([key]) => key === asking.key)?.[1]
                  : trigger?.sign === "@"
                    ? t("Members")
                    : t("Card details")
              }
              className="max-h-48 overflow-y-auto"
            >
              {options.map((option, index) => (
                <li
                  key={option.key + option.label}
                  id={"option-" + option.key}
                  role="option"
                  aria-selected={index === current}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm",
                    index === current && "bg-accent text-accent-foreground"
                  )}
                  // Keeps the cursor in the title.
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setHighlight(index)}
                  onClick={() => choose(option.key)}
                >
                  {option.icon}
                  {t(option.label)}
                  {option.hint && (
                    <span className="ms-auto text-xs text-muted-foreground">
                      {option.hint}
                    </span>
                  )}
                </li>
              ))}
              {!options.length && (
                <li className="px-2 py-1.5 text-xs text-muted-foreground">
                  {t("No match")}
                </li>
              )}
            </ul>
            {(asking?.key === "due" || asking?.key === "start") && (
              // For the mouse: the keyboard never needs to leave the title.
              <Input
                type="date"
                tabIndex={-1}
                aria-label={t("Pick on the calendar")}
                className="mt-1 h-8 w-full text-xs"
                onChange={(event) => {
                  if (event.target.value) choose(event.target.value)
                }}
              />
            )}
          </div>
        )}
        {chips.length > 0 && (
          <ul aria-label={t("Card details")} className="flex flex-wrap gap-1">
            {chips.map((chip) => (
              <li
                key={chip.key}
                className="flex items-center gap-1 rounded-full bg-muted py-0.5 ps-2 pe-1 text-xs"
              >
                {chip.label}
                <button
                  type="button"
                  aria-label={t("Remove {{name}}", { name: chip.label })}
                  className="cursor-pointer rounded-full p-0.5 focus-visible:outline-ring"
                  onClick={() => {
                    chip.remove()
                    backToTitle()
                  }}
                >
                  <X className="size-3" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {files.length > 0 && (
        <ul aria-label={t("Files")} className="space-y-1">
          {files.map((file, index) => (
            <li
              key={index}
              className="flex items-center gap-2 rounded-full border bg-card py-1 ps-3 pe-2 text-xs"
            >
              <Paperclip className="size-3.5 shrink-0" aria-hidden />
              <span className="min-w-0 flex-1 truncate">{file.name}</span>
              <span className="text-muted-foreground">
                {fileSize(file.size)}
              </span>
              <button
                type="button"
                aria-label={t("Remove {{name}}", { name: file.name })}
                className="cursor-pointer rounded-full p-0.5 focus-visible:outline-ring"
                onClick={() => setFiles(files.filter((_, i) => i !== index))}
              >
                <X className="size-3" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        ref={picker}
        type="file"
        multiple
        accept={ACCEPTED}
        aria-label={t("Attach an image or document")}
        tabIndex={-1}
        className="sr-only"
        onChange={(event) => void attach(event.currentTarget)}
      />
      {shown.length > 0 && (
        <div className="grid gap-2 rounded-2xl border bg-card p-3 text-xs font-medium shadow-panel">
          {commands
            .filter(([key]) => shown.includes(key))
            .map(([key, label]) => (
              <label key={key} className="grid gap-1 text-muted-foreground">
                {t(label)}
                {key === "description" ? (
                  <>
                    <Textarea
                      id="new-card-description"
                      maxLength={10000}
                      className="font-normal"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      onKeyDown={(e) => {
                        const done =
                          e.key === "Escape" ||
                          (e.key === "Enter" && (e.ctrlKey || e.metaKey))
                        if (!done) return
                        e.preventDefault()
                        backToTitle()
                      }}
                    />
                    <span className="font-normal">
                      {t("Ctrl+Enter returns to the title")}
                    </span>
                  </>
                ) : (
                  <>
                    {checklist.map((entry, index) => (
                      <span
                        key={index}
                        className="flex items-center gap-2 text-foreground"
                      >
                        <span className="min-w-0 flex-1 wrap-anywhere">
                          {entry}
                        </span>
                        <button
                          type="button"
                          aria-label={t("Remove {{name}}", { name: entry })}
                          className="cursor-pointer focus-visible:outline-ring"
                          onClick={() =>
                            setChecklist(
                              checklist.filter((_, i) => i !== index)
                            )
                          }
                        >
                          <X className="size-3" aria-hidden />
                        </button>
                      </span>
                    ))}
                    <Input
                      id="new-card-checklist"
                      className={field}
                      maxLength={120}
                      placeholder={t(
                        "Type an item, Enter. Enter again to finish"
                      )}
                      value={item}
                      onChange={(e) => setItem(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key !== "Enter" && e.key !== "Escape") return
                        e.preventDefault()
                        if (e.key === "Enter" && item.trim()) addItem()
                        else backToTitle()
                      }}
                    />
                  </>
                )}
              </label>
            ))}
        </div>
      )}
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      <div className="flex items-center gap-1">
        <Button type="submit" size="sm" disabled={pending || !title.trim()}>
          {t("Add card")}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t("Attach an image or document")}
          title={t("Attach an image or document")}
          disabled={pending}
          onClick={() => picker.current?.click()}
        >
          <Paperclip />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="ms-auto"
          aria-label={t("Close")}
          disabled={pending}
          onClick={close}
        >
          <X />
        </Button>
      </div>
    </form>
  )
}
