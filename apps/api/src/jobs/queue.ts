import { log } from "../common/log.js"

export type JobQueue = {
  add(name: string, run: () => Promise<void>): void
  /** Runs waiting retries now and waits for the queue to empty. */
  drain(timeoutMs: number): Promise<void>
}

type Job = { name: string; run: () => Promise<void>; attempt: number }

/**
 * In-process background jobs with retries. Waiting jobs are lost if the
 * process is killed; a durable queue needs the database (Category 11).
 */
export function createJobQueue({
  concurrency = 3,
  limit = 1000,
  retryDelays = [2_000, 10_000, 60_000],
} = {}): JobQueue {
  const ready: Job[] = []
  const waiting = new Map<NodeJS.Timeout, Job>()
  const idle = new Set<() => void>()
  let running = 0
  let draining = false

  function next(): void {
    while (running < concurrency && ready.length) void execute(ready.shift()!)
    if (!running && !ready.length && !waiting.size)
      for (const done of idle) done()
  }
  async function execute(job: Job): Promise<void> {
    running++
    try {
      await job.run()
    } catch (error) {
      const delay = retryDelays[job.attempt]
      log("error", "job failed", {
        job: job.name,
        attempt: job.attempt + 1,
        retrying: delay !== undefined,
        reason: error instanceof Error ? error.name : "unknown",
      })
      if (delay !== undefined)
        retry({ ...job, attempt: job.attempt + 1 }, delay)
    }
    running--
    next()
  }
  function retry(job: Job, delay: number): void {
    if (draining) {
      ready.push(job)
      return
    }
    const timer = setTimeout(() => {
      waiting.delete(timer)
      ready.push(job)
      next()
    }, delay)
    timer.unref()
    waiting.set(timer, job)
  }
  return {
    add(name, run) {
      if (ready.length + waiting.size >= limit) {
        log("error", "job dropped: queue is full", { job: name })
        return
      }
      ready.push({ name, run, attempt: 0 })
      next()
    },
    async drain(timeoutMs) {
      draining = true
      for (const [timer, job] of waiting) {
        clearTimeout(timer)
        ready.push(job)
      }
      waiting.clear()
      await new Promise<void>((resolve) => {
        const finish = () => {
          clearTimeout(deadline)
          idle.delete(finish)
          resolve()
        }
        const deadline = setTimeout(() => {
          log("warn", "jobs still pending at shutdown", {
            pending: ready.length + running,
          })
          finish()
        }, timeoutMs)
        idle.add(finish)
        next()
      })
      draining = false
    },
  }
}
