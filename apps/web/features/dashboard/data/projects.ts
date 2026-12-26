import {
  accents,
  canChangeList,
  stages,
  type Dashboard,
  type Project,
  type ProjectChange,
  type ProjectFields,
  stagesOf,
} from "../model"
import { ValidationError } from "./errors"

export const NAME_LIMIT = 60
export const DESCRIPTION_LIMIT = 500
export const LIST_NAME_LIMIT = 40
const LIST_LIMIT = 12

function validate(
  data: Dashboard,
  fields: ProjectFields,
  id?: string
): ProjectFields {
  const name = fields.name.trim()
  const description = fields.description.trim()
  if (!name || name.length > NAME_LIMIT)
    throw new ValidationError(
      "Enter a project name of up to " + NAME_LIMIT + " characters."
    )
  if (
    data.projects.some(
      (p) => p.id !== id && p.name.toLowerCase() === name.toLowerCase()
    )
  )
    throw new ValidationError("A project with this name already exists.")
  if (description.length > DESCRIPTION_LIMIT)
    throw new ValidationError("The description is too long.")
  if (!accents.includes(fields.accent))
    throw new ValidationError("Choose a project color.")
  const members = fields.members && [...new Set(fields.members)]
  return {
    name,
    description,
    accent: fields.accent,
    ...(members && { members }),
  }
}

export function changeProject(
  data: Dashboard,
  change: ProjectChange
): Dashboard {
  if (change.type === "create-project") {
    const project: Project = {
      ...validate(data, change.fields),
      id: crypto.randomUUID(),
      archived: false,
    }
    return { ...data, projects: [...data.projects, project] }
  }
  const project = data.projects.find((p) => p.id === change.id)
  if (!project) throw new ValidationError("This project no longer exists.")
  if (change.type === "add-list") {
    const name = change.name.trim()
    if (!name || name.length > LIST_NAME_LIMIT)
      throw new ValidationError(
        "Enter a list name of up to " + LIST_NAME_LIMIT + " characters."
      )
    const taken = stagesOf(project)
    if (taken.some((list) => list.toLowerCase() === name.toLowerCase()))
      throw new ValidationError("This board already has that list.")
    const lists = project.lists ?? []
    if (lists.length >= LIST_LIMIT)
      throw new ValidationError(
        "A project can have up to " + LIST_LIMIT + " lists of its own."
      )
    return {
      ...data,
      projects: data.projects.map((p) =>
        p.id === project.id
          ? {
              ...p,
              lists: [...lists, name],
              listOwners: { ...p.listOwners, [name]: data.viewer.id },
            }
          : p
      ),
    }
  }
  if (change.type === "rename-list" || change.type === "delete-list") {
    const lists = project.lists ?? []
    if (!lists.includes(change.name))
      throw new ValidationError("This list no longer exists.")
    if (!canChangeList(data.viewer, project, change.name))
      throw new ValidationError(
        "Only the person who made this list, or the owner, can change it."
      )
    const newName =
      change.type === "rename-list" ? change.newName.trim() : undefined
    if (newName !== undefined) {
      if (!newName || newName.length > LIST_NAME_LIMIT)
        throw new ValidationError(
          "Enter a list name of up to " + LIST_NAME_LIMIT + " characters."
        )
      const taken = stagesOf(project).filter((list) => list !== change.name)
      if (taken.some((list) => list.toLowerCase() === newName.toLowerCase()))
        throw new ValidationError("This board already has that list.")
    }
    const listOwners = { ...project.listOwners }
    const creator = listOwners[change.name]
    delete listOwners[change.name]
    if (newName !== undefined && creator) listOwners[newName] = creator
    const next = {
      ...project,
      lists: lists.flatMap((list) =>
        list !== change.name ? [list] : newName === undefined ? [] : [newName]
      ),
      listOwners,
    }
    return {
      ...data,
      projects: data.projects.map((p) => (p.id === project.id ? next : p)),
      // Cards are kept: a deleted list's go back to the first column.
      tasks: data.tasks.map((t) =>
        t.project === project.id && t.stage === change.name
          ? { ...t, stage: newName ?? stages[0], done: false }
          : t
      ),
    }
  }
  if (change.type === "delete-project") {
    if (data.tasks.some((t) => t.project === project.id))
      throw new ValidationError(
        "Only a project without tasks can be deleted. Archive it instead."
      )
    const linked = [...data.documents, ...data.issues, ...data.testCases]
    if (linked.some((item) => item.project === project.id))
      throw new ValidationError(
        "Documents, issues or test cases still use this project. Move or delete them, or archive the project."
      )
    return {
      ...data,
      projects: data.projects.filter((p) => p.id !== project.id),
    }
  }
  const next =
    change.type === "archive-project"
      ? { ...project, archived: change.archived }
      : { ...project, ...validate(data, change.fields, project.id) }
  return {
    ...data,
    projects: data.projects.map((p) => (p.id === next.id ? next : p)),
  }
}
