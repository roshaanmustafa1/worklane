import { Folder, Users } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Dashboard, Member, Project } from "../dashboard/model"
import { roleName } from "../dashboard/modules"
import { Avatar } from "../dashboard/shared"
import type { Chat } from "./data"
import { PresenceDot, type Presence } from "./status"

const solid = {
  success: "bg-emerald-700",
  info: "bg-blue-600",
  warning: "bg-amber-700",
}

export function dayLabel(time: number) {
  const day = new Date(time).toDateString()
  if (day === new Date().toDateString()) return "Today"
  if (day === new Date(Date.now() - 86_400_000).toDateString())
    return "Yesterday"
  return new Date(time).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}
export const clock = (time: number) =>
  new Date(time).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  })
export const listTime = (time: number) =>
  dayLabel(time) === "Today" ? clock(time) : dayLabel(time)

export const chatKey = (chat: Chat) =>
  !chat ? "team" : "member" in chat ? chat.member : chat.project

/** Who a conversation is with, ready to show. */
export type Contact = {
  chat: Chat
  name: string
  detail: string
  member?: Member
  project?: Project
}

/** Everyone the viewer can write to: people, then the team and its projects. */
export function contacts(data: Dashboard) {
  const people: Contact[] = data.members
    .filter((m) => m.id !== data.viewer.id)
    .map((member) => ({
      chat: { member: member.id },
      name: member.name,
      detail: roleName(member.role),
      member,
    }))
  const teams: Contact[] = [
    { chat: null, name: "Team chat", detail: "Everyone in the workspace" },
    ...data.projects
      .filter((p) => !p.archived)
      .map((project) => ({
        chat: { project: project.id },
        name: project.name,
        detail: "Project team",
        project,
      })),
  ]
  return { people, teams }
}

export function ContactAvatar({
  contact,
  className = "size-12",
  presence,
}: {
  contact: Contact
  className?: string
  presence?: Presence | undefined
}) {
  if (contact.member)
    return (
      <span className="relative shrink-0">
        <Avatar member={contact.member} className={className} />
        <PresenceDot online={presence?.online ?? false} />
      </span>
    )
  const Icon = contact.project ? Folder : Users
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-full text-white",
        contact.project ? solid[contact.project.accent] : "bg-primary",
        className
      )}
    >
      <Icon className="size-2/5" aria-hidden />
    </span>
  )
}
