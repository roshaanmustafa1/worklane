import { z } from "zod"

export const performanceQuerySchema = z.strictObject({
  /** First day of the period. Left out, everything counts. */
  from: z.iso.date().optional(),
  /** The viewer's own date and clock, so days match what they see. */
  today: z.iso.date(),
  offset: z.coerce.number().int().min(-840).max(840),
})
export type PerformanceQuery = z.infer<typeof performanceQuerySchema>

export type Performance = {
  /** Task ids. A shared task counts in full for each assignee. */
  completed: string[]
  /** The completed tasks that finished after their due date. */
  late: string[]
  /** Completed tasks nobody gave a due date; neither on time nor late. */
  undated: string[]
  overdue: string[]
  open: string[]
  /** Time this member logged in the period. */
  minutes: number
  time: { taskId: string; minutes: number }[]
}

export function measurePerformance({
  userId,
  tasks,
  activity,
  time,
  from = "",
  today,
  offset,
}: PerformanceQuery & {
  userId: string
  tasks: { id: string; assignees: string[]; due: string; done: boolean }[]
  activity: {
    taskId: string
    action: string
    at: string | number
    toStage?: string | undefined
    toDue?: string | undefined
  }[]
  time: { userId: string; taskId: string; day: string; minutes: number }[]
}): Performance {
  // When each task was last finished. One created as Done has only "created".
  const finished = new Map<string, number>()
  const created = new Map<string, number>()
  for (const entry of activity) {
    const map =
      entry.action === "completed"
        ? finished
        : entry.action === "created"
          ? created
          : undefined
    const at = new Date(entry.at).getTime()
    if (map && at > (map.get(entry.taskId) ?? 0)) map.set(entry.taskId, at)
  }
  // A new task that recorded its list but no date was dated by the app,
  // until someone changes the date. Older entries recorded neither.
  const undated = new Set(
    activity
      .filter((a) => a.action === "created" && a.toStage && !a.toDue)
      .map((a) => a.taskId)
  )
  for (const entry of activity) if (entry.toDue) undated.delete(entry.taskId)
  const result: Performance = {
    completed: [],
    late: [],
    undated: [],
    overdue: [],
    open: [],
    minutes: 0,
    time: [],
  }
  for (const task of tasks) {
    if (!task.assignees.includes(userId)) continue
    if (!task.done) {
      result.open.push(task.id)
      if (task.due < today) result.overdue.push(task.id)
      continue
    }
    const at = finished.get(task.id) ?? created.get(task.id)
    if (at === undefined) continue
    const day = new Date(at - offset * 60_000).toISOString().slice(0, 10)
    if (day < from) continue
    result.completed.push(task.id)
    if (undated.has(task.id)) result.undated.push(task.id)
    else if (day > task.due) result.late.push(task.id)
  }
  const logged = new Map<string, number>()
  for (const entry of time) {
    if (entry.userId !== userId || entry.day < from) continue
    logged.set(entry.taskId, (logged.get(entry.taskId) ?? 0) + entry.minutes)
    result.minutes += entry.minutes
  }
  result.time = [...logged].map(([taskId, minutes]) => ({ taskId, minutes }))
  return result
}
