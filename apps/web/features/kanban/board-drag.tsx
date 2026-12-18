import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  pointerWithin,
  type DragEndEvent,
  type CollisionDetection,
} from "@dnd-kit/core"
import { useState, type ReactNode } from "react"
import { useWorkspace } from "../dashboard/context"
import { stages, type Task } from "../dashboard/model"

const detect: CollisionDetection = (args) => {
  const hits = pointerWithin(args)
  const card = hits.find((hit) => !stages.some((stage) => stage === hit.id))
  return card ? [card] : hits
}

export function BoardDrag({
  children,
  manual,
}: {
  children: ReactNode
  manual: boolean
}) {
  const { data, save } = useWorkspace()
  const [dragging, setDragging] = useState<Task>()
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  )
  function finish({ active, over }: DragEndEvent) {
    setDragging(undefined)
    if (!over || active.id === over.id) return
    const target = data.tasks.find((t) => t.id === over.id)
    const stage = target?.stage ?? stages.find((s) => s === over.id)
    const source = data.tasks.find((t) => t.id === active.id)
    if (!source || !stage || (!manual && source.stage === stage)) return
    if (!target || !manual) {
      void save({ type: "move", id: source.id, stage })
      return
    }
    const rect = active.rect.current.translated
    const after = rect
      ? rect.top + rect.height / 2 > over.rect.top + over.rect.height / 2
      : false
    void save({ type: "move", id: source.id, stage, anchor: target.id, after })
  }
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={detect}
      onDragStart={({ active }) =>
        setDragging(data.tasks.find((t) => t.id === active.id))
      }
      onDragCancel={() => setDragging(undefined)}
      onDragEnd={finish}
      accessibility={{
        screenReaderInstructions: {
          draggable:
            "Use the left and right arrow keys to change status. In manual order, use up and down to reorder.",
        },
      }}
    >
      {children}
      <DragOverlay dropAnimation={null}>
        {dragging && (
          <div className="rounded-lg border border-ring bg-card p-4 text-sm font-semibold wrap-anywhere shadow-sm">
            {dragging.title}
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}
