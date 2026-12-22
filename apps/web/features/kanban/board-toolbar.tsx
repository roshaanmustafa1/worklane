import { useState } from "react"
import { Filter, Search, ArrowDownWideNarrow, X } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../dashboard/context"
import { priorities, stages } from "../dashboard/model"
import { defaults, type Filters } from "./filters"

// Borderless inside the bar, so the bar itself is the only outline.
const control = "h-9 rounded-lg border-transparent font-medium hover:bg-muted"
const boxed = "h-9 rounded-lg border-transparent bg-muted"

export function BoardToolbar({
  filters,
  onChange,
  table = false,
  fixedProject = false,
}: {
  filters: Filters
  onChange: (filters: Filters) => void
  /** Tables filter by status and sort from their column headers. */
  table?: boolean
  fixedProject?: boolean
}) {
  const { data } = useWorkspace()
  const [expanded, setExpanded] = useState(false)
  const labels = [...new Set(data.tasks.flatMap((t) => t.labels))].sort()
  const count = [
    filters.owner,
    filters.priority,
    filters.label,
    filters.due,
    filters.stage,
  ].filter(Boolean).length
  function field(name: keyof Filters) {
    return {
      value: filters[name],
      onChange: (
        event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
      ) => onChange({ ...filters, [name]: event.target.value }),
    }
  }
  const changed =
    count > 0 || filters.project || filters.query || filters.sort !== "Manual"
  return (
    <div className="rounded-xl border bg-card p-1.5 shadow-panel">
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="relative min-w-44 flex-1 sm:max-w-72">
          <Search
            aria-hidden
            className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            aria-label="Search cards"
            placeholder="Search cards"
            className={cn(control, "bg-muted ps-9 font-normal")}
            {...field("query")}
          />
        </div>
        <span aria-hidden className="mx-1 hidden h-5 w-px bg-border sm:block" />
        {!fixedProject && (
          <Select
            aria-label="Project"
            className={control}
            {...field("project")}
          >
            <option value="">All projects</option>
            {data.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        )}
        <Button
          variant="ghost"
          className={cn("h-9", (expanded || count > 0) && "bg-muted")}
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          <Filter />
          Filters
          {count > 0 && (
            <span className="grid size-5 place-items-center rounded-full bg-primary text-xs text-primary-foreground">
              {count}
            </span>
          )}
        </Button>
        {!table && (
          <div className="relative">
            <ArrowDownWideNarrow
              className="pointer-events-none absolute start-3 top-1/2 z-10 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Select
              aria-label="Sort cards"
              className={cn(control, "ps-9")}
              {...field("sort")}
            >
              {["Manual", "Priority", "Due date", "Title"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
          </div>
        )}
        {changed && (
          <Button
            variant="ghost"
            size="sm"
            className="ms-auto text-muted-foreground"
            onClick={() => onChange(defaults)}
          >
            <X />
            Reset
          </Button>
        )}
      </div>
      {expanded && (
        <div className="mt-1.5 grid gap-1.5 border-t pt-1.5 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1 sm:grid-cols-2 xl:grid-cols-4">
          <Select aria-label="Assignee" className={boxed} {...field("owner")}>
            <option value="">All assignees</option>
            {data.members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </Select>
          {table && (
            <Select aria-label="Status" className={boxed} {...field("stage")}>
              <option value="">All statuses</option>
              {stages.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </Select>
          )}
          <Select
            aria-label="Priority"
            className={boxed}
            {...field("priority")}
          >
            <option value="">All priorities</option>
            {priorities.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </Select>
          <Select aria-label="Label" className={boxed} {...field("label")}>
            <option value="">All labels</option>
            {labels.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </Select>
          <Select aria-label="Due date" className={boxed} {...field("due")}>
            <option value="">All dates</option>
            <option>Overdue</option>
            <option>Today</option>
            <option>Next 7 days</option>
          </Select>
        </div>
      )}
    </div>
  )
}
