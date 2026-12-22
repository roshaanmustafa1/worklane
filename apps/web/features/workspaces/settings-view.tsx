import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { StatCard } from "@/components/ui/stat-card"
import { connected } from "../api/client"
import { useWorkspace } from "../dashboard/context"
import { isSeedWorkspace } from "../dashboard/data/workspaces"
import { SettingsSection } from "./settings-section"

function NameForm({
  label,
  action,
  initial = "",
  submit,
}: {
  label: string
  action: string
  initial?: string
  submit: (name: string) => Promise<string | null>
}) {
  const [name, setName] = useState(initial)
  const [message, setMessage] = useState("")
  const [failed, setFailed] = useState(false)
  async function handle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const error = await submit(name)
    setFailed(error !== null)
    setMessage(error ?? "Saved.")
  }
  return (
    <form onSubmit={handle} className="space-y-2 p-5">
      <div className="flex flex-wrap items-end gap-2">
        <label className="grid min-w-0 flex-1 basis-60 gap-1.5 text-sm font-medium">
          {label}
          <Input
            required
            maxLength={60}
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              setMessage("")
            }}
          />
        </label>
        <Button type="submit" disabled={!name.trim()}>
          {action}
        </Button>
      </div>
      {message && (
        <p
          role={failed ? "alert" : "status"}
          className={
            failed ? "text-sm text-destructive" : "text-sm text-success"
          }
        >
          {message}
        </p>
      )}
    </form>
  )
}

export function SettingsView() {
  const { data, createWorkspace, renameWorkspace, deleteWorkspace } =
    useWorkspace()
  const [error, setError] = useState("")
  const sample = isSeedWorkspace(data.workspace.id)
  async function remove() {
    const question =
      'Delete the workspace "' +
      data.workspace.name +
      '" with all of its projects and tasks? This cannot be undone.'
    if (window.confirm(question)) setError((await deleteWorkspace()) ?? "")
  }
  return (
    <>
      <SettingsSection
        title="Workspace"
        description="An overview and the name everyone sees."
      >
        <div className="grid grid-cols-2 gap-3 border-b p-5 sm:grid-cols-4">
          <StatCard label="Members" value={data.members.length} />
          <StatCard
            label="Projects"
            value={data.projects.filter((p) => !p.archived).length}
          />
          <StatCard
            label="Open tasks"
            value={data.tasks.filter((t) => !t.done).length}
          />
          <StatCard
            label="Completed"
            value={data.tasks.filter((t) => t.done).length}
          />
        </div>
        <NameForm
          label="Workspace name"
          action="Rename"
          initial={data.workspace.name}
          submit={renameWorkspace}
        />
      </SettingsSection>
      <SettingsSection
        title="New workspace"
        description="A separate space with its own projects and members."
      >
        <NameForm
          label="New workspace name"
          action="Create workspace"
          submit={createWorkspace}
        />
      </SettingsSection>
      <SettingsSection
        title="Danger zone"
        description="Deleting a workspace cannot be undone."
        danger
      >
        <div className="flex flex-wrap items-center justify-between gap-3 p-5 text-sm">
          <p className="text-muted-foreground">
            {sample
              ? "Sample workspaces cannot be deleted."
              : connected
                ? "Permanently removes this workspace and everything in it for all members."
                : "Removes this workspace, its projects and its tasks from this browser."}
          </p>
          <Button variant="destructive" disabled={sample} onClick={remove}>
            <span>Delete workspace</span>
          </Button>
          {error && (
            <p role="alert" className="w-full text-destructive">
              {error}
            </p>
          )}
        </div>
      </SettingsSection>
    </>
  )
}
