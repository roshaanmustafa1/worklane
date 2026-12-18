import { cn } from "@/lib/utils"
import type { ReactNode } from "react"
import type { Member } from "./model"
export const tones = {
  success: "text-success bg-success/10",
  info: "text-info bg-info/10",
  warning: "text-warning bg-warning/10",
}
export function Avatar({ member }: { member: Member }) {
  return (
    <span
      aria-hidden
      title={member.name}
      className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground"
    >
      {member.name
        .split(" ")
        .map((n) => n[0])
        .join("")}
    </span>
  )
}
export function Card({
  title,
  action,
  children,
  className,
}: {
  title: string
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section
      className={cn("min-w-0 rounded-xl border bg-card px-5 pb-3", className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 py-4">
        <h2 className="font-semibold tracking-tight">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="py-6 text-center text-sm text-muted-foreground">{children}</p>
  )
}
