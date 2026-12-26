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
test("accounts, roles, tenancy, work and records", async () => {
  assert.equal((await call(null, "GET", "/health")).status, 200)
  const owner = await signUp("owner")
  const viewer = await signUp("viewer")
  const outsider = await signUp("outsider")
  const org = await call(owner, "POST", "/api/auth/organization/create", {
    name: "Acme",
    slug: "acme-" + run,
  })
  assert.equal(org.status, 200, JSON.stringify(org.data))
  const ws = "/api/v1/workspaces/" + org.data.id

  const invite = await call(
    owner,
    "POST",
    "/api/auth/organization/invite-member",
    { email: viewer.email, role: "viewer", organizationId: org.data.id }
  )
  assert.equal(invite.status, 200, JSON.stringify(invite.data))
  assert.ok(
    mails.some(
      (m) => m.to === viewer.email && m.text.includes("/accept-invitation?id=")
    )
  )
  const stolen = await call(
    outsider,
    "POST",
    "/api/auth/organization/accept-invitation",
    { invitationId: invite.data.id }
  )
  assert.ok(stolen.status >= 400, "another user cannot accept")
  const accepted = await call(
    viewer,
    "POST",
    "/api/auth/organization/accept-invitation",
    { invitationId: invite.data.id }
  )
  assert.equal(accepted.status, 200, JSON.stringify(accepted.data))

  assert.equal((await call(null, "GET", ws + "/projects")).status, 401)
  assert.equal((await call(outsider, "GET", ws + "/projects")).status, 404)
  assert.equal(
    (
      await call(
        owner,
        "POST",
        ws + "/projects",
        { name: "Site" },
        "https://evil.example"
      )
    ).status,
    403
  )
  assert.equal(
    (await call(owner, "POST", ws + "/projects", { name: "Site" }, null))
      .status,
    403
  )
  assert.equal(
    (await call(viewer, "POST", ws + "/projects", { name: "Nope" })).status,
    403
  )
  const project = await call(owner, "POST", ws + "/projects", { name: "Site" })
  assert.equal(project.status, 201, JSON.stringify(project.data))
  assert.equal(
    (await call(owner, "POST", ws + "/projects", { name: "site" })).status,
    409
  )
  assert.equal(
    (
      await call(owner, "POST", ws + "/projects", {
        name: "B",
        workspaceId: "other",
      })
    ).status,
    400
  )
  assert.equal((await call(viewer, "GET", ws + "/projects")).data.length, 1)

  const input = {
    title: "Homepage",
    projectId: project.data.id,
    assigneeId: owner.id,
    due: "2027-01-10",
  }
  const a = await call(owner, "POST", ws + "/tasks", input)
  assert.equal(a.status, 201, JSON.stringify(a.data))
  const b = await call(owner, "POST", ws + "/tasks", {
    ...input,
    title: "Footer",
  })
  assert.equal(
    (
      await call(owner, "POST", ws + "/tasks", {
        ...input,
        assigneeId: outsider.id,
      })
    ).status,
    400
  )
  assert.equal(
    (await call(owner, "POST", ws + "/tasks", { ...input, due: "2027-02-30" }))
      .status,
    400
  )
  assert.equal((await call(viewer, "POST", ws + "/tasks", input)).status, 403)
  const patched = await call(owner, "PATCH", ws + "/tasks/" + a.data.id, {
    version: 1,
    due: "2027-01-01",
  })
  assert.equal(patched.data.start, "2027-01-01")
  assert.equal(patched.data.version, 2)
  assert.equal(
    (
      await call(owner, "PATCH", ws + "/tasks/" + a.data.id, {
        version: 1,
        title: "Stale",
      })
    ).status,
    409
  )
  assert.equal(
    (
      await call(owner, "POST", ws + "/tasks/" + b.data.id + "/move", {
        stage: "To do",
        beforeId: a.data.id,
      })
    ).status,
    200
  )
  const list = await call(viewer, "GET", ws + "/tasks?pageSize=1")
  assert.deepEqual([list.data.total, list.data.items[0].title], [2, "Footer"])
  assert.equal(
    (
      await call(owner, "POST", ws + "/tasks/bulk", {
        ids: [a.data.id, "missing"],
        stage: "Done",
      })
    ).status,
    404
  )
  assert.equal(
    (await call(owner, "GET", ws + "/tasks?stage=Done")).data.total,
    0,
    "bulk is atomic"
  )
  assert.equal(
    (await call(owner, "DELETE", ws + "/projects/" + project.data.id)).status,
    409
  )

  const other = await call(outsider, "POST", "/api/auth/organization/create", {
    name: "Other",
    slug: "other-" + run,
  })
  const otherWs = "/api/v1/workspaces/" + other.data.id
  assert.equal(
    (await call(outsider, "GET", otherWs + "/tasks/" + a.data.id)).status,
    404,
    "tenant isolation"
  )

  const reset = await call(null, "POST", "/api/auth/request-password-reset", {
    email: owner.email,
    redirectTo: APP + "/reset-password",
  })
  assert.equal(reset.status, 200, JSON.stringify(reset.data))
  assert.ok(mails.some((m) => m.subject.startsWith("Reset")))
  const t1 = ws + "/tasks/" + a.data.id
  assert.equal(
    (await call(viewer, "POST", t1 + "/comments", { text: "no" })).status,
    403
  )
  assert.equal(
    (await call(owner, "POST", t1 + "/comments", { text: "Looks good" }))
      .status,
    201
  )
  assert.equal(
    (await call(viewer, "GET", t1 + "/comments")).data[0].authorId,
    owner.id
  )
  assert.equal(
    (await call(outsider, "GET", otherWs + "/tasks/" + a.data.id + "/comments"))
      .status,
    404
  )
  const sub = await call(owner, "POST", t1 + "/subtasks", { title: "Copy" })
  assert.equal(
    (
      await call(owner, "PATCH", t1 + "/subtasks/" + sub.data.id, {
        done: true,
      })
    ).data.done,
    true
  )
  assert.equal(
    (
      await call(
        owner,
        "PATCH",
        ws + "/tasks/" + b.data.id + "/subtasks/" + sub.data.id,
        { done: false }
      )
    ).status,
    404
  )
  assert.equal(
    (await call(owner, "DELETE", t1 + "/subtasks/" + sub.data.id)).status,
    204
  )
  await call(owner, "POST", t1 + "/move", { stage: "Done" })
  const notes = (await call(viewer, "GET", ws + "/notifications")).data
  assert.equal(notes.items[0].action, "completed")
  assert.equal(
    (await call(owner, "GET", ws + "/notifications")).data.total,
    0,
    "own activity excluded"
  )
  assert.equal(
    (
      await call(viewer, "PATCH", ws + "/notifications/" + notes.items[0].id, {
        read: true,
      })
    ).data.read,
    true
  )
  assert.equal(
    (await call(viewer, "POST", ws + "/notifications/read-all")).status,
    204
  )
  assert.ok(
    (await call(viewer, "GET", ws + "/notifications")).data.items.every(
      (n) => n.read
    )
  )
  const ok = async (who, method, path, body, status = 200) => {
    const r = await call(who, method, path, body)
    assert.equal(
      r.status,
      status,
      method + " " + path + " " + JSON.stringify(r.data)
    )
    return r.data
  }
  const pid = project.data.id
  const doc = await ok(
    owner,
    "POST",
    ws + "/documents",
    { title: "Notes", projectId: pid },
    201
  )
  await ok(viewer, "POST", ws + "/documents", { title: "x" }, 403)
  await ok(owner, "PATCH", ws + "/documents/" + doc.id, {
    version: 1,
    body: "hello",
  })
  await ok(
    owner,
    "PATCH",
    ws + "/documents/" + doc.id,
    { version: 1, body: "stale" },
    409
  )
  assert.equal(
    (await ok(viewer, "GET", ws + "/documents?query=hello")).total,
    1
  )
  await ok(
    outsider,
    "POST",
    otherWs + "/documents",
    { title: "x", projectId: pid },
    400
  )
  await ok(
    outsider,
    "PATCH",
    otherWs + "/documents/" + doc.id,
    { version: 2 },
    404
  )
  await ok(outsider, "DELETE", otherWs + "/documents/" + doc.id, undefined, 404)
  const entry = await ok(
    owner,
    "POST",
    ws + "/time-entries",
    { taskId: a.data.id, day: "2026-12-18", minutes: 30 },
    201
  )
  await ok(
    owner,
    "POST",
    ws + "/time-entries",
    { taskId: a.data.id, day: "2026-12-18", minutes: 0 },
    400
  )
  await ok(viewer, "DELETE", ws + "/time-entries/" + entry.id, undefined, 403)
  await ok(owner, "POST", ws + "/timer", { taskId: a.data.id }, 201)
  await ok(owner, "POST", ws + "/timer", { taskId: a.data.id }, 409)
  assert.equal((await ok(owner, "GET", ws + "/timer")).timer.taskId, a.data.id)
  assert.equal((await ok(viewer, "GET", ws + "/timer")).timer, null)
  assert.equal(
    (await ok(owner, "POST", ws + "/timer/stop", { day: "2026-12-18" }, 201))
      .minutes,
    1
  )
  await ok(owner, "POST", ws + "/timer/stop", {}, 404)

  {
    // A timer in another workspace is named, so the person can find it.
    assert.deepEqual((await call(null, "GET", "/api/v1/features")).data, {
      email: false,
    })
    const bad = await call(
      owner,
      "GET",
      "/api/auth/organization/get-invitation?id=invalid-id"
    )
    assert.equal(bad.status, 400)
    const second = await call(owner, "POST", "/api/auth/organization/create", {
      name: "Second",
      slug: "second-" + run,
    })
    const elsewhere = "/api/v1/workspaces/" + second.data.id
    const project = await ok(
      owner,
      "POST",
      elsewhere + "/projects",
      { name: "P" },
      201
    )
    const task = await ok(
      owner,
      "POST",
      elsewhere + "/tasks",
      {
        title: "T",
        projectId: project.id,
        assigneeId: owner.id,
        due: "2026-12-31",
      },
      201
    )
    await ok(owner, "POST", ws + "/timer", { taskId: a.data.id }, 201)
    const refused = await ok(
      owner,
      "POST",
      elsewhere + "/timer",
      { taskId: task.id },
      409
    )
    assert.match(refused.message, /workspace "Acme"/)
    await ok(owner, "DELETE", ws + "/timer", undefined, 204)
  }
  const issue = await ok(
    owner,
    "POST",
    ws + "/issues",
    { title: "Bug", assigneeId: owner.id, taskId: a.data.id },
    201
  )
  await ok(
    owner,
    "POST",
    ws + "/issues",
    { title: "Bug", assigneeId: outsider.id },
    400
  )
  await ok(owner, "PATCH", ws + "/issues/" + issue.id, {
    version: 1,
    status: "Resolved",
  })
  assert.equal(
    (await ok(viewer, "GET", ws + "/issues?status=Resolved")).total,
    1
  )
  const test = await ok(
    owner,
    "POST",
    ws + "/test-cases",
    { title: "Login" },
    201
  )
  assert.equal(
    (
      await ok(owner, "PATCH", ws + "/test-cases/" + test.id, {
        result: "Failed",
      })
    ).result,
    "Failed"
  )
  await ok(owner, "DELETE", ws + "/test-cases/" + test.id, undefined, 204)
  const report = await ok(
    viewer,
    "GET",
    ws + "/reports/summary?today=2027-02-01"
  )
  assert.deepEqual(
    [report.total, report.completed, report.overdue, report.minutes],
    [2, 1, 1, 31]
  )
  const empty = await ok(
    owner,
    "POST",
    ws + "/projects",
    { name: "Empty" },
    201
  )
  await ok(
    owner,
    "POST",
    ws + "/documents",
    { title: "Linked", projectId: empty.id },
    201
  )
  await ok(owner, "DELETE", ws + "/projects/" + empty.id, undefined, 409)

  // A project's own lists: managers add them, and only its cards can use them.
  const board = await call(owner, "POST", ws + "/projects", { name: "Lists" })
  const lists = ws + "/projects/" + board.data.id + "/lists"
  assert.equal((await call(viewer, "POST", lists, { name: "QA" })).status, 403)
  assert.equal((await call(owner, "POST", lists, { name: "done" })).status, 409)
  const listed = await call(owner, "POST", lists, { name: "Blocked" })
  assert.equal(listed.status, 201, JSON.stringify(listed.data))
  assert.deepEqual(listed.data.lists, ["Blocked"])
  assert.equal(
    (await call(owner, "POST", lists, { name: "blocked" })).status,
    409
  )
  const card = {
    title: "Waiting",
    projectId: board.data.id,
    assigneeId: owner.id,
    due: "2027-01-10",
  }
  const placed = await call(owner, "POST", ws + "/tasks", {
    ...card,
    stage: "Blocked",
  })
  assert.equal(placed.status, 201, JSON.stringify(placed.data))
  assert.equal(
    (await call(owner, "POST", ws + "/tasks", { ...card, stage: "Nope" }))
      .status,
    400
  )
  const move = ws + "/tasks/" + placed.data.id + "/move"
  assert.equal((await call(owner, "POST", move, { stage: "Nope" })).status, 400)
  assert.equal((await call(owner, "POST", move, { stage: "Done" })).status, 200)

  // Renaming or deleting a list moves its cards, so none are lost.
  {
    const made = await call(owner, "POST", ws + "/projects", { name: "Moves" })
    const url = ws + "/projects/" + made.data.id + "/lists"
    const first = await call(owner, "POST", url, { name: "QA" })
    assert.equal(first.data.listOwners.QA, owner.id)
    const item = await call(owner, "POST", ws + "/tasks", {
      title: "Listed",
      projectId: made.data.id,
      assigneeId: owner.id,
      due: "2027-01-10",
      stage: "QA",
    })
    assert.equal(item.status, 201, JSON.stringify(item.data))
    const names = { name: "QA", newName: "Testing" }
    assert.equal((await call(viewer, "PATCH", url, names)).status, 403)
    const renamed = await call(owner, "PATCH", url, names)
    assert.deepEqual(renamed.data.listOwners, { Testing: owner.id })
    const path = ws + "/tasks/" + item.data.id
    assert.equal((await call(owner, "GET", path)).data.stage, "Testing")
    const gone = await call(owner, "POST", url + "/delete", { name: "Testing" })
    assert.deepEqual(gone.data.lists, [])
    assert.equal((await call(owner, "GET", path)).data.stage, "To do")
  }

  // Owners see anyone's performance; others only their own.
  {
    const url = ws + "/performance/" + owner.id
    const query = "?today=2027-01-20&offset=0"
    assert.equal((await call(viewer, "GET", url + query)).status, 403)
    assert.equal((await call(owner, "GET", url)).status, 400)
    const report = await call(owner, "GET", url + query)
    assert.equal(report.status, 200, JSON.stringify(report.data))
    assert.ok(report.data.completed.includes(placed.data.id))
    // Finished before its due date.
    assert.ok(!report.data.late.includes(placed.data.id))

    // A date the app filled in is not held against anyone.
    const auto = await call(owner, "POST", ws + "/tasks", {
      title: "No date picked",
      projectId: card.projectId,
      assigneeId: owner.id,
      due: "2020-01-01",
      dueDefaulted: true,
      stage: "Done",
    })
    assert.equal(auto.status, 201, JSON.stringify(auto.data))
    const again = await call(owner, "GET", url + query)
    assert.ok(again.data.undated.includes(auto.data.id))
    assert.ok(!again.data.late.includes(auto.data.id))
  }
})

test("repeated sign-ins are limited even with a forged address", async () => {
  const codes = []
  for (let i = 0; i < 6; i++) {
    const res = await fetch(base + "/api/auth/sign-in/email", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: APP,
        "x-forwarded-for": "203.0.113." + i,
        "x-trueteams-client-ip": "203.0.113." + i,
      },
      body: JSON.stringify({
        email: address("owner"),
        password: "wrong-password",
      }),
    })
    codes.push(res.status)
  }
  assert.ok(codes.includes(429), codes.join(","))
})

test("oversized auth bodies and missing routes are refused safely", async () => {
  const large = await call(null, "POST", "/api/auth/sign-up/email", {
    name: "x".repeat(40000),
  })
  assert.equal(large.status, 413)
  const missing = await call(null, "GET", "/nope")
  assert.equal(missing.status, 404)
  assert.ok(missing.data.requestId)
})

test("shutdown waits for queued jobs", async () => {
  let finished = false
  jobs.add(
    "slow",
    () =>
      new Promise((done) =>
        setTimeout(() => {
          finished = true
          done()
        }, 50)
      )
  )
  await app.close()
  app = undefined
  assert.equal(finished, true)
})
