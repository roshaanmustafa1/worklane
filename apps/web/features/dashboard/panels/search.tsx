import { useState } from "react"
import { Input } from "@/components/ui/input"
import { useWorkspace } from "../context"
import { Empty } from "../shared"
export function Search() {
  const { data, navigate, open } = useWorkspace()
  const [query, setQuery] = useState("")
  const matches = (text: string) =>
    text.toLowerCase().includes(query.trim().toLowerCase())
  const projects = data.projects.filter((p) => !p.archived && matches(p.name))
  const tasks = data.tasks.filter((t) => matches(t.title))
  const people = data.members.filter((m) => matches(m.name))
  const item =
    "flex w-full items-center justify-between gap-2 rounded-md px-2 py-2.5 text-start text-sm hover:bg-accent cursor-pointer wrap-anywhere"
  return (
    <div className="space-y-3">
      <Input
        type="search"
        autoFocus
        aria-label="Search"
        placeholder="Search projects, tasks or people"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <p role="status" className="sr-only">
        {projects.length + tasks.length + people.length} results
      </p>
      <div className="max-h-72 overflow-y-auto">
        {projects.map((p) => (
          <button
            className={item}
            key={p.id}
            onClick={() => navigate({ project: p.id })}
          >
            {p.name}
            <span className="text-xs text-muted-foreground">Project</span>
          </button>
        ))}
        {tasks.map((t) => (
          <button className={item} key={t.id} onClick={() => open(t)}>
            {t.title}
            <span className="text-xs text-muted-foreground">Task</span>
          </button>
        ))}
        {people.map((m) => (
          <button className={item} key={m.id} onClick={() => navigate("Team")}>
            {m.name}
            <span className="text-xs text-muted-foreground">Team</span>
          </button>
        ))}
        {!projects.length && !tasks.length && !people.length && (
          <Empty>No matches found.</Empty>
        )}
      </div>
    </div>
  )
}
