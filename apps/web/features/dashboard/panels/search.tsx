import { useRef, useState, type KeyboardEvent, type ReactNode } from "react"
import {
  CheckCircle2,
  Circle,
  Folder,
  Search as SearchIcon,
} from "lucide-react"
import { DialogClose } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../context"
import { roleName } from "../modules"
import { Avatar, tones } from "../shared"
import { useTranslation } from "react-i18next"

const item =
  "group/item flex w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-start text-sm outline-none hover:bg-accent focus-visible:bg-accent"
const tile = "grid size-8 shrink-0 place-items-center rounded-xl"

function Group({ title, children }: { title: string; children: ReactNode[] }) {
  const { t: tr } = useTranslation()
  if (!children.length) return null
  return (
    <section aria-label={tr(title)}>
      <h3 className="px-2.5 pt-3 pb-1 text-[0.6875rem] font-semibold tracking-widest text-muted-foreground uppercase">
        {tr(title)}
      </h3>
      {children}
    </section>
  )
}

function Result({
  icon,
  title,
  detail,
  onClick,
}: {
  icon: ReactNode
  title: string
  detail: string
  onClick: () => void
}) {
  return (
    <button type="button" data-result className={item} onClick={onClick}>
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{title}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {detail}
        </span>
      </span>
      <kbd
        aria-hidden
        className="rounded border bg-card px-1.5 text-xs text-muted-foreground opacity-0 group-focus-visible/item:opacity-100"
      >
        ↵
      </kbd>
    </button>
  )
}

export function Search() {
  const { t: tr } = useTranslation()
  const { data, navigate, open } = useWorkspace()
  const [query, setQuery] = useState("")
  const root = useRef<HTMLDivElement>(null)
  const matches = (text: string) =>
    text.toLowerCase().includes(query.trim().toLowerCase())
  const projects = data.projects.filter((p) => !p.archived && matches(p.name))
  const tasks = data.tasks.filter((t) => matches(t.title))
  const people = data.members.filter((m) => matches(m.name))
  const total = projects.length + tasks.length + people.length

  // Arrows move between the box and the results; Enter in the box opens the first.
  function move(event: KeyboardEvent) {
    const { key } = event
    if (key !== "ArrowDown" && key !== "ArrowUp" && key !== "Enter") return
    const input = root.current?.querySelector("input")
    const results = [
      ...(root.current?.querySelectorAll<HTMLButtonElement>("[data-result]") ??
        []),
    ]
    if (key === "Enter") {
      if (event.target === input) results[0]?.click()
      return
    }
    event.preventDefault()
    const at = results.indexOf(event.target as HTMLButtonElement)
    const next = at + (key === "ArrowDown" ? 1 : -1)
    if (next < 0) input?.focus()
    else results[Math.min(next, results.length - 1)]?.focus()
  }

  return (
    <div ref={root} onKeyDown={move}>
      <div className="flex items-center gap-3 border-b px-4">
        <SearchIcon
          className="size-5 shrink-0 text-muted-foreground"
          aria-hidden
        />
        <input
          autoFocus
          aria-label={tr("Search")}
          placeholder={tr("Search projects, tasks or people")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
        />
        <DialogClose
          aria-label={tr("Close search")}
          className="cursor-pointer rounded-md border bg-muted px-1.5 py-0.5 text-xs text-muted-foreground hover:text-foreground focus-visible:outline-ring"
        >
          Esc
        </DialogClose>
      </div>
      <p role="status" className="sr-only">
        {total} {tr("results")}
      </p>
      <div className="h-96 max-h-[55vh] overflow-y-auto px-2 pb-2">
        <Group title={tr("Projects")}>
          {projects.map((p) => (
            <Result
              key={p.id}
              icon={
                <span className={cn(tile, tones[p.accent])}>
                  <Folder className="size-4" aria-hidden />
                </span>
              }
              title={p.name}
              detail={tr("taskCount", {
                count: data.tasks.filter((t) => t.project === p.id).length,
              })}
              onClick={() => navigate({ project: p.id })}
            />
          ))}
        </Group>
        <Group title={tr("Tasks")}>
          {tasks.map((t) => (
            <Result
              key={t.id}
              icon={
                <span className={cn(tile, "bg-muted text-muted-foreground")}>
                  {t.done ? (
                    <CheckCircle2 className="size-4 text-success" aria-hidden />
                  ) : (
                    <Circle className="size-4" aria-hidden />
                  )}
                </span>
              }
              title={t.title}
              detail={
                (data.projects.find((p) => p.id === t.project)?.name ??
                  tr("Task")) +
                " · " +
                t.stage
              }
              onClick={() => open(t)}
            />
          ))}
        </Group>
        <Group title={tr("People")}>
          {people.map((m) => (
            <Result
              key={m.id}
              icon={<Avatar member={m} />}
              title={m.name}
              detail={tr(roleName(m.role))}
              onClick={() => navigate("Team")}
            />
          ))}
        </Group>
        {!total && (
          <p className="py-16 text-center text-sm text-muted-foreground">
            {tr("No matches for “{{query}}”", { query: query.trim() })}
          </p>
        )}
      </div>
      <p
        aria-hidden
        className="flex justify-between gap-3 border-t bg-muted/50 px-4 py-2 text-xs text-muted-foreground"
      >
        <span>{tr("↑ ↓ to move · ↵ to open")}</span>
        <span className="truncate">{data.workspace.name}</span>
      </p>
    </div>
  )
}
