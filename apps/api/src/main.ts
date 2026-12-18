import "dotenv/config"
import { NestFactory } from "@nestjs/core"
import { AppModule } from "./app.module.js"

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule)
  const host = process.env.API_HOST ?? "127.0.0.1"
  const port = Number(process.env.API_PORT ?? 4000)

  await app.listen(port, host)
}

void bootstrap()
