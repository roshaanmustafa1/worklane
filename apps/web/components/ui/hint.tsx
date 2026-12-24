import type { ReactNode } from "react"

/**
 * A small bubble shown while the pointer or keyboard focus is on its child.
 * It is only visual, so the child must carry the same words for screen readers.
 */
export function Hint({
  label,
  children,
}: {
  label: ReactNode
  children: ReactNode
}) {
  return (
    <span className="group/hint relative inline-flex shrink-0">
      {children}
      <span
        aria-hidden
        className="pointer-events-none invisible absolute bottom-full left-1/2 z-10 mb-1.5 -translate-x-1/2 rounded-md bg-foreground px-2 py-1 text-xs font-medium whitespace-nowrap text-background opacity-0 shadow-raised transition-opacity duration-250 group-focus-within/hint:visible group-focus-within/hint:opacity-100 group-hover/hint:visible group-hover/hint:opacity-100"
      >
        {label}
      </span>
    </span>
  )
}
