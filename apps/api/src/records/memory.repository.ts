import type { TimerRecord } from "@trueteams/api-contracts"
import type { Records, RecordsRepository } from "./repository.js"

type Store = { [K in keyof Records]: Records[K][] }

/** For development and tests only: data is lost when the process stops. */
export class MemoryRecordsRepository implements RecordsRepository {
  private store: Store = { documents: [], time: [], issues: [], tests: [] }
  private timers = new Map<string, TimerRecord>()

  async list<K extends keyof Records>(kind: K, workspaceId: string) {
    return structuredClone(
      this.store[kind].filter((r) => r.workspaceId === workspaceId)
    ) as Records[K][]
  }
  async save<K extends keyof Records>(kind: K, record: Records[K]) {
    const items = this.store[kind] as Records[K][]
    const index = items.findIndex((r) => r.id === record.id)
    if (index < 0) items.unshift(structuredClone(record))
    else items[index] = structuredClone(record)
  }
  async remove(kind: keyof Records, workspaceId: string, id: string) {
    const items: { id: string; workspaceId: string }[] = this.store[kind]
    const index = items.findIndex(
      (r) => r.id === id && r.workspaceId === workspaceId
    )
    if (index >= 0) items.splice(index, 1)
  }
  async getTimer(userId: string) {
    return structuredClone(this.timers.get(userId))
  }
  async takeTimer(userId: string) {
    const timer = this.timers.get(userId)
    this.timers.delete(userId)
    return timer
  }
  async startTimer(timer: TimerRecord) {
    if (this.timers.has(timer.userId)) return false
    this.timers.set(timer.userId, structuredClone(timer))
    return true
  }
  /** What deleting a task does to the records that point at it. */
  async forgetTask(workspaceId: string, taskId: string) {
    const gone = (row: { workspaceId: string; taskId: string | null }) =>
      row.workspaceId === workspaceId && row.taskId === taskId
    this.store.time = this.store.time.filter((entry) => !gone(entry))
    this.store.issues = this.store.issues.map((issue) =>
      gone(issue)
        ? { ...issue, taskId: null, version: issue.version + 1 }
        : issue
    )
    for (const [userId, timer] of this.timers)
      if (gone(timer)) this.timers.delete(userId)
  }
  async purge(workspaceId: string) {
    for (const items of Object.values(this.store))
      for (let i = items.length - 1; i >= 0; i--)
        if (items[i]!.workspaceId === workspaceId) items.splice(i, 1)
    for (const [userId, timer] of this.timers)
      if (timer.workspaceId === workspaceId) this.timers.delete(userId)
  }
}
