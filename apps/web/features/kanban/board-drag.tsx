import {
  DndContext,
  DragOverlay,
  MeasuringStrategy,
  PointerSensor,
  useSensor,
  useSensors,
  pointerWithin,
  type CollisionDetection,
} from "@dnd-kit/core"
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react"
import { createPortal } from "react-dom"
import { DoneSpark, type ClickSparkHandle } from "@/components/ui/done-spark"
import { useWorkspace } from "../dashboard/context"
import { stages, type Change, type Task } from "../dashboard/model"
import { useFlip } from "./use-flip"

export type Move = Extract<Change, { type: "move" }>

/** Where the card would land in a column, judged by the pointer's height. */
function place(id: string, stage: Task["stage"], y: number): Move {
  const column = document.querySelector(`[data-stage="${stage}"]`)
  const cards = [
    ...(column?.querySelectorAll<HTMLElement>("[data-card]") ?? []),
  ].filter((card) => card.dataset.card !== id)
  // Layout offsets, so cards still sliding aside do not move the target.
  const anchor = cards.find((card) => {
    const top = card.offsetParent?.getBoundingClientRect().top ?? 0
    return y < top + card.offsetTop + card.offsetHeight / 2
  })
  const last = cards.at(-1)
  const target = (anchor ?? last)?.dataset.card
  return {
    type: "move",
    id,
    stage,
    ...(target ? { anchor: target, after: !anchor } : {}),
  }
}

/** The column under a point of the screen. */
function columnAt(x: number, y: number) {
  const name = document
    .elementsFromPoint(x, y)
    .map((element) => element.closest<HTMLElement>("[data-stage]"))
    .find(Boolean)?.dataset.stage
  return stages.find((stage) => stage === name)
}

/** Glides the dropped card from where it was released into its slot. */
function settle(id: string, from: { left: number; top: number }) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
  requestAnimationFrame(() => {
    const card = document.querySelector(`[data-card="${id}"]`)
    if (!card) return
    // A slide still running would skew the measurement.
    card.getAnimations().forEach((animation) => animation.cancel())
    const to = card.getBoundingClientRect()
    const offset = `translate(${from.left - to.left}px, ${from.top - to.top}px)`
    card.animate([{ transform: offset }, { transform: "none" }], {
      duration: 200,
      easing: "cubic-bezier(0.2, 0, 0, 1)",
    })
  })
}

export function BoardDrag({
  children,
  manual,
  board,
}: {
  board: RefObject<HTMLDivElement | null>
  /** Renders the board with the move that dropping now would make. */
  children: (preview: Move | null) => ReactNode
  manual: boolean
}) {
  const { data, save } = useWorkspace()
  const [dragging, setDragging] = useState<Task>()
  const [preview, setPreview] = useState<Move | null>(null)
  const pointer = useRef(0)
  const overlay = useRef<HTMLDivElement>(null)
  const released = useRef({ x: 0, y: 0 })
  const spark = useRef<ClickSparkHandle>(null)
  // Here rather than in the board, which does not render as the gap moves.
  useFlip(board)
  // Heard before the library ends the drag.
  useEffect(() => {
    const remember = (event: PointerEvent) => {
      released.current = { x: event.clientX, y: event.clientY }
    }
    window.addEventListener("pointerup", remember, true)
    return () => window.removeEventListener("pointerup", remember, true)
  }, [])
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  )
  const detect: CollisionDetection = (args) => {
    pointer.current = args.pointerCoordinates?.y ?? 0
    return pointerWithin(args)
  }
  function end() {
    setDragging(undefined)
    setPreview(null)
  }
  /** The move that dropping in this column would make. */
  function target(id: string, over: string | number | undefined, y: number) {
    const source = data.tasks.find((t) => t.id === id)
    const stage = stages.find((s) => s === over)
    // Sorted boards fix the order, so only a change of column moves a card.
    if (!source || !stage || (!manual && source.stage === stage)) return null
    return manual ? place(id, stage, y) : { type: "move" as const, id, stage }
  }
  function update(id: string, over: string | number | undefined) {
    const next = target(id, over, pointer.current)
    setPreview((old) =>
      JSON.stringify(old) === JSON.stringify(next) ? old : next
    )
  }
  /** False when the card was put back where it started. */
  function moves(move: Move) {
    const source = data.tasks.find((t) => t.id === move.id)
    if (!source || source.stage !== move.stage) return true
    const column = data.tasks.filter((t) => t.stage === move.stage)
    const from = column.indexOf(source)
    const rest = column.filter((t) => t.id !== move.id)
    const anchor = rest.findIndex((t) => t.id === move.anchor)
    return anchor >= 0 && anchor + Number(!!move.after) !== from
  }
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={detect}
      // Columns grow as the gap moves into them.
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      onDragStart={({ active }) =>
        setDragging(data.tasks.find((t) => t.id === active.id))
      }
      onDragMove={({ active, over }) => update(String(active.id), over?.id)}
      onDragOver={({ active, over }) => update(String(active.id), over?.id)}
      onDragCancel={end}
      onDragEnd={({ active }) => {
        // The overlay's own box: the library's rect shifts once the card
        // has been remounted in another column.
        const box = overlay.current?.parentElement?.getBoundingClientRect()
        // Read at the release point: after a quick flick the preview can
        // still name a column the pointer only passed through.
        const { x, y } = released.current
        const move = target(String(active.id), columnAt(x, y), y)
        if (move && moves(move)) void save(move)
        if (box) settle(String(active.id), box)
        // Celebrates a card that has just arrived in Done.
        if (box && move?.stage === "Done" && !dragging?.done)
          spark.current?.spark(box.x + box.width / 2, box.y + box.height / 2)
        end()
      }}
      accessibility={{
        screenReaderInstructions: {
          draggable:
            "Use the left and right arrow keys to change status. In manual order, use up and down to reorder.",
        },
      }}
    >
      {children(preview)}
      {/* Covers the screen without catching the pointer, only to draw on. */}
      {createPortal(
        <div className="pointer-events-none fixed inset-0 z-50">
          <DoneSpark ref={spark} />
        </div>,
        document.body
      )}
      {/* In the body, so page transitions never offset the dragged card. */}
      {createPortal(
        // The library's drop animation flies back to the column the card left,
        // so the card itself glides into place instead.
        <DragOverlay dropAnimation={null}>
          {dragging && (
            <div
              ref={overlay}
              className="h-full cursor-grabbing space-y-2 overflow-hidden rounded-xl border border-ring bg-card p-3 text-card-foreground shadow-xl motion-safe:rotate-2"
            >
              <p className="text-sm font-semibold wrap-anywhere">
                {dragging.title}
              </p>
              {dragging.description && (
                <p className="line-clamp-3 text-xs wrap-anywhere text-muted-foreground">
                  {dragging.description}
                </p>
              )}
            </div>
          )}
        </DragOverlay>,
        document.body
      )}
    </DndContext>
  )
}
