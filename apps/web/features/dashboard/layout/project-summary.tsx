import { Building2, UserPlus } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useWorkspace } from "../context"
import { projectMembers } from "../model"
import { canManage, roleName } from "../modules"
import { cn } from "@/lib/utils"
import { Avatar } from "../shared"
import { useTranslation } from "react-i18next"

/** Name and progress of the project (or workspace) whose tasks are open. */
export function ProjectSummary() {
  const { t: tr } = useTranslation()
  const { data, view } = useWorkspace()
  const project =
    typeof view === "object"
      ? data.projects.find((p) => p.id === view.project)
      : undefined
  const tasks = project
    ? data.tasks.filter((t) => t.project === project.id)
    : data.tasks
  const percent = tasks.length
    ? Math.round((tasks.filter((t) => t.done).length / tasks.length) * 100)
    : 0
  const name = project?.name ?? data.workspace.name
  return (
    // Phones have no room beside the project picker, which names the project.
    <div className="flex min-w-0 flex-1 items-center gap-3 max-sm:sr-only">
      <span className="hidden size-10 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground sm:grid">
        <Building2 className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 space-y-1">
        <h1 className="truncate text-base font-semibold tracking-tight">
          {name}
        </h1>
        <div className="hidden items-center gap-2 text-xs whitespace-nowrap text-muted-foreground sm:flex">
          <div
            role="progressbar"
            aria-label={tr("{{name}} progress", { name })}
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-1 w-32 overflow-hidden rounded-full bg-border"
          >
            <div
              className="h-full bg-primary"
              style={{ width: percent + "%" }}
            />
          </div>
          {tr("{{percent}}% complete", { percent })}
        </div>
      </div>
    </div>
  )
}

/**
 * The team as overlapping avatars: everyone, or the open project's people.
 * Hovering lists them by full name, and choosing one shows only their tasks.
 */
export function ProjectMembers({
  selected,
  onSelect,
}: {
  /** A member's id, or an empty string for the whole team. */
  selected: string
  onSelect: (id: string) => void
}) {
  const { t: tr } = useTranslation()
  const { data, view, save } = useWorkspace()
  const project =
    typeof view === "object"
      ? data.projects.find((p) => p.id === view.project)
      : undefined
  // Someone with a task in the project is on it, whether or not they were added.
  const members = project ? projectMembers(data, project.id) : data.members
  const others =
    project && !project.archived && canManage(data.viewer.role)
      ? data.members.filter((m) => !members.includes(m))
      : []
  const shown = members.slice(0, 4)
  // Someone selected from the list takes the last place, so they are in view.
  const chosen = members.find((m) => m.id === selected)
  if (chosen && !shown.includes(chosen)) shown[shown.length - 1] = chosen
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        openOnHover
        delay={100}
        aria-label={tr("Team members, {{count}}", { count: members.length })}
        className="hidden shrink-0 cursor-pointer items-center rounded-full focus-visible:outline-ring sm:flex"
      >
        {shown.map((member, index) => {
          // The selected avatar stands apart, so it covers no one's initials.
          const apart =
            member.id === selected || shown[index - 1]?.id === selected
          return (
            <span
              key={member.id}
              className={cn(
                "rounded-full ring-2",
                member.id === selected ? "ring-primary" : "ring-card",
                index > 0 && (apart ? "ms-1.5" : "-ms-2")
              )}
            >
              <Avatar member={member} />
            </span>
          )
        })}
        {!members.length && (
          <span className="grid size-8 place-items-center rounded-full border border-dashed border-input bg-card">
            <UserPlus className="size-4" aria-hidden />
          </span>
        )}
        {members.length > shown.length && (
          <span className="-ms-2 grid size-8 place-items-center rounded-full border border-primary bg-card text-xs font-medium">
            +{members.length - shown.length}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuRadioGroup
          aria-label={tr("Show tasks of")}
          value={selected}
          onValueChange={onSelect}
        >
          <DropdownMenuRadioItem value="">
            {tr("All members")}
          </DropdownMenuRadioItem>
          {members.map((member) => (
            <DropdownMenuRadioItem key={member.id} value={member.id}>
              <span className="flex items-center gap-2.5">
                <Avatar member={member} className="size-7 text-[0.6875rem]" />
                <span>
                  <span className="block font-medium whitespace-nowrap">
                    {member.name}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {tr(roleName(member.role))}
                  </span>
                </span>
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        {project && others.length > 0 && (
          <>
            <p className="mt-1 border-t px-3 pt-2 pb-1 text-xs text-muted-foreground">
              {tr("Add to this project")}
            </p>
            {others.map((member) => (
              <DropdownMenuItem
                key={member.id}
                onClick={() =>
                  void save({
                    type: "edit-project",
                    id: project.id,
                    fields: {
                      name: project.name,
                      description: project.description,
                      accent: project.accent,
                      members: [...(project.members ?? []), member.id],
                    },
                  })
                }
              >
                <span className="flex items-center gap-2.5">
                  <UserPlus className="size-4" aria-hidden />
                  {member.name}
                </span>
              </DropdownMenuItem>
            ))}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
