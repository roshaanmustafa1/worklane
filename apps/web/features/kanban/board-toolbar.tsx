import { useState } from "react"
import { Filter, Search, ArrowDownWideNarrow } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { useWorkspace } from "../dashboard/context"
import { priorities, stages } from "../dashboard/model"
import { defaults, type Filters } from "./filters"

export function BoardToolbar({
  filters,
  onChange,
  table = false,
}: {
  filters: Filters
  onChange: (filters: Filters) => void
  /** Tables filter by status and sort from their column headers. */
  table?: boolean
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
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-44 flex-1 sm:max-w-72">
          <Search
            aria-hidden
            className="absolute start-3 top-3 size-4 text-muted-foreground"
          />
          <Input
            aria-label="Search cards"
            placeholder="Search cards"
            className="ps-9"
            {...field("query")}
          />
        </div>
        <Select aria-label="Project" {...field("project")}>
          <option value="">All projects</option>
          {data.projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
        <Button
          variant={expanded || count ? "secondary" : "outline"}
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          <Filter />
          Filters{count > 0 && " (" + count + ")"}
        </Button>
        <div className={table ? "hidden" : "relative"}>
          <ArrowDownWideNarrow
            className="pointer-events-none absolute start-3 top-3 z-10 size-4"
            aria-hidden
          />
          <Select aria-label="Sort cards" className="ps-9" {...field("sort")}>
            {["Manual", "Priority", "Due date", "Title"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </Select>
        </div>
        {(count > 0 ||
          filters.project ||
          filters.query ||
          filters.sort !== "Manual") && (
          <Button variant="ghost" size="sm" onClick={() => onChange(defaults)}>
            Reset
          </Button>
        )}
      </div>
      {expanded && (
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          <Select aria-label="Assignee" {...field("owner")}>
            <option value="">All assignees</option>
            {data.members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </Select>
          {table && (
            <Select aria-label="Status" {...field("stage")}>
              <option value="">All statuses</option>
              {stages.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </Select>
          )}
          <Select aria-label="Priority" {...field("priority")}>
            <option value="">All priorities</option>
            {priorities.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </Select>
          <Select aria-label="Label" {...field("label")}>
            <option value="">All labels</option>
            {labels.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </Select>
          <Select aria-label="Due date" {...field("due")}>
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
