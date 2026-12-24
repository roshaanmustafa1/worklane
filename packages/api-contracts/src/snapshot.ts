import type {
  DocumentRecord,
  IssueRecord,
  TestRecord,
  TimeRecord,
  TimerRecord,
} from "./records.js"
import type {
  CommentRecord,
  NotificationRecord,
  ProjectRecord,
  SubtaskRecord,
  TaskAttachmentRecord,
  TaskRecord,
  WorkspaceRole,
} from "./work.js"

/** Everything the dashboard shows for one workspace, in one response. */
export type WorkspaceSnapshot = {
  viewerId: string
  members: {
    userId: string
    name: string
    role: WorkspaceRole
    image?: string | null
  }[]
  projects: ProjectRecord[]
  tasks: TaskRecord[]
  subtasks: SubtaskRecord[]
  comments: CommentRecord[]
  attachments: TaskAttachmentRecord[]
  /** Newest first, including the viewer's own. */
  activity: NotificationRecord[]
  documents: DocumentRecord[]
  time: TimeRecord[]
  issues: IssueRecord[]
  tests: TestRecord[]
  /** The viewer's running timer in this workspace. */
  timer: TimerRecord | null
}
