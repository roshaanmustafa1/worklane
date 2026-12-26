import { Fragment, useEffect, useState } from "react"
import { Play, Square } from "lucide-react"
import Counter from "@/components/react-bits/counter"
import { Button } from "@/components/ui/button"
import { Hint } from "@/components/ui/hint"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../dashboard/context"
import { useTranslation } from "react-i18next"

function Elapsed({ since }: { since: number }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(interval)
  }, [])
  const seconds = Math.max(0, Math.floor((now - since) / 1000))
  const parts = [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
  return (
    <span className="inline-flex items-center font-mono tabular-nums">
      {parts.map((part, index) => (
        <Fragment key={index}>
          {index > 0 && ":"}
          <Counter value={part} minDigits={2} fontSize="1em" intro={false} />
        </Fragment>
      ))}
    </span>
  )
}

/** One-button start or stop for the front of a board card. */
export function CardTimer({
  taskId,
  title,
}: {
  taskId: string
  title: string
}) {
  const { t } = useTranslation()
  const { data, save } = useWorkspace()
  const running = data.timer?.task === taskId ? data.timer : null
  return (
    <span className="flex items-center gap-1.5">
      {running && (
        <span className="font-semibold text-primary">
          <Elapsed since={running.started} />
        </span>
      )}
      <Hint label={running ? t("Stop timer") : t("Start timer")}>
        <button
          type="button"
          onClick={() =>
            save(
              running
                ? { type: "stop-timer" }
                : { type: "start-timer", task: taskId }
            )
          }
          aria-label={t(
            running ? "Stop timer for {{name}}" : "Start timer for {{name}}",
            { name: title }
          )}
          className={cn(
            "grid size-7 cursor-pointer place-items-center rounded-full border transition-colors focus-visible:outline-ring",
            running
              ? "border-primary bg-primary text-primary-foreground hover:bg-primary/90"
              : "text-foreground hover:border-primary/40 hover:bg-muted"
          )}
        >
          {running ? (
            <Square className="size-3 fill-current" aria-hidden />
          ) : (
            <Play className="size-3 fill-current" aria-hidden />
          )}
        </button>
      </Hint>
    </span>
  )
}

/** Start or stop control for one task's timer. */
export function TaskTimer({ taskId }: { taskId: string }) {
  const { t } = useTranslation()
  const { data, save } = useWorkspace()
  const running = data.timer?.task === taskId ? data.timer : null
  if (running)
    return (
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <Elapsed since={running.started} />
        <Button size="sm" onClick={() => save({ type: "stop-timer" })}>
          <Square aria-hidden />
          {t("Stop timer")}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => save({ type: "discard-timer" })}
        >
          {t("Discard")}
        </Button>
      </div>
    )
  return (
    <Button
      size="sm"
      variant="outline"
      onClick={() => save({ type: "start-timer", task: taskId })}
    >
      <Play aria-hidden />
      {t("Start timer")}
    </Button>
  )
}
