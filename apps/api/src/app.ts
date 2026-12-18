import { NestFactory } from "@nestjs/core"
import type { NestExpressApplication } from "@nestjs/platform-express"
import { toNodeHandler } from "better-auth/node"
import { AppModule } from "./app.module.js"
import { createAuth } from "./auth/auth.js"
import { ApiExceptionFilter, requestContext } from "./common/http.js"
import type { Config } from "./config.js"
import { createMailer, type Mailer } from "./mail/mailer.js"
import { MemoryWorkRepository } from "./work/memory.repository.js"

export async function createApp(
  config: Config,
  mailer: Mailer = createMailer(config.smtp)
): Promise<NestExpressApplication> {
  // Memory storage would silently lose customer data.
  if (config.production)
    throw new Error("Production needs database storage (Category 11).")
  const repository = new MemoryWorkRepository()
  const auth = createAuth(config, mailer, (id) => repository.purge(id))
  const app = await NestFactory.create<NestExpressApplication>(
    AppModule.register(config, auth, repository),
    // Better Auth must read its own request body.
    { bodyParser: false, logger: ["error", "warn"] }
  )
  app.use(requestContext)
  app.enableCors({ origin: config.appUrl, credentials: true })
  app
    .getHttpAdapter()
    .getInstance()
    .all("/api/auth/*splat", toNodeHandler(auth))
  app.useBodyParser("json", { limit: "256kb" })
  app.useGlobalFilters(new ApiExceptionFilter())
  return app
}
