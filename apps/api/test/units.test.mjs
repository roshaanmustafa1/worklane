import assert from "node:assert/strict"
import { test } from "node:test"
import { safePath } from "../dist/common/http.js"
import { loadConfig } from "../dist/config.js"
import { createJobQueue } from "../dist/jobs/queue.js"

test("a failing job is retried until it succeeds", async () => {
  const jobs = createJobQueue({ retryDelays: [5, 5] })
  let attempts = 0
  jobs.add("flaky", async () => {
    if (++attempts < 3) throw new Error("not yet")
  })
  await jobs.drain(1000)
  assert.equal(attempts, 3)
})

test("a job stops after its last retry", async () => {
  const jobs = createJobQueue({ retryDelays: [5] })
  let attempts = 0
  jobs.add("broken", async () => {
    attempts++
    throw new Error("always")
  })
  await jobs.drain(1000)
  assert.equal(attempts, 2)
})

test("draining gives up after the timeout", async () => {
  const jobs = createJobQueue()
  jobs.add("stuck", () => new Promise(() => {}))
  await jobs.drain(20)
})

test("reset tokens never reach the log", () => {
  assert.equal(
    safePath("/api/auth/reset-password/secret-token?callbackURL=x"),
    "/api/auth/reset-password/[redacted]"
  )
  assert.equal(safePath("/api/v1/tasks?q=1"), "/api/v1/tasks")
})

test("production refuses to start without a secret and mail settings", () => {
  assert.throws(() => loadConfig({ NODE_ENV: "production" }), /required/)
})
