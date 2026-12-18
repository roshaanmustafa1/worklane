import {
  accents,
  type Dashboard,
  type Project,
  type ProjectChange,
  type ProjectFields,
} from "../model"
import { ValidationError } from "./errors"

export const NAME_LIMIT = 60
export const DESCRIPTION_LIMIT = 500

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
  return { name, description, accent: fields.accent }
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
