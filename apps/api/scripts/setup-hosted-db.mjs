// One-time setup of an empty hosted PostgreSQL database (Neon): roles, schema
// permissions and migrations. Run it yourself from the repository root:
//
//   node apps/api/scripts/setup-hosted-db.mjs
//
// It asks for the database owner's connection string (input hidden), creates
// random role passwords and saves the new connection strings to
// apps/api/.env.staging, which Git ignores. Nothing secret is printed.
import { spawnSync } from "node:child_process"
import { randomBytes } from "node:crypto"
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"
import { createInterface } from "node:readline"
import { Writable } from "node:stream"
import { fileURLToPath } from "node:url"

const api = join(dirname(fileURLToPath(import.meta.url)), "..")
const sql = join(api, "../../infrastructure/database/sql")
const output = join(api, ".env.staging")
const require = createRequire(join(api, "package.json"))
const pg = createRequire(require.resolve("@prisma/adapter-pg"))("pg")

function fail(message) {
  console.error("FAILED: " + message)
  process.exit(1)
}

function askHidden(question) {
  process.stdout.write(question)
  const muted = new Writable({ write: (chunk, encoding, done) => done() })
  const input = createInterface({
    input: process.stdin,
    output: muted,
    terminal: true,
  })
  return new Promise((resolve) =>
    input.question("", (answer) => {
      input.close()
      process.stdout.write("\n")
      resolve(answer.trim())
    })
  )
}

/** The script file without psql comments, ready for the server. */
const script = (name) =>
  readFileSync(join(sql, name), "utf8").replace(/^\s*--.*$/gm, "")

if (existsSync(output))
  fail("apps/api/.env.staging already exists. This setup runs only once.")

let owner
try {
  owner = new URL(
    await askHidden("Paste the Neon connection string (hidden), then Enter: ")
  )
  if (!/^postgres(ql)?:$/.test(owner.protocol)) throw new Error()
} catch {
  fail("That is not a PostgreSQL connection string.")
}
// Migrations and role setup need a direct connection, not the pooler.
owner.hostname = owner.hostname.replace("-pooler.", ".")
owner.searchParams.set("sslmode", "verify-full")
const database = owner.pathname.slice(1)

const roles = ["owner", "app", "worker", "readonly"]
const passwords = Object.fromEntries(
  roles.map((role) => [role, randomBytes(24).toString("base64url")])
)
const connection = (role) => {
  const url = new URL(owner)
  url.username = "trueteams_" + role
  url.password = passwords[role]
  return url.toString()
}

const admin = new pg.Client({ connectionString: owner.toString() })
try {
  await admin.connect()
  const existing = await admin.query(
    "SELECT 1 FROM pg_roles WHERE rolname LIKE 'trueteams\\_%'"
  )
  if (existing.rowCount) throw new Error("TrueTeams roles already exist.")

  let rolesSql = script("00_roles.sql")
  for (const role of roles)
    rolesSql = rolesSql.replaceAll(
      `:'${role}_password'`,
      `'${passwords[role]}'`
    )

  // One transaction: a failure leaves the database as it was.
  await admin.query("BEGIN")
  await admin.query(rolesSql)
  // A non-superuser must be able to act as the new owner to hand over objects.
  await admin.query(
    "GRANT trueteams_owner TO CURRENT_USER WITH INHERIT TRUE, SET TRUE"
  )
  await admin.query(
    script("01_database_setup.sql").replaceAll(
      ':"dbname"',
      admin.escapeIdentifier(database)
    )
  )
  writeFileSync(
    output,
    [
      "# Staging database. Never commit or share this file.",
      "DATABASE_URL=" + connection("app"),
      "WORKER_DATABASE_URL=" + connection("worker"),
      "DIRECT_URL=" + connection("owner"),
      "",
    ].join("\n"),
    { flag: "wx" }
  )
  await admin.query("COMMIT")
  console.log("Roles and permissions: done")
} catch (error) {
  await admin.query("ROLLBACK").catch(() => {})
  await admin.end().catch(() => {})
  fail(
    error.message +
      (existsSync(output) ? " Delete apps/api/.env.staging and retry." : "")
  )
}
await admin.end()

const migrate = spawnSync(
  process.execPath,
  [require.resolve("prisma/build/index.js"), "migrate", "deploy"],
  {
    cwd: api,
    env: { ...process.env, DIRECT_URL: connection("owner") },
    stdio: "inherit",
  }
)
if (migrate.status !== 0) fail("Migrations did not finish. Tell Claude.")

const app = new pg.Client({ connectionString: connection("app") })
await app.connect()
const { rows } = await app.query(`
  SELECT
    (SELECT rolsuper OR rolbypassrls FROM pg_roles
      WHERE rolname = current_user) AS unsafe,
    count(*)::int AS tables,
    count(*) FILTER (WHERE relrowsecurity)::int AS isolated
  FROM pg_class
  WHERE relnamespace = 'public'::regnamespace AND relkind IN ('r', 'p')`)
await app.end()
console.log("App role can bypass isolation:", rows[0].unsafe ? "YES" : "no")
console.log(
  `Tables: ${rows[0].tables}, with row-level security: ${rows[0].isolated}`
)
console.log("DONE. Saved apps/api/.env.staging")
