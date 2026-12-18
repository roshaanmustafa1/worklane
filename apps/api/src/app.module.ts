import { Module, type DynamicModule } from "@nestjs/common"
import type { Auth } from "./auth/auth.js"
import { AUTH, CONFIG, WorkspaceGuard } from "./common/guards.js"
import type { Config } from "./config.js"
import { HealthController } from "./health.controller.js"
import { WORK_REPOSITORY, type WorkRepository } from "./work/repository.js"
import { WorkController } from "./work/work.controller.js"
import { WorkService } from "./work/work.service.js"

@Module({})
export class AppModule {
  static register(
    config: Config,
    auth: Auth,
    repository: WorkRepository
  ): DynamicModule {
    return {
      module: AppModule,
      controllers: [HealthController, WorkController],
      providers: [
        { provide: CONFIG, useValue: config },
        { provide: AUTH, useValue: auth },
        { provide: WORK_REPOSITORY, useValue: repository },
        WorkService,
        WorkspaceGuard,
      ],
    }
  }
}
