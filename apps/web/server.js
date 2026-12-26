/* eslint-disable @typescript-eslint/no-require-imports -- Passenger loads this as CommonJS */
// Production entry for shared cPanel/WHM hosting (Passenger startup file).
// The account is capped at 100 processes/threads (NPROC) and Node's default
// libuv threadpool is 4 threads per process, so cap it at 2 before Next.js
// loads. An explicit UV_THREADPOOL_SIZE in the environment still wins.
process.env.UV_THREADPOOL_SIZE ??= "2"
process.env.NODE_ENV ??= "production"

const { createServer } = require("node:http")
const next = require("next")

const port = Number(process.env.PORT || 3000)
const hostname = process.env.HOSTNAME || "0.0.0.0"
const app = next({ dev: false, hostname, port })
const handle = app.getRequestHandler()

app.prepare().then(() => {
  createServer((req, res) => handle(req, res)).listen(port, hostname, () => {
    console.log(`web listening on ${hostname}:${port}`)
  })
})
