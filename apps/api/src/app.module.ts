import { Module, type DynamicModule } from "@nestjs/common"
import type { Auth } from "./auth/auth.js"
import { AUTH, CONFIG, WorkspaceGuard } from "./common/guards.js"
import type { Config } from "./config.js"
import type { Database } from "./database/client.js"
import type { JobQueue } from "./jobs/queue.js"
import { FeaturesController, HealthController } from "./health.controller.js"
import { WORK_REPOSITORY, type WorkRepository } from "./work/repository.js"
import { CollaborationController } from "./work/collaboration.controller.js"
import { RecordsController } from "./records/records.controller.js"
import { RecordsService } from "./records/records.service.js"
import {
  RECORDS_REPOSITORY,
  type RecordsRepository,
} from "./records/repository.js"
import { SnapshotController } from "./snapshot.controller.js"
import { WorkController } from "./work/work.controller.js"
import { WorkService } from "./work/work.service.js"

@Module({})
export class AppModule {
  static register(
    config: Config,
    auth: Auth,
    repository: WorkRepository,
    records: RecordsRepository,
    jobs: JobQueue,
    database?: Database
  ): DynamicModule {
    return {
      module: AppModule,
      controllers: [
        HealthController,
        FeaturesController,
        WorkController,
        CollaborationController,
        RecordsController,
        SnapshotController,
      ],
      providers: [
        { provide: CONFIG, useValue: config },
        { provide: AUTH, useValue: auth },
        { provide: WORK_REPOSITORY, useValue: repository },
        { provide: RECORDS_REPOSITORY, useValue: records },
        {
          provide: "JOB_SHUTDOWN",
          useValue: {
            onApplicationShutdown: async () => {
              await jobs.drain(10_000)
              await database?.$disconnect()
            },
          },
        },
        WorkService,
        RecordsService,
        WorkspaceGuard,
      ],
    }
  }
}
