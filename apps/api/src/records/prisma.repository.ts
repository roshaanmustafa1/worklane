import { ConflictException } from "@nestjs/common"
import type {
  DocumentRecord,
  IssueRecord,
  TestRecord,
  TimeRecord,
  TimerRecord,
} from "@trueteams/api-contracts"
import {
  fromDay,
  inWorkspace,
  toDay,
  type Database,
  type Transaction,
} from "../database/client.js"
import type { Records, RecordsRepository } from "./repository.js"

function stale(count: number): void {
  if (!count)
    throw new ConflictException(
      "This item changed since you opened it. Reload and try again."
    )
}
/** The database's `seq` column is internal and not JSON serialisable. */
function strip<T extends { tenantId: string; seq: bigint }>(row: T) {
  const { tenantId, seq, ...rest } = row
  void seq
  return { ...rest, workspaceId: tenantId }
}

type Table<R> = {
  list(tx: Transaction, tenantId: string): Promise<R[]>
  save(tx: Transaction, record: R): Promise<unknown>
  remove(tx: Transaction, tenantId: string, id: string): Promise<unknown>
}
const newest = (tenantId: string) =>
  ({ where: { tenantId }, orderBy: { seq: "desc" } }) as const

const tables: { [K in keyof Records]: Table<Records[K]> } = {
  documents: {
    async list(tx, tenantId) {
      const rows = await tx.document.findMany(newest(tenantId))
      return rows.map((row): DocumentRecord => {
        const record = strip(row)
        return { ...record, updatedAt: record.updatedAt.toISOString() }
      })
    },
    async save(tx, { workspaceId: tenantId, id, ...data }) {
      if (data.version === 1)
        return tx.document.create({ data: { id, tenantId, ...data } })
      const { count } = await tx.document.updateMany({
        where: { id, tenantId, version: data.version - 1 },
        data,
      })
      stale(count)
    },
    remove: (tx, tenantId, id) =>
      tx.document.deleteMany({ where: { id, tenantId } }),
  },
  issues: {
    async list(tx, tenantId) {
      const rows = await tx.issue.findMany(newest(tenantId))
      return rows.map((row) => {
        const record = strip(row)
        return {
          ...record,
          createdAt: record.createdAt.toISOString(),
        } as IssueRecord
      })
    },
    async save(tx, { workspaceId: tenantId, id, ...data }) {
      if (data.version === 1)
        return tx.issue.create({ data: { id, tenantId, ...data } })
      const { count } = await tx.issue.updateMany({
        where: { id, tenantId, version: data.version - 1 },
        data,
      })
      stale(count)
    },
    remove: (tx, tenantId, id) =>
      tx.issue.deleteMany({ where: { id, tenantId } }),
  },
  tests: {
    async list(tx, tenantId) {
      const rows = await tx.testCase.findMany(newest(tenantId))
      return rows.map((row) => strip(row) as TestRecord)
    },
    save: (tx, { workspaceId: tenantId, id, ...data }) =>
      tx.testCase.upsert({
        where: { id, tenantId },
        create: { id, tenantId, ...data },
        update: data,
      }),
    remove: (tx, tenantId, id) =>
      tx.testCase.deleteMany({ where: { id, tenantId } }),
  },
  time: {
    async list(tx, tenantId) {
      const rows = await tx.timeEntry.findMany(newest(tenantId))
      return rows.map((row): TimeRecord => {
        const record = strip(row)
        return { ...record, day: toDay(record.day) }
      })
    },
    save: (tx, { workspaceId: tenantId, id, day, ...rest }) => {
      const data = { ...rest, day: fromDay(day) }
      return tx.timeEntry.upsert({
        where: { id, tenantId },
        create: { id, tenantId, ...data },
        update: data,
      })
    },
    remove: (tx, tenantId, id) =>
      tx.timeEntry.deleteMany({ where: { id, tenantId } }),
  },
}

function toTimer(row: {
  userId: string
  workspaceId: string
  taskId: string
  startedAt: Date
}): TimerRecord {
  return { ...row, startedAt: row.startedAt.toISOString() }
}

export class PrismaRecordsRepository implements RecordsRepository {
  constructor(private readonly database: Database) {}

  list<K extends keyof Records>(kind: K, workspaceId: string) {
    return inWorkspace(this.database, workspaceId, (tx) =>
      tables[kind].list(tx, workspaceId)
    )
  }
  async save<K extends keyof Records>(kind: K, record: Records[K]) {
    await inWorkspace(this.database, record.workspaceId, (tx) =>
      tables[kind].save(tx, record)
    )
  }
  async remove(kind: keyof Records, workspaceId: string, id: string) {
    await inWorkspace(this.database, workspaceId, (tx) =>
      tables[kind].remove(tx, workspaceId, id)
    )
  }
  async getTimer(userId: string) {
    const row = await this.database.timer.findUnique({ where: { userId } })
    return row ? toTimer(row) : undefined
  }
  async takeTimer(userId: string) {
    const row = await this.database.timer.findUnique({ where: { userId } })
    if (!row) return undefined
    const { count } = await this.database.timer.deleteMany({
      where: { userId, startedAt: row.startedAt },
    })
    return count ? toTimer(row) : undefined
  }
  async startTimer(timer: TimerRecord) {
    const { count } = await this.database.timer.createMany({
      data: timer,
      skipDuplicates: true,
    })
    return count === 1
  }
  async purge(workspaceId: string) {
    await this.database.timer.deleteMany({ where: { workspaceId } })
  }
}
