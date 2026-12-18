import { boardDefaults } from "./task-fields"
import { emptyModules } from "../modules"
import {
  localDay,
  type Workspace,
  type Dashboard,
  type Project,
  type Task,
} from "../model"
export const seedWorkspaces = [
  { id: "studio", name: "Studio North" },
  { id: "orbit", name: "Orbit Labs" },
]
const viewer = { id: "alex", name: "Alex Morgan", role: "Product lead" }
const team = [
  viewer,
  { id: "mia", name: "Mia Chen", role: "Designer" },
  { id: "sam", name: "Sam Patel", role: "Engineer" },
  { id: "ella", name: "Ella Adams", role: "Marketing" },
]
function seedProject(
  id: string,
  name: string,
  accent: Project["accent"]
): Project {
  return { id, name, accent, description: "", archived: false }
}
const studio: Project[] = [
  seedProject("site", "Website redesign", "success"),
  seedProject("mobile", "Mobile app", "info"),
  seedProject("launch", "Launch campaign", "warning"),
]
const orbit: Project[] = [
  seedProject("lab", "Research sprint", "info"),
  seedProject("guides", "Developer guides", "success"),
]
type Seed = [string, string, string, number, boolean?]
const studioTasks: Seed[] = [
  ["Review homepage wireframes", "site", "alex", 0],
  ["Finalize onboarding flow", "mobile", "alex", 0],
  ["Prepare launch brief", "launch", "alex", 1],
  ["QA responsive navigation", "site", "alex", 2],
  ["Update app store screenshots", "mobile", "alex", 4],
  ["Approve product photography", "launch", "alex", -1],
  ["Export the new icon set", "mobile", "mia", -2, true],
  ["Publish content outline", "site", "ella", -1, true],
  ["Polish pricing page", "site", "mia", 1],
  ["Test push notifications", "mobile", "sam", 3],
  ["Schedule email campaign", "launch", "ella", 5],
  ["Set up analytics", "site", "sam", -1, true],
  ["Confirm launch channels", "launch", "alex", -1, true],
  ["Audit landing page copy", "site", "alex", -2, true],
  ["Sync navigation states", "mobile", "sam", -1, true],
  ["Review splash screen", "mobile", "alex", -2, true],
  ["Prototype navigation", "site", "mia", -2, true],
  ["Implement contact form", "site", "sam", -1, true],
  ["Check accessibility labels", "site", "alex", 5],
]
const orbitTasks: Seed[] = [
  ["Interview design partners", "lab", "alex", 0],
  ["Review SDK examples", "guides", "alex", 2],
  ["Write research summary", "lab", "sam", 3],
  ["Test quick start", "guides", "sam", -1, true],
]
export function makeDemo(workspace: Workspace): Dashboard {
  if (!seedWorkspaces.some((w) => w.id === workspace.id))
    return {
      workspace,
      viewer,
      members: [viewer],
      projects: [],
      tasks: [],
      activity: [],
      hidden: [],
      ...emptyModules(),
    }
  const isStudio = workspace.id === "studio"
  const tasks: Task[] = (isStudio ? studioTasks : orbitTasks).map(
    ([title, project, owner, offset, done = false], i) => ({
      id: workspace.id + "-" + i,
      title,
      project,
      owner,
      due: localDay(offset),
      start: localDay(offset - (i % 5) - 1),
      done,
      description: "",
      subtasks: [],
      comments: [],
      ...boardDefaults(done, title, i),
    })
  )
  const activity = tasks
    .filter((task) => task.owner !== viewer.id)
    .slice(0, 5)
    .map((task, i) => ({
      id: task.id,
      actor: task.owner,
      action: task.done ? "completed" : "updated",
      task: task.id,
      time: Date.now() - (12 + i * 42) * 60000,
      read: i > 1,
    }))
  return {
    workspace,
    viewer,
    members: isStudio
      ? team
      : team.filter((m) => m.id === "alex" || m.id === "sam"),
    projects: isStudio ? studio : orbit,
    tasks,
    activity,
    hidden: [],
    ...emptyModules(),
  }
}
