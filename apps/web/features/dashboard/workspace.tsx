"use client"
import {
  useState,
  useEffect,
  useCallback,
  useSyncExternalStore,
  Suspense,
} from "react"
import { useSearchParams } from "next/navigation"
import { useToast } from "@/components/ui/toast"
import { SessionSplash, WorkspaceSkeleton } from "./skeletons"
import { Button } from "@/components/ui/button"
import type { Chat } from "../messages/data"
import { WorkspaceContext, type View } from "./context"
import { changeTask } from "./data/task-fields"
import type {
  Dashboard,
  DashboardProvider,
  Change,
  Workspace as WorkspaceInfo,
} from "./model"
import { dashboardProvider } from "./data/provider"
import { ApiRequestError, connected } from "../api/client"
import { FirstWorkspace } from "./first-workspace"
import { saveErrorMessage } from "./data/errors"
import { canonicalize, panelFromParams, showPanel, showView } from "./routing"
import { AppShell } from "./layout/app-shell"
import { DashboardContent } from "./dashboard-content"
import { Panels } from "./panels/panels"
import { useTranslation } from "react-i18next"

// The board's outline is only promised once there is a session to load it for.
const Waiting = connected ? SessionSplash : WorkspaceSkeleton

export function WorkspaceApp() {
  return (
    <Suspense fallback={<Waiting />}>
      <WorkspaceRoute />
    </Suspense>
  )
}

// Survives the workspace remount, so a switch also counts as a view change.
let lastView = ""

function WorkspaceRoute() {
  const { t: tr } = useTranslation()
  const params = useSearchParams()
  // Saved workspaces exist only in the browser, so the server and the first
  // client render both show the loading state.
  const inBrowser = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )
  const [workspaces, setWorkspaces] = useState(() =>
    typeof window === "undefined" ? [] : dashboardProvider.listWorkspaces()
  )
  const [status, setStatus] = useState<"connecting" | "ready" | "failed">(
    connected ? "connecting" : "ready"
  )
  const refresh = useCallback(
    () => setWorkspaces(dashboardProvider.listWorkspaces()),
    []
  )
  useEffect(() => {
    if (!dashboardProvider.connect) return
    dashboardProvider
      .connect()
      .then(() => {
        refresh()
        setStatus("ready")
      })
      .catch((error) => {
        if (error instanceof ApiRequestError && error.status === 401)
          location.replace("/sign-in")
        else setStatus("failed")
      })
  }, [refresh])
  const workspace =
    workspaces.find((w) => w.id === params.get("workspace")) ?? workspaces[0]
  if (status === "failed")
    return (
      <main className="space-y-4 p-10">
        <p role="alert">{tr("Could not reach the server.")}</p>
        <Button onClick={() => location.reload()}>{tr("Retry")}</Button>
      </main>
    )
  if (!inBrowser || status === "connecting") return <Waiting />
  if (!workspace)
    return connected ? (
      <FirstWorkspace
        create={async (name) => {
          const created = await dashboardProvider.createWorkspace(name)
          refresh()
          showView(created.id, "Kanban board")
        }}
      />
    ) : (
      <WorkspaceSkeleton />
    )
  return (
    <Workspace
      key={workspace.id}
      id={workspace.id}
      provider={dashboardProvider}
      workspaces={workspaces}
      refresh={refresh}
      switchTo={(id) => showView(id, "Kanban board")}
    />
  )
}
function Workspace({
  id,
  provider,
  workspaces,
  refresh,
  switchTo,
}: {
  id: string
  provider: DashboardProvider
  workspaces: WorkspaceInfo[]
  refresh: () => void
  switchTo: (id: string) => void
}) {
  const { t: tr } = useTranslation()
  const [data, setData] = useState<Dashboard>()
  const [error, setError] = useState(false)
  const [chat, setChat] = useState<Chat | "new">()
  const [dock, setDock] = useState(false)
  const params = useSearchParams()
  const panel = panelFromParams(params)
  const project = data?.projects.find((p) => p.id === params.get("project"))
  const sections = [
    "Kanban board",
    "Task list",
    "Calendar",
    "Timeline",
    "Notifications",
    "Documents",
    "Time",
    "Reports",
    "QA",
    "Team",
    "Activity",
    "Deadlines",
    "Projects",
    "Settings",
  ] as const
  const view: View = project
    ? { project: project.id }
    : (sections.find((s) => s === params.get("view")) ?? "Kanban board")
  const toast = useToast()
  useEffect(() => {
    let active = true
    function load() {
      refresh()
      provider
        .load(id)
        .then((result) => {
          if (active) setData(result)
        })
        .catch((reason) => {
          if (reason instanceof ApiRequestError && reason.status === 401)
            location.replace("/sign-in")
          else if (active) setError(true)
        })
    }
    load()
    const unsubscribe = provider.subscribe(id, load)
    return () => {
      active = false
      unsubscribe()
    }
  }, [id, provider, refresh])
  const viewName = typeof view === "string" ? view : (project?.name ?? "")
  const workspaceName = data?.workspace.name
  const panelId = typeof panel === "string" ? panel : panel?.id
  const editing = typeof panel === "object" && Boolean(panel?.edit)
  useEffect(() => {
    if (workspaceName) canonicalize(id, view, panel)
    // view and panel are rebuilt each render; their names identify them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, workspaceName, viewName, panelId, editing, params])
  useEffect(() => {
    if (!workspaceName) return
    document.title = tr(viewName) + " · " + workspaceName + " | TrueTeams"
    const next = id + "/" + viewName
    const changed = lastView !== "" && lastView !== next
    lastView = next
    if (!changed) return
    // Runs after a closing dialog or drawer has restored its own focus.
    const timer = setTimeout(
      () =>
        document.getElementById("main-content")?.focus({ preventScroll: true }),
      100
    )
    return () => clearTimeout(timer)
  }, [id, viewName, workspaceName, tr])
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && !panel) {
        e.preventDefault()
        showPanel("search")
      }
    }
    window.addEventListener("keydown", shortcut)
    return () => window.removeEventListener("keydown", shortcut)
  }, [panel])
  async function save(change: Change, inline = false) {
    // Moves show at once; waiting for the server makes a dropped card jump back.
    const before = data
    if (change.type === "move" && before) {
      try {
        setData({ ...before, tasks: changeTask(before, change).tasks })
      } catch {
        // The provider reports the problem below.
      }
    }
    try {
      const next = await provider.update(id, change)
      setData(next)
      // Starting a timer means work began, so a waiting card moves along.
      if (
        change.type === "start-timer" &&
        next.tasks.find((t) => t.id === change.task)?.stage === "To do"
      )
        setData(
          await provider.update(id, {
            type: "move",
            id: change.task,
            stage: "In progress",
          })
        )
      return null
    } catch (reason) {
      if (change.type === "move") setData(before)
      const message = saveErrorMessage(reason)
      if (!inline)
        toast.add({ title: "Could not save changes", description: message })
      return message
    }
  }
  async function manage(action: () => Promise<void>) {
    try {
      await action()
      return null
    } catch (reason) {
      return saveErrorMessage(reason)
    }
  }
  const createWorkspace = (name: string) =>
    manage(async () => {
      const created = await provider.createWorkspace(name)
      refresh()
      switchTo(created.id)
    })
  const renameWorkspace = (name: string) =>
    manage(async () => {
      await provider.renameWorkspace(id, name)
      refresh()
      setData(await provider.load(id))
    })
  const deleteWorkspace = () =>
    manage(async () => {
      await provider.deleteWorkspace(id)
      const next = provider.listWorkspaces()[0]
      if (next) switchTo(next.id)
      refresh()
    })
  function navigate(next: View) {
    showView(id, next)
  }
  if (error)
    return (
      <main className="space-y-4 p-10">
        <p role="alert">
          {connected
            ? tr(
                "Unable to load this workspace. Check your connection and retry."
              )
            : tr(
                "Unable to load the demo. The data saved in this browser could not be read. Retry, or reset this workspace to the sample data."
              )}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => location.reload()}>{tr("Retry")}</Button>
          {!connected && (
            <Button
              variant="outline"
              onClick={() => provider.reset(id).then(() => location.reload())}
            >
              {tr("Reset demo data")}
            </Button>
          )}
          {workspaces
            .filter((w) => w.id !== id)
            .map((w) => (
              <Button key={w.id} variant="ghost" onClick={() => switchTo(w.id)}>
                {tr("Open")} {w.name}
              </Button>
            ))}
        </div>
      </main>
    )
  if (!data) return <WorkspaceSkeleton />
  return (
    <WorkspaceContext.Provider
      value={{
        data,
        workspaces,
        switchTo,
        createWorkspace,
        renameWorkspace,
        deleteWorkspace,
        save,
        view,
        navigate,
        panel,
        open: showPanel,
        chat,
        openChat: setChat,
        dock,
        setDock,
      }}
    >
      <p role="status" className="sr-only">
        {viewName} · {data.workspace.name}
      </p>
      <AppShell>
        <DashboardContent />
      </AppShell>
      <Panels />
    </WorkspaceContext.Provider>
  )
}
