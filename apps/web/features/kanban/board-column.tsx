import { useDroppable } from "@dnd-kit/core"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../dashboard/context"
import type { Stage, Task } from "../dashboard/model"
import { CardEditor } from "./card-editor"
import { TaskCard } from "./task-card"

const dots = {
  "To do": "bg-input",
  "In progress": "bg-info",
  "In review": "bg-warning",
  Done: "bg-success",
}
export type Editor = { stage: Stage; id?: string } | null
type ColumnProps = {
  stage: Stage
  tasks: Task[]
  manual: boolean
  project: string
  editor: Editor
  setEditor: (editor: Editor) => void
  closeEditor: () => void
  onDirty: () => void
}

export function BoardColumn({
  stage,
  tasks,
  project,
  manual,
  editor,
  setEditor,
  closeEditor,
  onDirty,
}: ColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: stage })
  const { data } = useWorkspace()
  const canAdd = data.projects.some((p) => !p.archived)
  const creating = editor?.stage === stage && !editor.id
  function add() {
    setEditor({ stage })
  }
  return (
    <section
      ref={setNodeRef}
      aria-label={stage}
      className={cn(
        "max-h-[75svh] min-w-0 space-y-3 overflow-y-auto rounded-xl border border-transparent bg-border/35 p-2.5",
        isOver && "border-ring bg-accent/50"
      )}
    >
      <div className="flex items-center gap-2 px-1">
        <span className={cn("size-2.5 rounded-full", dots[stage])} />
        <h2 className="text-sm font-semibold">{stage}</h2>
        <span className="rounded-md bg-card px-1.5 text-xs font-medium text-muted-foreground">
          {tasks.length}
        </span>
        <Button
          id={"add-" + stage}
          variant="ghost"
          size="icon-xs"
          className="ms-auto"
          aria-label={"Add card in " + stage}
          disabled={!canAdd}
          onClick={add}
        >
          <Plus />
        </Button>
      </div>
      {creating && (
        <CardEditor
          stage={stage}
          project={project}
          close={closeEditor}
          onDirty={onDirty}
        />
      )}
      {tasks.map((task, index) =>
        editor?.id === task.id ? (
          <CardEditor
            key={task.id}
            stage={stage}
            task={task}
            project={project}
            close={closeEditor}
            onDirty={onDirty}
          />
        ) : (
          <TaskCard
            key={task.id}
            task={task}
            manual={manual}
            before={tasks[index - 1]}
            after={tasks[index + 1]}
            edit={() => setEditor({ stage, id: task.id })}
          />
        )
      )}
      {!tasks.length && !creating && (
        <p className="rounded-lg border border-dashed border-input/60 py-7 text-center text-xs text-muted-foreground">
          No cards
        </p>
      )}
      {!creating && (
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start text-muted-foreground"
          disabled={!canAdd}
          onClick={add}
        >
          <Plus />
          Add card
        </Button>
      )}
    </section>
  )
}
