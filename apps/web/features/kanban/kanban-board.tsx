"use client"
import { useState } from "react"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useWorkspace } from "../dashboard/context"
import { stages } from "../dashboard/model"
import { BoardColumn, type Editor } from "./board-column"
import { BoardToolbar } from "./board-toolbar"
import { BoardDrag } from "./board-drag"
import { defaults, filterTasks } from "./filters"

export function KanbanBoard() {
  const { data } = useWorkspace()
  const [filters, setFilters] = useState(defaults)
  const [editor, setEditor] = useState<Editor>(null)
  const [dirty, setDirty] = useState(false)
  const tasks = filterTasks(data.tasks, filters, editor?.id)
  const manual = filters.sort === "Manual"
  function openEditor(next: Editor) {
    if (editor?.id === next?.id && editor?.stage === next?.stage) return
    if (dirty && !window.confirm("Discard the unsaved card changes?")) return
    setDirty(false)
    setEditor(next)
  }
  function closeEditor() {
    if (!editor) return
    const add = "add-" + editor.stage
    const target = editor.id ? "edit-" + editor.id : add
    setDirty(false)
    setEditor(null)
    requestAnimationFrame(() =>
      (document.getElementById(target) ?? document.getElementById(add))?.focus()
    )
  }
  return (
    <>
      <p id="board-status" role="status" className="sr-only" />
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Kanban board
          </h1>
          <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
            {tasks.length} of {data.tasks.length} cards ·{" "}
            {tasks.filter((t) => t.done).length} completed
          </p>
        </div>
        <Button
          disabled={!data.projects.some((p) => !p.archived)}
          onClick={() => {
            openEditor({ stage: "To do" })
            requestAnimationFrame(() =>
              document
                .getElementById("new-card")
                ?.scrollIntoView({ block: "nearest", inline: "nearest" })
            )
          }}
        >
          <Plus />
          Add card
        </Button>
      </header>
      <BoardToolbar filters={filters} onChange={setFilters} />
      {!manual && (
        <p className="text-xs text-muted-foreground">
          Cards are sorted by {filters.sort.toLowerCase()}. Select Manual to
          reorder within a column.
        </p>
      )}
      <BoardDrag manual={manual}>
        <div
          // relative keeps absolutely positioned labels inside the scroller.
          className="relative grid auto-cols-[minmax(15rem,1fr)] grid-flow-col gap-3 overflow-x-auto pb-4"
          role="region"
          aria-label="Task board"
          tabIndex={0}
        >
          {stages.map((stage) => (
            <BoardColumn
              key={stage}
              stage={stage}
              tasks={tasks.filter((t) => t.stage === stage)}
              project={filters.project}
              manual={manual}
              editor={editor}
              setEditor={openEditor}
              closeEditor={closeEditor}
              onDirty={() => setDirty(true)}
            />
          ))}
        </div>
      </BoardDrag>
    </>
  )
}
