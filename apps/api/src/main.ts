import "./threadpool.js"
import "dotenv/config"
import { createApp } from "./app.js"
import { log } from "./common/log.js"
import { loadConfig } from "./config.js"

async function bootstrap(): Promise<void> {
  const config = loadConfig()
  const app = await createApp(config)
  await app.listen(config.port, config.host)
  log("info", "api listening", { port: config.port })
}

bootstrap().catch((error: unknown) => {
  // Configuration errors name the setting, never its value.
  log("error", "api failed to start", {
    reason: error instanceof Error ? error.message.slice(0, 500) : "unknown",
  })
  process.exit(1)
})
