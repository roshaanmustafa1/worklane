// Sample data for local development, created through the API so that every
// rule the app enforces also applies here.
//   SEED_PASSWORD='choose one' pnpm --filter @trueteams/api seed
import "dotenv/config"
import { createApp } from "../dist/app.js"
import { loadConfig } from "../dist/config.js"

const LOCAL = ["localhost", "127.0.0.1", "[::1]"]
const config = loadConfig()
const password = process.env.SEED_PASSWORD ?? ""

function refuse(reason) {
  console.error("Seed not run: " + reason)
  process.exit(1)
}
if (config.production) refuse("NODE_ENV is production.")
if (!config.databaseUrl) refuse("DATABASE_URL is not set.")
if (!LOCAL.includes(new URL(config.databaseUrl).hostname))
  refuse("DATABASE_URL does not point at this computer.")
if (password.length < 10) refuse("set SEED_PASSWORD to at least 10 characters.")
// Sample addresses cannot receive mail, so nobody is asked to confirm one.
delete config.smtp

const app = await createApp(config, { mailer: { send: () => {} } })
await app.listen(0, "127.0.0.1")
const base = "http://127.0.0.1:" + app.getHttpServer().address().port

async function call(who, method, path, body) {
  const res = await fetch(base + path, {
    method,
    headers: {
      origin: config.appUrl,
      ...(body ? { "content-type": "application/json" } : {}),
      ...(who ? { cookie: who.cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => null)
  return { status: res.status, data, cookies: res.headers.getSetCookie() }
}
async function ok(who, method, path, body) {
  const res = await call(who, method, path, body)
  if (res.status >= 300)
    throw new Error(
      method + " " + path + ": " + res.status + " " + res.data?.message
    )
  return res.data
}
async function account(path, body) {
  const res = await call(null, "POST", "/api/auth/" + path, body)
  if (res.status !== 200) return null
  return {
    id: res.data.user.id,
    cookie: res.cookies.map((c) => c.split(";")[0]).join("; "),
  }
}
const day = (offset) =>
  new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10)

async function seed() {
  const people = {}
  for (const [role, name] of [
    ["owner", "Sample Owner"],
    ["member", "Sample Member"],
    ["viewer", "Sample Viewer"],
  ]) {
    const email = "sample." + role + "@example.com"
    const person =
      (await account("sign-up/email", { name, email, password })) ??
      (await account("sign-in/email", { email, password }))
    if (!person)
      throw new Error(
        email + " already exists with a different password, or try again later."
      )
    people[role] = { ...person, email }
  }
  const { owner, member, viewer } = people

  const mine = await ok(owner, "GET", "/api/auth/organization/list")
  if (mine.some((w) => w.name === "Sample workspace"))
    return console.log("Sample data already exists; nothing was changed.")

  const org = await ok(owner, "POST", "/api/auth/organization/create", {
    name: "Sample workspace",
    slug: "sample-" + Date.now().toString(36),
  })
  for (const [role, person] of [
    ["member", member],
    ["viewer", viewer],
  ]) {
    const invitation = await ok(
      owner,
      "POST",
      "/api/auth/organization/invite-member",
      { email: person.email, role, organizationId: org.id }
    )
    await ok(person, "POST", "/api/auth/organization/accept-invitation", {
      invitationId: invitation.id,
    })
  }

  const ws = "/api/v1/workspaces/" + org.id
  const project = (name, accent) =>
    ok(owner, "POST", ws + "/projects", { name, accent })
  const website = await project("Website redesign", "info")
  const mobile = await project("Mobile launch", "success")
  const tasks = []
  for (const [title, in_, person, due, stage, priority] of [
    ["Collect requirements", website, owner, -3, "Done", "Medium"],
    ["Design the home page", website, member, 2, "In progress", "High"],
    ["Write the page copy", website, member, -1, "To do", "Medium"],
    ["Review accessibility", website, owner, 9, "To do", "Low"],
    ["Plan the release", mobile, owner, 5, "In review", "High"],
    ["Prepare store listing", mobile, member, 14, "To do", "Medium"],
  ])
    tasks.push(
      await ok(owner, "POST", ws + "/tasks", {
        title,
        projectId: in_.id,
        assigneeId: person.id,
        due: day(due),
        stage,
        priority,
      })
    )
  const [, design] = tasks
  await ok(member, "POST", ws + "/tasks/" + design.id + "/comments", {
    text: "First layout is ready for feedback.",
  })
  await ok(owner, "POST", ws + "/tasks/" + design.id + "/subtasks", {
    title: "Agree the navigation",
  })
  await ok(owner, "POST", ws + "/documents", {
    title: "Project brief",
    body: "Goals, audience and scope of the redesign.",
    projectId: website.id,
  })
  await ok(owner, "POST", ws + "/issues", {
    title: "Menu overlaps the logo on small screens",
    assigneeId: member.id,
    projectId: website.id,
  })
  await ok(owner, "POST", ws + "/test-cases", {
    title: "Sign in with a valid account",
    steps: "Open the sign-in page, enter the details, submit.",
    projectId: website.id,
  })
  await ok(member, "POST", ws + "/time-entries", {
    taskId: design.id,
    day: day(0),
    minutes: 90,
  })
  console.log(
    "Sample data created. Sign in as " +
      owner.email +
      " (also sample.member@ and sample.viewer@) with your SEED_PASSWORD."
  )
}

try {
  await seed()
} catch (error) {
  console.error("Seed failed: " + error.message)
  process.exitCode = 1
} finally {
  await app.close()
}
