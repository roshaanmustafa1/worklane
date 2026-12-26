import type {
  DocumentRecord,
  IssueRecord,
  TestRecord,
  TimeRecord,
  TimerRecord,
} from "@trueteams/api-contracts"

export type Records = {
  documents: DocumentRecord
  time: TimeRecord
  issues: IssueRecord
  tests: TestRecord
}

/** Scoped by workspace, except timers: a person has one across all of them. */
export interface RecordsRepository {
  list<K extends keyof Records>(
    kind: K,
    workspaceId: string
  ): Promise<Records[K][]>
  save<K extends keyof Records>(kind: K, record: Records[K]): Promise<void>
  remove(kind: keyof Records, workspaceId: string, id: string): Promise<void>
  getTimer(userId: string): Promise<TimerRecord | undefined>
  /** Removes and returns the timer, so it can only be stopped once. */
  takeTimer(userId: string): Promise<TimerRecord | undefined>
  /** False when a timer is already running. */
  startTimer(timer: TimerRecord): Promise<boolean>
  purge(workspaceId: string): Promise<void>
}
export const RECORDS_REPOSITORY = Symbol("RecordsRepository")
