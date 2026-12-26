import assert from "node:assert/strict"
import { after, before, test } from "node:test"
import { createApp } from "../dist/app.js"
import { loadConfig } from "../dist/config.js"
import { createJobQueue } from "../dist/jobs/queue.js"

const APP = "http://localhost:3000"
// With TEST_DATABASE_URL the same tests run against PostgreSQL.
const database = process.env.TEST_DATABASE_URL
const run = Date.now().toString(36)
const address = (name) => name + "." + run + "@example.com"
const mails = []
const jobs = createJobQueue()
let app
let base

before(async () => {
  const config = loadConfig({
    AUTH_SECRET: "test-only-secret-".repeat(3),
    ...(database ? { DATABASE_URL: database } : {}),
  })
  app = await createApp(config, {
    jobs,
    mailer: { send: (mail) => mails.push(mail) },
  })
  await app.listen(0, "127.0.0.1")
  base = "http://127.0.0.1:" + app.getHttpServer().address().port
})
after(() => app?.close())

async function call(who, method, path, body, origin = APP) {
  const res = await fetch(base + path, {
    method,
    headers: {
      ...(body ? { "content-type": "application/json" } : {}),
      ...(who?.cookie ? { cookie: who.cookie } : {}),
      ...(origin ? { origin } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let data = text
  try {
    data = JSON.parse(text)
  } catch {}
  return { status: res.status, data, cookies: res.headers.getSetCookie() }
}
async function signUp(name) {
  const res = await call(null, "POST", "/api/auth/sign-up/email", {
    name,
    email: address(name),
    password: "correct-horse-battery",
  })
  assert.equal(
    res.status,
    200,
    "sign up " + name + " " + JSON.stringify(res.data)
  )
  return {
    id: res.data.user.id,
    email: address(name),
    cookie: res.cookies.map((c) => c.split(";")[0]).join("; "),
  }
}
test("only owners and admins delete tasks, with what hangs off them", async () => {
  const owner = await signUp("deleter")
  const member = await signUp("keeper")
  const org = await call(owner, "POST", "/api/auth/organization/create", {
    name: "Deletes",
    slug: "deletes-" + run,
  })
  const ws = "/api/v1/workspaces/" + org.data.id
  const invite = await call(
    owner,
    "POST",
    "/api/auth/organization/invite-member",
    { email: member.email, role: "member", organizationId: org.data.id }
  )
  await call(member, "POST", "/api/auth/organization/accept-invitation", {
    invitationId: invite.data.id,
  })
  const project = await call(owner, "POST", ws + "/projects", {
    name: "Cleanup",
    description: "",
    accent: "info",
  })
  const made = await call(owner, "POST", ws + "/tasks", {
    title: "Remove me",
    projectId: project.data.id,
    assigneeId: owner.id,
    due: "2027-01-10",
    stage: "To do",
    priority: "Low",
    labels: [],
  })
  assert.equal(made.status, 201, JSON.stringify(made.data))
  const url = ws + "/tasks/" + made.data.id
  await call(owner, "POST", url + "/comments", { text: "Note" })
  await call(owner, "POST", url + "/subtasks", { title: "Step" })
  await call(owner, "POST", ws + "/time-entries", {
    taskId: made.data.id,
    day: "2027-01-02",
    minutes: 30,
    note: "",
  })
  const issue = await call(owner, "POST", ws + "/issues", {
    title: "Bug",
    description: "",
    severity: "Low",
    status: "Open",
    assigneeId: owner.id,
    projectId: project.data.id,
    taskId: made.data.id,
  })
  assert.equal(issue.status, 201, JSON.stringify(issue.data))
  await call(owner, "POST", ws + "/timer", { taskId: made.data.id })

  assert.equal((await call(member, "DELETE", url)).status, 403)
  assert.equal((await call(owner, "DELETE", url)).status, 204)
  assert.equal((await call(owner, "DELETE", url)).status, 404)

  const left = (await call(owner, "GET", ws + "/snapshot")).data
  for (const rows of [
    left.tasks,
    left.comments,
    left.subtasks,
    left.activity,
    left.time,
  ])
    assert.equal(rows.length, 0)
  assert.equal(left.timer, null)
  assert.equal(left.issues[0].taskId, null)
  assert.equal(
    (await call(owner, "DELETE", ws + "/projects/" + project.data.id)).status,
    409,
    "the issue still uses the project"
  )
})
