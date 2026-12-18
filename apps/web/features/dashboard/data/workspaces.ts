import type { Workspace } from "../model"
import { seedWorkspaces } from "./fixtures"
import { ValidationError } from "./errors"

export const REGISTRY_KEY = "worklane:demo:v1:workspaces"

function isWorkspace(value: unknown): value is Workspace {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    "name" in value &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    value.id !== "" &&
    value.name.trim() !== ""
  )
}
export function isSeedWorkspace(id: string): boolean {
  return seedWorkspaces.some((w) => w.id === id)
}

/** The sample workspaces are always listed, followed by the user's own. */
export function listWorkspaces(): Workspace[] {
  let saved: Workspace[] = []
  try {
    const value: unknown = JSON.parse(
      localStorage.getItem(REGISTRY_KEY) ?? "[]"
    )
    if (Array.isArray(value)) saved = value.filter(isWorkspace)
  } catch {
    // An unreadable list falls back to the sample workspaces.
  }
  return [
    ...seedWorkspaces.map(
      (seed) => saved.find((w) => w.id === seed.id) ?? seed
    ),
    ...saved.filter((w) => !isSeedWorkspace(w.id)),
  ]
}
function write(workspaces: Workspace[]) {
  localStorage.setItem(REGISTRY_KEY, JSON.stringify(workspaces))
}
function validName(name: string, id?: string): string {
  const value = name.trim()
  if (!value || value.length > 60)
    throw new ValidationError("Enter a workspace name of up to 60 characters.")
  if (
    listWorkspaces().some(
      (w) => w.id !== id && w.name.toLowerCase() === value.toLowerCase()
    )
  )
    throw new ValidationError("A workspace with this name already exists.")
  return value
}
export function addWorkspace(name: string): Workspace {
  const workspace = { id: crypto.randomUUID(), name: validName(name) }
  write([...listWorkspaces(), workspace])
  return workspace
}
export function setWorkspaceName(id: string, name: string) {
  const value = validName(name, id)
  write(listWorkspaces().map((w) => (w.id === id ? { id, name: value } : w)))
}
export function dropWorkspace(id: string) {
  if (isSeedWorkspace(id))
    throw new ValidationError("Sample workspaces cannot be deleted.")
  write(listWorkspaces().filter((w) => w.id !== id))
}
