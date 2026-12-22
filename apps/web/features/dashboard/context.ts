import { createContext, useContext } from "react"
import type { Chat } from "../messages/data"
import type { Dashboard, Change, Workspace } from "./model"
export type Panel =
  | "search"
  | "notifications"
  | "profile"
  | "add"
  | "customize"
  | { id: string }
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
  | "My tasks"
  | "Team"
  | "Activity"
  | "Deadlines"
  | "Projects"
  | "Settings"
  | "Messages"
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
  /** The conversation the Messages view shows. */
  chat: Chat
  openChat: (chat: Chat) => void
}
export const WorkspaceContext = createContext<WorkspaceState | null>(null)
export function useWorkspace() {
  const state = useContext(WorkspaceContext)
  if (!state) throw new Error("Missing workspace context")
  return state
}
