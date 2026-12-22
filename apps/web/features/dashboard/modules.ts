/** Types for the Category 08 modules. */
export const inviteRoles = ["Admin", "Member", "Viewer"] as const
/** The server enforces both; these only hide what it would refuse. */
export const canWrite = (role: string) => role !== "Viewer"
export const canManage = (role: string) => !["Member", "Viewer"].includes(role)
/** What a stored role is called on screen. */
export function roleName(role: string) {
  return role === "Member" ? "Team Member" : role
}
export const severities = ["Critical", "High", "Medium", "Low"] as const
export const issueStatuses = [
  "Open",
  "In progress",
  "Resolved",
  "Closed",
] as const
export const testResults = ["Not run", "Passed", "Failed"] as const
export const notificationKinds = ["comments", "completions", "updates"] as const

export type Invitation = {
  id: string
  email: string
  role: (typeof inviteRoles)[number]
  time: number
  expired?: boolean
}
export type DocumentFields = { title: string; body: string; project: string }
export type Note = DocumentFields & { id: string; updated: number }
export type TimeFields = {
  task: string
  day: string
  minutes: number
  note: string
}
export type TimeEntry = TimeFields & { id: string }
export type Timer = { task: string; started: number } | null
export type IssueFields = {
  title: string
  description: string
  severity: (typeof severities)[number]
  status: (typeof issueStatuses)[number]
  owner: string
  project: string
  task: string
}
export type Issue = IssueFields & { id: string; created: number }
export type TestFields = { title: string; steps: string; project: string }
export type TestCase = TestFields & {
  id: string
  result: (typeof testResults)[number]
}
export type Preferences = {
  displayName: string
  muted: (typeof notificationKinds)[number][]
}
export type ModuleData = {
  invitations: Invitation[]
  documents: Note[]
  timeEntries: TimeEntry[]
  timer: Timer
  issues: Issue[]
  testCases: TestCase[]
  preferences: Preferences
}
export const collections = [
  "invitations",
  "documents",
  "timeEntries",
  "issues",
  "testCases",
] as const
export type ModuleChange =
  | { type: "invite"; email: string; role: Invitation["role"] }
  | { type: "save-document"; id?: string; fields: DocumentFields }
  | { type: "save-time"; id?: string; fields: TimeFields }
  | { type: "save-issue"; id?: string; fields: IssueFields }
  | { type: "save-test"; id?: string; fields: TestFields }
  | { type: "test-result"; id: string; result: TestCase["result"] }
  | { type: "remove"; collection: (typeof collections)[number]; id: string }
  | { type: "start-timer"; task: string }
  | { type: "stop-timer" }
  | { type: "discard-timer" }
  | { type: "set-read"; id: string; read: boolean }
  | { type: "preferences"; preferences: Preferences }

export function emptyModules(): ModuleData {
  return {
    invitations: [],
    documents: [],
    timeEntries: [],
    timer: null,
    issues: [],
    testCases: [],
    preferences: { displayName: "", muted: [] },
  }
}
export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return hours ? hours + "h " + rest + "m" : rest + "m"
}
