import { createContext, useContext } from "react"
import type { Chat } from "../messages/data"
import type { Dashboard, Change, Workspace } from "./model"
/** The task board and the pages on the tabs above it, which run edge to edge. */
export function isWide(view: View) {
  return (
    typeof view === "object" ||
    [
      "Kanban board",
      "Task list",
      "Documents",
      "Time",
      "Calendar",
      "Deadlines",
    ].includes(view)
  )
}
export type Panel =
  | "search"
  | "notifications"
  | "profile"
  | "add"
  | "customize"
  | { id: string; edit?: boolean | undefined }
  | null
export type View =
  | "Overview"
  | "Kanban board"
  | "Task list"
  | "Calendar"
  | "Timeline"
  | "Notifications"
  | "Documents"
  | "Time"
  | "Reports"
  | "QA"
  | "Team"
  | "Activity"
  | "Deadlines"
  | "Projects"
  | "Settings"
  | { project: string }
type WorkspaceState = {
  data: Dashboard
  workspaces: Workspace[]
  switchTo: (id: string) => void
  /** Each resolves to null on success, or to a message to show inline. */
  createWorkspace: (name: string) => Promise<string | null>
  renameWorkspace: (name: string) => Promise<string | null>
  deleteWorkspace: () => Promise<string | null>
  /**
   * Resolves to null on success, or to an error message. Pass inline when the
   * caller shows that message itself; otherwise a toast is shown.
   */
  save: (change: Change, inline?: boolean) => Promise<string | null>
  view: View
  navigate: (view: View) => void
  panel: Panel
  open: (panel: Panel) => void
  /** The chat window: a conversation, the recipient picker, or closed. */
  chat: Chat | "new" | undefined
  openChat: (chat: Chat | "new" | undefined) => void
  /** Whether the messaging list in the corner is open. */
  dock: boolean
  setDock: (open: boolean) => void
}
export const WorkspaceContext = createContext<WorkspaceState | null>(null)
export function useWorkspace() {
  const state = useContext(WorkspaceContext)
  if (!state) throw new Error("Missing workspace context")
  return state
}
