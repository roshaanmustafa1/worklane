import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

type PreviewSectionProps = {
  title: string
  icon: LucideIcon
  action?: ReactNode
  children: ReactNode
}
export function PreviewSection({
  title,
  icon: Icon,
  action,
  children,
}: PreviewSectionProps) {
  return (
    <section className="flex min-w-0 flex-col gap-6 rounded-xl border bg-card p-5 text-card-foreground sm:p-6">
      <div className="flex min-h-8 items-center justify-between gap-2">
        <h2 className="flex items-center gap-2.5 font-semibold tracking-tight">
          <Icon
            aria-hidden
            className="size-5 text-primary"
            strokeWidth={1.75}
          />
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  )
}
