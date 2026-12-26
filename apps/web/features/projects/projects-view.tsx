import { Reveal } from "@/components/ui/reveal"
import { useState } from "react"
import { Archive, ArchiveRestore, Pencil, Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../dashboard/context"
import type { Project } from "../dashboard/model"
import { canManage } from "../dashboard/modules"
import { Card, Empty, tones } from "../dashboard/shared"
import { accentNames, ProjectForm } from "./project-form"
import { useTranslation } from "react-i18next"

function ProjectRow({ project, edit }: { project: Project; edit: () => void }) {
  const { t: tr } = useTranslation()
  const { data, save, navigate } = useWorkspace()
  const tasks = data.tasks.filter((t) => t.project === project.id)
  const done = tasks.filter((t) => t.done).length
  async function remove() {
    if (
      !window.confirm(
        tr('Delete the project "{{name}}"?', { name: project.name })
      )
    )
      return
    await save({ type: "delete-project", id: project.id })
    requestAnimationFrame(() => {
      // The row is gone after a successful delete, so focus needs a new home.
      if (!document.getElementById("edit-project-" + project.id))
        document.getElementById("new-project")?.focus()
    })
  }
  return (
    <li className="flex flex-wrap items-center gap-3 border-t py-3 text-sm">
      <div className="min-w-0 flex-1 basis-60 space-y-1">
        <button
          className="cursor-pointer text-start font-semibold wrap-anywhere hover:text-primary"
          onClick={() => navigate({ project: project.id })}
        >
          {project.name}
        </button>
        {project.description && (
          <p className="wrap-anywhere text-muted-foreground">
            {project.description}
          </p>
        )}
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className={cn("rounded-md px-1.5", tones[project.accent])}>
            {tr(accentNames[project.accent])}
          </span>
          {done} {tr("of")} {tasks.length} {tr("tasks done")}
          {canManage(data.viewer.role) &&
            tasks.length > 0 &&
            tr(" · Has tasks, so it can be archived but not deleted")}
        </p>
      </div>
      {canManage(data.viewer.role) && (
        <div className="flex gap-1">
          <Button
            id={"edit-project-" + project.id}
            variant="ghost"
            size="icon-sm"
            aria-label={tr("Edit {{name}}", { name: project.name })}
            onClick={edit}
          >
            <Pencil aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={tr(
              project.archived ? "Restore {{name}}" : "Archive {{name}}",
              { name: project.name }
            )}
            onClick={() =>
              save({
                type: "archive-project",
                id: project.id,
                archived: !project.archived,
              })
            }
          >
            {project.archived ? (
              <ArchiveRestore aria-hidden />
            ) : (
              <Archive aria-hidden />
            )}
          </Button>
          {!tasks.length && (
            <Button
              variant="destructive"
              size="icon-sm"
              aria-label={tr("Delete {{name}}", { name: project.name })}
              onClick={remove}
            >
              <Trash2 aria-hidden />
            </Button>
          )}
        </div>
      )}
    </li>
  )
}

export function ProjectsView() {
  const { t: tr } = useTranslation()
  const { data } = useWorkspace()
  // undefined: no form; "": new project; otherwise the project being edited.
  const [editing, setEditing] = useState<string>()
  function close() {
    const target = editing ? "edit-project-" + editing : "new-project"
    setEditing(undefined)
    requestAnimationFrame(() => document.getElementById(target)?.focus())
  }
  const groups = [
    [tr("Active projects"), data.projects.filter((p) => !p.archived)],
    [tr("Archived projects"), data.projects.filter((p) => p.archived)],
  ] as const
  return (
    <>
      {canManage(data.viewer.role) && (
        <Button id="new-project" onClick={() => setEditing("")}>
          <Plus aria-hidden />
          {tr("New project")}
        </Button>
      )}
      <Reveal open={editing === ""}>
        <ProjectForm close={close} />
      </Reveal>
      {groups.map(([title, projects], index) =>
        index && !projects.length ? null : (
          <Card key={title} title={title}>
            {projects.length ? (
              <ul className="stagger">
                {projects.map((project) =>
                  editing === project.id ? (
                    <li key={project.id} className="border-t py-3">
                      <ProjectForm project={project} close={close} />
                    </li>
                  ) : (
                    <ProjectRow
                      key={project.id}
                      project={project}
                      edit={() => setEditing(project.id)}
                    />
                  )
                )}
              </ul>
            ) : (
              <Empty>
                {tr("No active projects. Create one to start adding tasks.")}
              </Empty>
            )}
          </Card>
        )
      )}
    </>
  )
}
