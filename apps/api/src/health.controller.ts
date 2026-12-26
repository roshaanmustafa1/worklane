import { Controller, Get, Inject } from "@nestjs/common"
import type { HealthResponse } from "@trueteams/api-contracts"
import { CONFIG } from "./common/guards.js"
import type { Config } from "./config.js"

@Controller("health")
export class HealthController {
  @Get()
  getHealth(): HealthResponse {
    return { status: "ok" }
  }
}

/** What this server can do, for screens shown before sign-in. */
@Controller("api/v1/features")
export class FeaturesController {
  constructor(@Inject(CONFIG) private readonly config: Config) {}

  @Get()
  getFeatures() {
    return { email: Boolean(this.config.smtp) }
  }
}
