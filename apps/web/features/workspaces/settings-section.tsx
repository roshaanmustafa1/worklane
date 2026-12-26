import { useTranslation } from "react-i18next"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/** A settings row: what it is about on the side, its controls in a panel. */
export function SettingsSection({
  title,
  description,
  danger = false,
  children,
}: {
  title: string
  description: string
  danger?: boolean
  children: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <section
      aria-label={t(title)}
      className="grid gap-3 py-7 first:pt-2 xl:grid-cols-[15rem_minmax(0,1fr)] xl:gap-8"
    >
      <div className="space-y-1">
        <h2
          className={cn(
            "text-sm font-semibold tracking-tight",
            danger && "text-destructive"
          )}
        >
          {t(title)}
        </h2>
        <p className="text-sm text-muted-foreground">{t(description)}</p>
      </div>
      <div
        className={cn(
          "min-w-0 overflow-hidden rounded-2xl border bg-card shadow-panel",
          danger && "border-destructive/30"
        )}
      >
        {children}
      </div>
    </section>
  )
}
