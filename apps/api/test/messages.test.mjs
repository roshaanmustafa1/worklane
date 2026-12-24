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

test("team messages are shared, direct messages are private", async () => {
  // Three accounts: the sign-up limit allows no more in one window.
  const [lead, ana, ben] = await Promise.all(["lead", "ana", "ben"].map(signUp))
  const org = await call(lead, "POST", "/api/auth/organization/create", {
    name: "Chat",
    slug: "chat-" + run,
  })
  assert.equal(org.status, 200, JSON.stringify(org.data))
  for (const person of [ana, ben]) {
    const invite = await call(
      lead,
      "POST",
      "/api/auth/organization/invite-member",
      { email: person.email, role: "member", organizationId: org.data.id }
    )
    const accepted = await call(
      person,
      "POST",
      "/api/auth/organization/accept-invitation",
      { invitationId: invite.data.id }
    )
    assert.equal(accepted.status, 200, JSON.stringify(accepted.data))
  }
  const messages = "/api/v1/workspaces/" + org.data.id + "/messages"
  const send = (who, body) => call(who, "POST", messages, body)
  const read = async (who, partner) => {
    const res = await call(
      who,
      "GET",
      messages + (partner ? "?with=" + partner.id : "")
    )
    assert.equal(res.status, 200, JSON.stringify(res.data))
    return res.data.map((m) => m.text)
  }

  assert.equal((await send(lead, { text: "Hello team" })).status, 201)
  assert.equal((await send(lead, { to: ana.id, text: "Hi Ana" })).status, 201)
  assert.equal((await send(ana, { to: lead.id, text: "Hi" })).status, 201)

  assert.deepEqual(await read(ben), ["Hello team"])
  assert.deepEqual(await read(ana, lead), ["Hi Ana", "Hi"])
  assert.deepEqual(await read(lead, ana), ["Hi Ana", "Hi"])
  // A third member sees nothing of it, whoever they ask about.
  assert.deepEqual(await read(ben, lead), [])
  assert.deepEqual(await read(ben, ana), [])

  assert.equal((await send(lead, { to: lead.id, text: "me" })).status, 400)
  const nobody = "00000000-0000-4000-8000-000000000000"
  assert.equal((await send(lead, { to: nobody, text: "x" })).status, 400)
  assert.equal((await send(lead, { text: "   " })).status, 400)
  assert.equal((await call(null, "GET", messages)).status, 401)

  // A project has its own channel, apart from the team's.
  const project = await call(
    lead,
    "POST",
    "/api/v1/workspaces/" + org.data.id + "/projects",
    { name: "Site" }
  )
  const projectId = project.data.id
  assert.equal((await send(ana, { projectId, text: "Ship it" })).status, 201)
  const channel = await call(ben, "GET", messages + "?project=" + projectId)
  assert.deepEqual(
    channel.data.map((m) => m.text),
    ["Ship it"]
  )
  assert.deepEqual(await read(ben), ["Hello team"])
  // The chat list shows each visible conversation's newest message.
  const recent = async (who) =>
    (await call(who, "GET", messages + "/recent")).data.map((m) => m.text)
  assert.deepEqual((await recent(ben)).sort(), ["Hello team", "Ship it"])
  assert.deepEqual((await recent(ana)).sort(), ["Hello team", "Hi", "Ship it"])
  assert.equal((await send(ana, { projectId: nobody, text: "x" })).status, 404)
  assert.equal(
    (await send(ana, { projectId, to: ben.id, text: "x" })).status,
    400
  )

  // A file travels with its message and stays as private as the chat.
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2]).toString("base64")
  const sent = await send(lead, {
    to: ana.id,
    attachment: { name: "a.png", data: png },
  })
  assert.equal(sent.status, 201, JSON.stringify(sent.data))
  assert.deepEqual(sent.data.attachment, {
    name: "a.png",
    type: "image/png",
    size: 6,
  })
  const file = messages + "/" + sent.data.id + "/attachment"
  assert.equal((await call(ana, "GET", file)).status, 200)
  assert.equal((await call(ben, "GET", file)).status, 404)
  assert.equal((await call(null, "GET", file)).status, 401)
  // Presence, typing and how far a private chat has been read.
  const status = (who, body) => call(who, "POST", messages + "/status", body)
  const readAt = sent.data.createdAt
  await status(ana, { chat: { to: lead.id }, typing: true, readAt })
  const seen = await status(lead, { chat: { to: ana.id } })
  assert.equal(seen.status, 200, JSON.stringify(seen.data))
  assert.equal(seen.data.presence[ana.id].online, true)
  assert.equal(seen.data.presence[ben.id], undefined)
  assert.deepEqual(seen.data.typing, [ana.id])
  assert.equal(seen.data.readAt, readAt)
  // Ana's chat with lead shows a third member nothing.
  const other = await status(ben, { chat: { to: ana.id } })
  assert.deepEqual(other.data.typing, [])
  assert.equal(other.data.readAt, null)
  // Only a message may carry a large body.
  const large = "x".repeat(300 * 1024)
  assert.equal(
    (
      await call(
        lead,
        "POST",
        "/api/v1/workspaces/" + org.data.id + "/projects",
        {
          name: large,
        }
      )
    ).status,
    413
  )

  // A fTask keeps fFiles that only its workspace can read.
  const fRoot = "/api/v1/workspaces/" + org.data.id
  const fProject = await call(lead, "POST", fRoot + "/projects", { name: "P" })
  const fTask = await call(lead, "POST", fRoot + "/tasks", {
    title: "T",
    projectId: fProject.data.id,
    assigneeId: lead.id,
    due: "2030-01-01",
  })
  assert.equal(fTask.status, 201, JSON.stringify(fTask.data))
  const fFiles = fRoot + "/tasks/" + fTask.data.id + "/attachments"
  const fBody = Buffer.from("hello").toString("base64")
  const fAdded = await call(lead, "POST", fFiles, {
    name: "a.txt",
    data: fBody,
  })
  assert.equal(fAdded.status, 201, JSON.stringify(fAdded.data))
  const fSnapshot = await call(lead, "GET", fRoot + "/snapshot")
  assert.equal(fSnapshot.data.attachments[0].name, "a.txt")
  assert.equal(
    (await call(lead, "GET", fFiles + "/" + fAdded.data.id)).data,
    "hello"
  )
  assert.equal(
    (await call(null, "GET", fFiles + "/" + fAdded.data.id)).status,
    401
  )
  assert.equal(
    (await call(lead, "DELETE", fFiles + "/" + fAdded.data.id)).status,
    204
  )
})
