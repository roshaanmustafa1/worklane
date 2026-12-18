import { useEffect, useState } from "react"
import { Play, Square } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useWorkspace } from "../dashboard/context"

function Elapsed({ since }: { since: number }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(interval)
  }, [])
  const seconds = Math.max(0, Math.floor((now - since) / 1000))
  const part = (n: number) => String(n).padStart(2, "0")
  return (
    <span className="font-mono tabular-nums">
      {part(Math.floor(seconds / 3600))}:{part(Math.floor(seconds / 60) % 60)}:
      {part(seconds % 60)}
    </span>
  )
}

/** Start or stop control for one task's timer. */
export function TaskTimer({ taskId }: { taskId: string }) {
  const { data, save } = useWorkspace()
  const running = data.timer?.task === taskId ? data.timer : null
  if (running)
    return (
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <Elapsed since={running.started} />
        <Button size="sm" onClick={() => save({ type: "stop-timer" })}>
          <Square aria-hidden />
          Stop timer
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => save({ type: "discard-timer" })}
        >
          Discard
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
      Start timer
    </Button>
  )
}
