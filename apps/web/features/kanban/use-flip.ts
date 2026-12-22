import { useLayoutEffect, useRef, type RefObject } from "react"

/** Slides `[data-card]` elements to their new place when the board changes. */
export function useFlip(board: RefObject<HTMLElement | null>) {
  const positions = useRef(new Map<string, { left: number; top: number }>())
  useLayoutEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
    const next = new Map<string, { left: number; top: number }>()
    board.current
      ?.querySelectorAll<HTMLElement>("[data-card]")
      .forEach((el) => {
        const id = el.dataset.card!
        // Offsets ignore running transforms and the board's scroll position.
        const at = { left: el.offsetLeft, top: el.offsetTop }
        next.set(id, at)
        const old = positions.current.get(id)
        if (!old || (old.left === at.left && old.top === at.top)) return
        const x = old.left - at.left
        const y = old.top - at.top
        if (reduced) return
        el.animate(
          [{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }],
          { duration: 220, easing: "cubic-bezier(0.2, 0, 0, 1)" }
        )
      })
    positions.current = next
  })
}
