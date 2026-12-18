import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import { test } from "node:test"
import { connectDatabase, inWorkspace } from "../dist/database/client.js"

const url = process.env.TEST_DATABASE_URL

test(
  "row-level security hides one workspace's rows from another",
  { skip: !url && "TEST_DATABASE_URL is not set" },
  async () => {
    const database = await connectDatabase(url)
    const [first, second] = [randomUUID(), randomUUID()]
    const project = {
      id: randomUUID(),
      name: "Secret",
      description: "",
      accent: "info",
    }
    try {
      for (const id of [first, second])
        await database.organization.create({
          data: { id, name: "Test", slug: id },
        })
      await inWorkspace(database, first, (tx) =>
        tx.project.create({ data: { ...project, tenantId: first } })
      )
      // No workspace bound: nothing is visible.
      assert.equal(await database.project.count(), 0)
      // Another workspace: nothing is visible, even without a filter.
      assert.equal(
        await inWorkspace(database, second, (tx) => tx.project.count()),
        0
      )
      // Writing into someone else's workspace is rejected.
      await assert.rejects(
        inWorkspace(database, second, (tx) =>
          tx.project.create({
            data: { ...project, id: randomUUID(), tenantId: first },
          })
        )
      )
      await database.organization.delete({ where: { id: first } })
      assert.equal(
        await inWorkspace(database, first, (tx) => tx.project.count()),
        0,
        "deleting a workspace removes its rows"
      )
    } finally {
      await database.organization.deleteMany({
        where: { id: { in: [first, second] } },
      })
      await database.$disconnect()
    }
  }
)
