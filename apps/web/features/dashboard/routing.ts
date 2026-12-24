import type { Panel, View } from "./context"

const panels = [
  "search",
  "notifications",
  "profile",
  "add",
  "customize",
] as const
let closing = false

function url(edit: (params: URLSearchParams) => void) {
  const params = new URLSearchParams(location.search)
  edit(params)
  return "?" + params.toString() + location.hash
}
function setPanel(params: URLSearchParams, panel: Panel) {
  params.delete("task")
  params.delete("panel")
  params.delete("edit")
  if (typeof panel === "string") params.set("panel", panel)
  else if (panel) {
    params.set("task", panel.id)
    if (panel.edit) params.set("edit", "1")
  }
}
function viewUrl(workspace: string, view: View, panel: Panel) {
  return url((params) => {
    params.delete("project")
    params.delete("view")
    params.set("workspace", workspace)
    if (typeof view === "object") params.set("project", view.project)
    else if (view !== "Kanban board") params.set("view", view)
    setPanel(params, panel)
  })
}
function current() {
  return location.search + location.hash
}
function panelIsOpen() {
  const params = new URLSearchParams(location.search)
  return params.has("task") || params.has("panel")
}
/** True when this app added the history entry, so closing can go back. */
function pushedByPanel() {
  return Boolean(window.history.state?.worklanePanel)
}
// A fresh state object each time lets Next.js observe the URL change.
function entryState(panel: boolean) {
  return panel ? { worklanePanel: true } : null
}

export function panelFromParams(params: {
  get: (name: string) => string | null
}): Panel {
  const task = params.get("task")
  if (task) return { id: task, edit: params.get("edit") === "1" }
  return panels.find((name) => name === params.get("panel")) ?? null
}

export function showView(workspace: string, view: View) {
  const next = viewUrl(workspace, view, null)
  if (next !== current()) {
    // Replacing a panel entry stops Back from reopening the dialog.
    if (panelIsOpen()) window.history.replaceState(null, "", next)
    else window.history.pushState(null, "", next)
  }
  window.scrollTo(0, 0)
}

/** Rewrites missing or invalid parameters without adding a history entry. */
export function canonicalize(workspace: string, view: View, panel: Panel) {
  const next = viewUrl(workspace, view, panel)
  if (next !== current())
    window.history.replaceState(entryState(pushedByPanel()), "", next)
}

/** Panels live in the URL, so Back closes them and refresh keeps them open. */
export function showPanel(panel: Panel) {
  const open = panelIsOpen()
  const next = url((params) => setPanel(params, panel))
  if (panel) {
    if (open) window.history.replaceState(entryState(pushedByPanel()), "", next)
    else window.history.pushState(entryState(true), "", next)
  } else if (open) {
    if (!pushedByPanel()) window.history.replaceState(null, "", next)
    else if (!closing) {
      closing = true
      window.addEventListener("popstate", () => (closing = false), {
        once: true,
      })
      window.history.back()
    }
  }
}
