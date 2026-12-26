import { useTranslation } from "react-i18next"
import { cn } from "@/lib/utils"
import type { ReactNode } from "react"
import type { Member } from "./model"
export const tones = {
  success: "bg-emerald-700 text-white",
  info: "bg-blue-600 text-white",
  warning: "bg-amber-700 text-white",
}
// Solid fills dark enough for white text in both themes.
const labelTones = [
  "bg-emerald-700",
  "bg-blue-600",
  "bg-blue-700",
  "bg-amber-700",
  "bg-rose-600",
  "bg-cyan-700",
]
/** The same label always gets the same colour. */
export function labelTone(label: string) {
  const sum = [...label].reduce((n, c) => n + c.charCodeAt(0), 0)
  return labelTones[sum % labelTones.length]
}
export function Avatar({
  member,
  className,
}: {
  member: Member
  className?: string
}) {
  return (
    <span
      aria-hidden
      title={member.name}
      className={cn(
        "grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-secondary text-xs font-semibold text-secondary-foreground",
        className
      )}
    >
      {/* Only inline images: a remote address could track who views it. */}
      {member.image?.startsWith("data:image/") ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={member.image} alt="" className="size-full object-cover" />
      ) : (
        member.name
          .split(" ")
          .map((n) => n[0])
          .join("")
      )}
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
  const { t } = useTranslation()
  return (
    <section
      className={cn(
        "min-w-0 rounded-2xl border bg-card px-5 pb-3 shadow-panel",
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 py-4">
        <h2 className="font-semibold tracking-tight">{t(title)}</h2>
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
