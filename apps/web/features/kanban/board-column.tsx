import { useDroppable } from "@dnd-kit/core"
import { MoreVertical, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../dashboard/context"
import type { Stage, Task } from "../dashboard/model"
import { canWrite } from "../dashboard/modules"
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
  archived: boolean
  editor: Editor
  setEditor: (editor: Editor) => void
  closeEditor: () => void
  onDirty: () => void
}

export function BoardColumn({
  stage,
  tasks,
  project,
  archived,
  manual,
  editor,
  setEditor,
  closeEditor,
  onDirty,
}: ColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: stage })
  const { data } = useWorkspace()
  const writes = canWrite(data.viewer.role)
  const canAdd = writes && !archived && data.projects.some((p) => !p.archived)
  const creating = editor?.stage === stage && !editor.id
  function add() {
    setEditor({ stage })
  }
  return (
    <section
      ref={setNodeRef}
      data-stage={stage}
      aria-label={stage}
      className={cn(
        "min-w-0 space-y-2.5 rounded-2xl border border-transparent bg-foreground/[0.025] p-2 transition-colors duration-200",
        isOver && "border-ring bg-accent/50"
      )}
    >
      <div className="flex items-center gap-2 px-1">
        <span className={cn("size-2 rounded-full", dots[stage])} />
        <h2 className="text-sm font-semibold">{stage}</h2>
        <span className="rounded-md bg-primary px-2 text-xs font-semibold text-primary-foreground">
          {tasks.length}
        </span>
        {writes && (
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={stage + " column options"}
              className="ms-auto cursor-pointer rounded p-1 focus-visible:outline-ring"
            >
              <MoreVertical className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem disabled={!canAdd} onClick={add}>
                Add card
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      {writes && !creating && (
        <Button
          id={"add-" + stage}
          variant="ghost"
          size="sm"
          className="w-full border-border bg-card text-primary"
          aria-label={"Add new task in " + stage}
          disabled={!canAdd}
          onClick={add}
        >
          <Plus />
          Add New Task
        </Button>
      )}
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
    </section>
  )
}
