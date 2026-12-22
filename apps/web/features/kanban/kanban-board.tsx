"use client"
import { useRef, useState } from "react"
import { useWorkspace } from "../dashboard/context"
import { stages } from "../dashboard/model"
import { BoardColumn, type Editor } from "./board-column"
import { BoardToolbar } from "./board-toolbar"
import { BoardDrag, type Move } from "./board-drag"
import { changeTask } from "../dashboard/data/task-fields"
import { defaults, filterTasks } from "./filters"

export function KanbanBoard({
  project,
  archived = false,
  filtering,
}: {
  /** Limits the board to one project. */
  project?: string | undefined
  archived?: boolean | undefined
  filtering: boolean
}) {
  const { data } = useWorkspace()
  const [filters, setFilters] = useState(defaults)
  const [editor, setEditor] = useState<Editor>(null)
  const [dirty, setDirty] = useState(false)
  const board = useRef<HTMLDivElement>(null)
  const applied = { ...filters, project: project ?? filters.project }
  /** The cards to show, including the gap for a card being dragged. */
  function visible(preview: Move | null) {
    let all = data.tasks
    try {
      if (preview) all = changeTask(data, preview).tasks
    } catch {
      // Saving reports the problem; the board stays as it is.
    }
    return filterTasks(all, applied, editor?.id)
  }
  const tasks = visible(null)
  // Applied filters stay on screen, so cards are never hidden without a reason.
  const filtered = Object.entries(defaults).some(
    ([name, value]) => filters[name as keyof typeof defaults] !== value
  )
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
      <p role="status" className="sr-only">
        {tasks.length} {tasks.length === 1 ? "card" : "cards"} shown
      </p>
      {(filtering || filtered) && (
        <BoardToolbar
          filters={filters}
          onChange={setFilters}
          fixedProject={Boolean(project)}
        />
      )}
      {!manual && (
        <p className="text-xs text-muted-foreground">
          Cards are sorted by {filters.sort.toLowerCase()}. Select Manual to
          reorder within a column.
        </p>
      )}
      <BoardDrag manual={manual} board={board}>
        {(preview) => (
          <div
            ref={board}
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
                tasks={visible(preview).filter((t) => t.stage === stage)}
                project={applied.project}
                archived={archived}
                manual={manual}
                editor={editor}
                setEditor={openEditor}
                closeEditor={closeEditor}
                onDirty={() => setDirty(true)}
              />
            ))}
          </div>
        )}
      </BoardDrag>
    </>
  )
}
