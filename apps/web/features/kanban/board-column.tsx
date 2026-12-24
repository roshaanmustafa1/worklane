import { Reveal } from "@/components/ui/reveal"
import { useDroppable } from "@dnd-kit/core"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../dashboard/context"
import type { Stage, Task } from "../dashboard/model"
import { canWrite } from "../dashboard/modules"
import { QuickAdd } from "./quick-add"
import { TaskCard } from "./task-card"

const dots: Record<string, string> = {
  "To do": "bg-input",
  "In progress": "bg-info",
  "In review": "bg-warning",
  Done: "bg-success",
}
/** The column with an open new-card form. */
export type Editor = { stage: Stage } | null
type ColumnProps = {
  stage: Stage
  tasks: Task[]
  manual: boolean
  project: string
  owner: string
  archived: boolean
  editor: Editor
  setEditor: (editor: Editor) => void
  closeEditor: () => void
  onDirty: () => void
  onSaved: () => void
}

export function BoardColumn({
  stage,
  tasks,
  project,
  owner,
  archived,
  manual,
  editor,
  setEditor,
  closeEditor,
  onDirty,
  onSaved,
}: ColumnProps) {
  const { setNodeRef } = useDroppable({ id: stage })
  const { data } = useWorkspace()
  const writes = canWrite(data.viewer.role)
  const canAdd = writes && !archived && data.projects.some((p) => !p.archived)
  const creating = editor?.stage === stage
  function add() {
    setEditor({ stage })
  }
  return (
    <section
      ref={setNodeRef}
      data-stage={stage}
      aria-label={stage}
      // Fills the board's height; a longer list scrolls inside.
      className="flex min-h-0 min-w-0 flex-col gap-2.5 rounded-2xl border border-transparent bg-column p-2"
    >
      <div className="flex min-h-7 items-center gap-2 px-1">
        <span
          className={cn("size-2 rounded-full", dots[stage] ?? "bg-primary")}
        />
        <h2 className="truncate text-sm font-semibold" title={stage}>
          {stage}
        </h2>
        {/* A circle for one or two digits; it stretches for longer counts. */}
        <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-primary px-0.5 text-[10px] leading-none font-semibold text-primary-foreground tabular-nums">
          {tasks.length}
        </span>
        {writes && !creating && (
          <Button
            id={"add-" + stage}
            size="xs"
            className="ms-auto"
            aria-label={"Add new task in " + stage}
            disabled={!canAdd}
            onClick={add}
          >
            <Plus />
            Add card
          </Button>
        )}
      </div>
      {/* The padding keeps card rings and shadows from being clipped. */}
      <div className="-mx-1 -mt-1 min-h-0 flex-1 space-y-1.5 overflow-x-hidden overflow-y-auto p-1 pb-14">
        <Reveal open={creating}>
          {/* Padding, not a margin: the wrapper around the reveal has no box
              to take one, so the first card would touch the form. */}
          <div className="pb-2">
            <QuickAdd
              stage={stage}
              project={project}
              owner={owner}
              close={closeEditor}
              onDirty={onDirty}
              onSaved={onSaved}
            />
          </div>
        </Reveal>
        {tasks.map((task, index) => (
          <TaskCard
            key={task.id}
            task={task}
            manual={manual}
            before={tasks[index - 1]}
            after={tasks[index + 1]}
          />
        ))}
        {!tasks.length && !creating && (
          <p className="rounded-lg border border-dashed border-input/60 py-7 text-center text-xs text-muted-foreground">
            No cards
          </p>
        )}
      </div>
    </section>
  )
}
