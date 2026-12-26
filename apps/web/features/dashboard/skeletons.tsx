import type { ReactNode } from "react"
import { LoaderCircle, SquareKanban } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { useTranslation } from "react-i18next"

/** Announces the wait once; the grey shapes are hidden from screen readers. */
function Loading({
  label,
  className,
  children,
}: {
  label: string
  className?: string
  children: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <div aria-busy="true" className={cn("stagger", className)}>
      <p role="status" className="sr-only">
        {t("Loading")} {t(label)}…
      </p>
      {children}
    </div>
  )
}

const panel = "rounded-2xl border bg-card p-5 shadow-panel"
const count = (length: number) => Array.from({ length }, (_, index) => index)
// Uneven widths read as text rather than as a block.
const widths = ["w-3/4", "w-1/2", "w-2/3", "w-5/6", "w-3/5"]
const width = (index: number) => widths[index % widths.length]

function Rows({ rows = 5, avatar = true }) {
  return (
    <div className="divide-y">
      {count(rows).map((row) => (
        <div key={row} className="flex items-center gap-3 py-3">
          {avatar && <Skeleton className="size-9 shrink-0 rounded-full" />}
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className={cn("h-3.5", width(row))} />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
      ))}
    </div>
  )
}

function CardBlock({ rows, avatar }: { rows?: number; avatar?: boolean }) {
  return (
    <div className={panel}>
      <div className="flex items-center justify-between pb-3">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-8 w-24 rounded-full" />
      </div>
      <Rows rows={rows ?? 5} avatar={avatar ?? true} />
    </div>
  )
}

export function ListSkeleton({ label = "view" }) {
  return (
    <Loading label={label} className="space-y-5">
      <CardBlock rows={6} />
    </Loading>
  )
}

export function CalendarSkeleton() {
  return (
    <Loading label="calendar" className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Skeleton className="h-9 w-40 rounded-full" />
        <Skeleton className="h-9 w-32 rounded-full" />
        <Skeleton className="ms-auto h-9 w-36 rounded-full" />
      </div>
      <div className="overflow-hidden rounded-2xl border bg-card shadow-panel">
        <div className="grid grid-cols-7 gap-2 border-b p-2">
          {count(7).map((day) => (
            <Skeleton key={day} className="h-3" />
          ))}
        </div>
        <div className="grid grid-cols-7">
          {count(35).map((day) => (
            <div key={day} className="h-24 space-y-2 border-e border-b p-2">
              <Skeleton className="size-5 rounded-full" />
              {day % 4 === 1 && <Skeleton className="h-3" />}
              {day % 9 === 3 && <Skeleton className="h-3 w-2/3" />}
            </div>
          ))}
        </div>
      </div>
    </Loading>
  )
}

export function TimelineSkeleton() {
  return (
    <Loading label="timeline" className="space-y-3">
      <Skeleton className="h-9 w-48 rounded-full" />
      <div className={cn(panel, "space-y-4")}>
        {count(6).map((row) => (
          <div key={row} className="grid gap-2 sm:grid-cols-[14rem_1fr]">
            <Skeleton className={cn("h-4", width(row))} />
            <Skeleton className={cn("h-6 rounded-full", width(row + 2))} />
          </div>
        ))}
      </div>
    </Loading>
  )
}

export function TimeSkeleton() {
  return (
    <Loading label="time" className="space-y-5">
      <div className={cn(panel, "space-y-4")}>
        <Skeleton className="h-5 w-20" />
        <div className="flex flex-wrap items-center gap-3">
          <Skeleton className="h-10 w-72 max-w-full rounded-full" />
          <Skeleton className="h-10 w-28 rounded-full" />
        </div>
      </div>
      <CardBlock rows={4} avatar={false} />
    </Loading>
  )
}

export function ReportsSkeleton() {
  return (
    <Loading label="reports" className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {count(4).map((stat) => (
          <div key={stat} className={cn(panel, "space-y-3")}>
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-8 w-14" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <CardBlock rows={4} avatar={false} />
        <CardBlock rows={4} avatar={false} />
      </div>
    </Loading>
  )
}

export function TeamSkeleton() {
  return (
    <Loading label="team" className="space-y-5">
      <CardBlock rows={4} />
      <CardBlock rows={2} />
    </Loading>
  )
}

export function TaskDetailSkeleton() {
  const { t } = useTranslation()
  return (
    <Loading label={t("task details")} className="grid gap-6 md:grid-cols-5">
      <div className="space-y-6 md:col-span-3">
        <div className="space-y-2">
          <Skeleton className="h-4" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-2/3" />
        </div>
        <div className="space-y-3 border-t pt-6">
          <Skeleton className="h-4 w-24" />
          {count(3).map((item) => (
            <Skeleton key={item} className={cn("h-4", width(item))} />
          ))}
        </div>
        <div className="space-y-3 border-t pt-6">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-20 rounded-2xl" />
        </div>
      </div>
      <div className="space-y-4 md:col-span-2">
        {count(5).map((field) => (
          <div key={field} className="space-y-2">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-9 rounded-full" />
          </div>
        ))}
      </div>
    </Loading>
  )
}

export function ChatSkeleton() {
  return (
    <Loading label="messages" className="space-y-3 py-2">
      {count(4).map((bubble) => (
        <div
          key={bubble}
          className={cn("flex items-end gap-2", bubble % 2 && "justify-end")}
        >
          {!(bubble % 2) && (
            <Skeleton className="size-7 shrink-0 rounded-full" />
          )}
          <Skeleton
            className={cn("h-9 rounded-2xl", bubble % 2 ? "w-1/2" : "w-3/5")}
          />
        </div>
      ))}
    </Loading>
  )
}

export function InvitationSkeleton() {
  return (
    <Loading label="invitation" className="space-y-4">
      <Skeleton className="h-4" />
      <Skeleton className="h-4 w-2/3" />
      <div className="flex gap-2">
        <Skeleton className="h-11 w-40 rounded-full" />
        <Skeleton className="h-11 w-24 rounded-full" />
      </div>
    </Loading>
  )
}

/** The whole app before the workspace arrives: rail, header and the board. */
export function WorkspaceSkeleton() {
  const { t } = useTranslation()
  return (
    <main
      aria-busy="true"
      aria-label={t("Loading workspace")}
      className="flex min-h-svh gap-[5px] p-[5px]"
    >
      <p role="status" className="sr-only">
        {t("Loading workspace…")}
      </p>
      <div className="hidden w-16 shrink-0 flex-col items-center gap-4 rounded-xl border bg-navigation py-4 shadow-panel lg:flex">
        {count(8).map((item) => (
          <Skeleton key={item} className="size-8 rounded-full opacity-50" />
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex h-16 items-center gap-3 rounded-2xl border bg-card px-4 shadow-panel">
          <Skeleton className="h-8 w-44 rounded-full" />
          <Skeleton className="ms-auto h-9 w-44 rounded-full 2xl:w-64" />
          <Skeleton className="size-9 rounded-full" />
          <Skeleton className="size-9 rounded-full" />
        </div>
        <div className="space-y-5 px-4 pt-4">
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-9 w-96 max-w-full rounded-full" />
            <Skeleton className="h-8 w-28 rounded-full" />
          </div>
          <div className="stagger grid [grid-auto-columns:max(17rem,calc((100%-2.25rem)/4))] grid-flow-col gap-3 overflow-hidden">
            {[3, 2, 3, 4].map((cards, column) => (
              <div
                key={column}
                className="h-[calc(100svh-10rem)] space-y-1.5 rounded-2xl bg-column p-2"
              >
                <div className="flex items-center gap-2 px-1 pb-1">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="size-5 rounded-full" />
                  <Skeleton className="ms-auto h-6 w-20 rounded-full" />
                </div>
                {count(cards).map((card) => (
                  <div
                    key={card}
                    className="space-y-2 rounded-2xl border bg-card p-3 shadow-panel"
                  >
                    <div className="flex gap-2">
                      <Skeleton className="h-4 w-14 rounded-full" />
                      <Skeleton className="h-4 w-28 rounded-full" />
                    </div>
                    <Skeleton className={cn("h-4", width(card + column))} />
                    <div className="flex items-center justify-between">
                      <Skeleton className="h-3 w-10" />
                      <Skeleton className="size-6 rounded-full" />
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  )
}

/** Shown until the session is known, so a signed-out visitor never sees the app. */
export function SessionSplash() {
  const { t } = useTranslation()
  return (
    <main className="grid min-h-svh place-items-center">
      <div role="status" className="flex flex-col items-center gap-4">
        <span className="grid size-12 place-items-center rounded-2xl bg-soft-blue text-white">
          <SquareKanban className="size-6" aria-hidden />
        </span>
        <LoaderCircle
          className="size-5 text-muted-foreground motion-safe:animate-spin"
          aria-hidden
        />
        <span className="sr-only">{t("Loading")}…</span>
      </div>
    </main>
  )
}

/** The heading, fields and button of an account form. */
export function AuthSkeleton() {
  return (
    <Loading label="page" className="space-y-8">
      <div className="space-y-3">
        <Skeleton className="mb-4 size-11" />
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-4" />
        <Skeleton className="h-4 w-2/3" />
      </div>
      <div className="space-y-5">
        {count(2).map((field) => (
          <div key={field} className="space-y-2">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-[3.25rem] rounded-full" />
          </div>
        ))}
        <Skeleton className="h-[3.25rem] rounded-full" />
      </div>
      <Skeleton className="mx-auto h-4 w-1/2" />
    </Loading>
  )
}
