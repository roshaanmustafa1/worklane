import { useRef, useState, type FormEvent, type KeyboardEvent } from "react"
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
import { Select } from "@/components/ui/select"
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

/** The "@..." or "/..." being typed just before the cursor. */
function triggerAt(text: string, cursor: number) {
  const match = /(^|\s)([@/])([^\s@/]*)$/.exec(text.slice(0, cursor))
  if (!match) return null
  const query = match[3]!.toLowerCase()
  return { sign: match[2]!, query, from: cursor - query.length - 1, to: cursor }
}

/**
 * A title is all a new card needs. Typing "@" assigns people and "/" adds
 * details. It stays open so several cards can be added in a row.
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
  const [priority, setPriority] = useState<Priority>("Medium")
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

  const trigger = dismissed ? null : triggerAt(title, cursor)
  const options = !trigger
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

  function choose(key: string) {
    if (!trigger) return
    const next = title.slice(0, trigger.from) + title.slice(trigger.to)
    setTitle(next)
    setCursor(trigger.from)
    setHighlight(0)
    if (trigger.sign === "@") setAssignees([...assignees, key])
    // Opened here, while the key or click still counts as the user's.
    else if (key === "file") picker.current?.click()
    else if (!shown.includes(key as Command))
      setShown([...shown, key as Command])
    onDirty()
    requestAnimationFrame(() => {
      // A new field takes focus itself; a name returns to the title.
      const field =
        trigger.sign === "/" && document.getElementById("new-card-" + key)
      if (field) field.focus()
      else {
        input.current?.focus()
        input.current?.setSelectionRange(trigger.from, trigger.from)
      }
    })
  }

  function keys(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing) return
    if (options.length) {
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
      if (step) {
        event.preventDefault()
        setHighlight((current + step + options.length) % options.length)
      } else if (event.key === "Enter" || event.key === "Tab") {
        event.preventDefault()
        choose(options[current]!.key)
      } else if (event.key === "Escape") {
        event.stopPropagation()
        setDismissed(true)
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
    if (pending || !title.trim() || !target) return
    setPending(true)
    setError("")
    const today = localDay()
    // Whichever date was left alone gives way to the one that was chosen.
    const first = start || (due && due < today ? due : today)
    const [lead = owner || data.viewer.id, ...helpers] = assignees
    const message = await save(
      {
        type: "create",
        fields: {
          title: title.trim(),
          stage,
          project: target.id,
          owner: lead,
          helpers,
          start: first,
          due: due || (first > today ? first : today),
          priority,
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
      setPriority("Medium")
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

  async function attach(input: HTMLInputElement) {
    if (!input.files?.length) return
    setError("")
    try {
      const ready = await readFiles(input.files)
      setFiles((old) => [...old, ...ready].slice(0, 10))
      onDirty()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not read it.")
    }
    input.value = ""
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
          aria-label={"Title of the new card in " + stage}
          aria-controls={options.length ? "new-card-options" : undefined}
          aria-activedescendant={
            options.length ? "option-" + options[current]!.key : undefined
          }
          placeholder="Enter a title, @ to assign, / for more"
          className="block w-full resize-none bg-transparent text-sm outline-none"
          value={title}
          readOnly={pending}
          onChange={(event) => {
            setTitle(event.target.value.replace(/\n/g, " "))
            setCursor(event.target.selectionStart)
            setDismissed(false)
            setHighlight(0)
            onDirty()
          }}
          onSelect={(event) => setCursor(event.currentTarget.selectionStart)}
          onKeyDown={keys}
        />
        {trigger && (
          <ul
            id="new-card-options"
            role="listbox"
            aria-label={trigger.sign === "@" ? "Members" : "Card details"}
            className="max-h-48 overflow-y-auto border-t pt-1"
          >
            {options.map((option, index) => (
              <li
                key={option.key}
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
                {option.label}
              </li>
            ))}
            {!options.length && (
              <li className="px-2 py-1.5 text-xs text-muted-foreground">
                No match
              </li>
            )}
          </ul>
        )}
        {assignees.length > 0 && (
          <ul aria-label="Assignees" className="flex flex-wrap gap-1">
            {data.members
              .filter((m) => assignees.includes(m.id))
              .map((m) => (
                <li
                  key={m.id}
                  className="flex items-center gap-1 rounded-full bg-muted py-0.5 ps-2 pe-1 text-xs"
                >
                  {m.name}
                  <button
                    type="button"
                    aria-label={"Remove " + m.name}
                    className="cursor-pointer rounded-full p-0.5 focus-visible:outline-ring"
                    onClick={() =>
                      setAssignees(assignees.filter((id) => id !== m.id))
                    }
                  >
                    <X className="size-3" aria-hidden />
                  </button>
                </li>
              ))}
          </ul>
        )}
      </div>
      {files.length > 0 && (
        <ul aria-label="Files" className="space-y-1">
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
                aria-label={"Remove " + file.name}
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
        aria-label="Attach an image or document"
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
                {label}
                {key === "start" || key === "due" ? (
                  <Input
                    id={"new-card-" + key}
                    type="date"
                    className={field}
                    value={key === "start" ? start : due}
                    onChange={(e) =>
                      (key === "start" ? setStart : setDue)(e.target.value)
                    }
                  />
                ) : key === "priority" ? (
                  <Select
                    id="new-card-priority"
                    className={field}
                    value={priority}
                    onChange={(e) =>
                      setPriority(
                        priorities.find((p) => p === e.target.value) ?? "Medium"
                      )
                    }
                  >
                    {priorities.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </Select>
                ) : key === "project" ? (
                  <Select
                    id="new-card-project"
                    className={field}
                    value={target?.id ?? ""}
                    onChange={(e) => setChosenProject(e.target.value)}
                  >
                    {active.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </Select>
                ) : key === "description" ? (
                  <Textarea
                    id="new-card-description"
                    maxLength={10000}
                    className="font-normal"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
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
                          aria-label={"Remove " + entry}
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
                      placeholder="Type an item, press Enter"
                      value={item}
                      onChange={(e) => setItem(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key !== "Enter") return
                        e.preventDefault()
                        addItem()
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
          Add card
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Attach an image or document"
          title="Attach an image or document"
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
          aria-label="Close"
          disabled={pending}
          onClick={close}
        >
          <X />
        </Button>
      </div>
    </form>
  )
}
