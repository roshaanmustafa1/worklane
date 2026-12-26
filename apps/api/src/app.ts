import { NestFactory } from "@nestjs/core"
import type { NestExpressApplication } from "@nestjs/platform-express"
import { toNodeHandler } from "better-auth/node"
import { AppModule } from "./app.module.js"
import { createAuth } from "./auth/auth.js"
import {
  ApiExceptionFilter,
  limitAuthBody,
  limitBody,
  requestContext,
} from "./common/http.js"
import type { Config } from "./config.js"
import { connectDatabase } from "./database/client.js"
import { PrismaRecordsRepository } from "./records/prisma.repository.js"
import { PrismaWorkRepository } from "./work/prisma.repository.js"
import { createJobQueue, type JobQueue } from "./jobs/queue.js"
import { createMailer, type Mailer } from "./mail/mailer.js"
import { MemoryRecordsRepository } from "./records/memory.repository.js"
import { MemoryWorkRepository } from "./work/memory.repository.js"

export async function createApp(
  config: Config,
  {
    jobs = createJobQueue(),
    mailer = createMailer(config.smtp, jobs),
  }: {
    jobs?: JobQueue
    mailer?: Mailer
  } = {}
): Promise<NestExpressApplication> {
  // Memory storage would silently lose customer data.
  if (config.production && !config.databaseUrl)
    throw new Error("Production needs DATABASE_URL.")
  const database = config.databaseUrl
    ? await connectDatabase(config.databaseUrl)
    : undefined
  const memory = new MemoryRecordsRepository()
  const records = database ? new PrismaRecordsRepository(database) : memory
  const repository = database
    ? new PrismaWorkRepository(database)
    : new MemoryWorkRepository(memory)
  const auth = createAuth(
    config,
    mailer,
    async (id) => {
      await repository.purge(id)
      await records.purge(id)
    },
    database
  )
  const app = await NestFactory.create<NestExpressApplication>(
    AppModule.register(config, auth, repository, records, jobs, database),
    // Better Auth must read its own request body.
    { bodyParser: false, logger: ["error", "warn"] }
  )
  // Without a configured proxy, forwarded addresses are the client's claim.
  app.set("trust proxy", config.trustProxy)
  app.disable("x-powered-by")
  app.enableShutdownHooks()
  app.use(requestContext)
  app.enableCors({ origin: config.appUrl, credentials: true })
  app
    .getHttpAdapter()
    .getInstance()
    .all("/api/auth/*splat", limitAuthBody, toNodeHandler(auth))
  // Only sending a message may carry a file; everything else stays small.
  app.use(limitBody)
  app.useBodyParser("json", { limit: "3mb" })
  app.useGlobalFilters(new ApiExceptionFilter())
  return app
}
