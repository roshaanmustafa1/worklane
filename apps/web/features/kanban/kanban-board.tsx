"use client"
import { Reveal } from "@/components/ui/reveal"
import { useRef, useState, useEffect } from "react"
import { useWorkspace } from "../dashboard/context"
import { canChangeList, stagesOf } from "../dashboard/model"
import { canManage } from "../dashboard/modules"
import { BoardColumn, type Editor } from "./board-column"
import { BoardToolbar } from "./board-toolbar"
import { BoardDrag, type Move } from "./board-drag"
import { AddList } from "./add-list"
import { changeTask } from "../dashboard/data/task-fields"
import { defaults, filterTasks, type Filters } from "./filters"
import { useTranslation } from "react-i18next"

export function KanbanBoard({
  project,
  archived = false,
  filtering,
  filters,
  onFilters,
}: {
  /** Limits the board to one project. */
  project?: string | undefined
  archived?: boolean | undefined
  filtering: boolean
  filters: Filters
  onFilters: (filters: Filters) => void
}) {
  const { t: tr } = useTranslation()
  const { data } = useWorkspace()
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
    return filterTasks(all, applied)
  }
  const tasks = visible(null)
  // One project's board shows its lists. The main board shows every active
  // project's, so no card is left without a column.
  const boardProjects = data.projects.filter((p) =>
    applied.project ? p.id === applied.project : !p.archived
  )
  const stages = stagesOf(...boardProjects)
  const adds = canManage(data.viewer.role) && !archived
  // Applied filters stay on screen, so cards are never hidden without a reason.
  // The member is not one of them: the team avatars show who is selected.
  const filtered = Object.entries(defaults).some(
    ([name, value]) =>
      name !== "owner" && filters[name as keyof typeof defaults] !== value
  )
  const manual = filters.sort === "Manual"
  // Only where one project on screen has the list, so it is clear whose it is.
  function listProject(stage: string) {
    const holders = boardProjects.filter((p) => p.lists?.includes(stage))
    const [only] = holders
    return !archived &&
      holders.length === 1 &&
      only &&
      canChangeList(data.viewer, only, stage)
      ? only.id
      : undefined
  }
  // The board reaches the bottom of the screen, 20px short of its edge. What
  // is above it changes with the filters and the window, so it is measured.
  useEffect(() => {
    const element = board.current
    const page = element?.closest("main")
    if (!element || !page) return
    function fit() {
      if (!element) return
      // offsetTop, unlike the box on screen, ignores entry animations.
      let top = 0
      for (
        let node: HTMLElement | null = element;
        node;
        node = node.offsetParent as HTMLElement | null
      )
        top += node.offsetTop
      element.style.height = "calc(100svh - " + (top + 20) + "px)"
    }
    const watcher = new ResizeObserver(fit)
    watcher.observe(page)
    return () => watcher.disconnect()
  }, [])
  function openEditor(next: Editor) {
    if (editor?.stage === next?.stage) return
    if (dirty && !window.confirm(tr("Discard the unsaved card changes?")))
      return
    setDirty(false)
    setEditor(next)
  }
  function closeEditor() {
    if (!editor) return
    const add = "add-" + editor.stage
    setDirty(false)
    setEditor(null)
    requestAnimationFrame(() => document.getElementById(add)?.focus())
  }
  return (
    <>
      <p id="board-status" role="status" className="sr-only" />
      <p role="status" className="sr-only">
        {tasks.length} {tasks.length === 1 ? "card" : "cards"} {tr("shown")}
      </p>
      <Reveal open={filtering || filtered}>
        <BoardToolbar
          filters={filters}
          onChange={onFilters}
          fixedProject={Boolean(project)}
        />
      </Reveal>
      {!manual && (
        <p className="text-xs text-muted-foreground">
          {tr(
            "Cards are sorted by {{sort}}. Select Manual to reorder within a column.",
            { sort: tr(filters.sort) }
          )}
        </p>
      )}
      <BoardDrag manual={manual} board={board}>
        {(preview) => (
          <div
            ref={board}
            // relative keeps absolutely positioned labels inside the scroller.
            // No margin below: the parent spaces its children, and the drag
            // library renders hidden ones after the board.
            className="board-scroll stagger relative !mb-0 grid min-h-80 grid-flow-col grid-rows-[minmax(0,1fr)] gap-3 overflow-x-auto pb-2.5"
            // Each list is a quarter of the board, so the four default ones
            // fill it. Further lists keep that width and scroll sideways.
            style={{
              gridTemplateColumns:
                "repeat(" +
                stages.length +
                // Less the gaps between four lists, and the add button.
                ", max(17rem, calc((100% - " +
                (adds ? "12rem" : "2.25rem") +
                ") / 4)))" +
                (adds ? " auto" : ""),
            }}
            role="region"
            aria-label={tr("Task board")}
            tabIndex={0}
          >
            {stages.map((stage) => (
              <BoardColumn
                key={stage}
                stage={stage}
                tasks={visible(preview).filter((t) => t.stage === stage)}
                // A new card in a project's own list starts in that project.
                project={
                  applied.project ||
                  (boardProjects.find((p) => p.lists?.includes(stage))?.id ??
                    "")
                }
                owner={applied.owner}
                archived={archived}
                listProject={listProject(stage)}
                manual={manual}
                editor={editor}
                setEditor={openEditor}
                closeEditor={closeEditor}
                onDirty={() => setDirty(true)}
                onSaved={() => setDirty(false)}
              />
            ))}
            {adds && <AddList project={applied.project} />}
          </div>
        )}
      </BoardDrag>
    </>
  )
}
