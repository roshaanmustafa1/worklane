import {
  Bell,
  CalendarDays,
  Clock,
  FileText,
  FlaskConical,
  Kanban,
  Languages,
  ListChecks,
  MessageSquare,
  Paperclip,
  Search,
  Share2,
  ShieldCheck,
  SquareChartGantt,
} from "lucide-react"
import { Card } from "./effects"

// Every name and number in these drawings is sample data.
const statuses = [
  ["To do", 35, "#94a3c8"],
  ["In progress", 28, "#3d7bff"],
  ["In review", 18, "#22b8e6"],
  ["Done", 24, "#14b88a"],
] as const
const messages = [
  ["Henry Mason", "Can we ship on Friday?", 1],
  ["Moni Roy", "Testing is finished.", 0],
  ["Liam Parker", "Are we still on track?", 2],
  ["Emma Collins", "Uploaded the new screens.", 0],
] as const
const overview = [
  ["Customer support", ["HM", "MR", "LP"]],
  ["Marketing project", ["EC", "SA"]],
  ["Cortex iOS app", ["AK", "LP", "MR", "HM"]],
] as const
const modules = [
  [Kanban, "Kanban boards", "Drag work through your own lists."],
  [ListChecks, "Deadlines", "Overdue and coming work in one list."],
  [CalendarDays, "Calendar", "See what is due, day by day."],
  [Clock, "Time tracking", "Start a timer or log hours."],
  [FlaskConical, "QA", "Test cases and issues beside the work."],
  [FileText, "Documents", "Notes that belong to a project."],
  [SquareChartGantt, "Reports", "Progress and member performance."],
  [MessageSquare, "Messaging", "Direct, project and team chat."],
  [Paperclip, "Files", "Attach images and documents to tasks."],
  [Bell, "Notifications", "Comments, completions and updates."],
  [Search, "Search", "Press Ctrl K and jump anywhere."],
  [ShieldCheck, "Roles", "Owner, admin, member and viewer."],
  [Share2, "WhatsApp share", "Send a task link in one press."],
  [Languages, "5 languages", "Including right-to-left Arabic."],
] as const

const inner = "rounded-2xl border border-[var(--line)] bg-[var(--soft)] p-4"

function Avatar({ name }: { name: string }) {
  return (
    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#3d7bff] text-[0.65rem] font-semibold text-white ring-2 ring-[var(--panel)]">
      {name}
    </span>
  )
}

function Heading({ title, text }: { title: string; text: string }) {
  return (
    <div className="space-y-2">
      <h3 className="display text-2xl">{title}</h3>
      <p className="muted-d text-sm leading-6">{text}</p>
    </div>
  )
}

export function Features() {
  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <Card className="lg:col-span-4">
        <Heading
          title="Smart task organisation"
          text="Group work by project, stage, priority and label."
        />
        <div className={inner} aria-hidden>
          <p className="display text-4xl">105 tasks</p>
          <ul className="my-4 space-y-2 text-sm">
            {statuses.map(([name, count, color]) => (
              <li key={name} className="flex items-center gap-2">
                <span
                  className="size-2 rounded-full"
                  style={{ background: color }}
                />
                <span className="me-auto">{name}</span>
                <span className="muted-d">{count}</span>
              </li>
            ))}
          </ul>
          <div className="flex h-3 gap-1 overflow-hidden rounded-full">
            {statuses.map(([name, count, color]) => (
              <span key={name} style={{ flex: count, background: color }} />
            ))}
          </div>
        </div>
      </Card>
      <Card className="lg:col-span-5">
        <Heading
          title="Real-time progress"
          text="Who is on what, across every project."
        />
        <ul className="space-y-2" aria-hidden>
          {overview.map(([name, people]) => (
            <li
              key={name}
              className={inner + " flex items-center justify-between gap-3"}
            >
              <span className="text-sm font-medium">{name}</span>
              <span className="flex -space-x-2">
                {people.map((person) => (
                  <Avatar key={person} name={person} />
                ))}
              </span>
            </li>
          ))}
        </ul>
      </Card>
      <Card className="lg:col-span-3">
        <Heading
          title="Talk where you work"
          text="No second chat app needed."
        />
        <ul className="space-y-2" aria-hidden>
          {messages.map(([name, text, unread]) => (
            <li key={name} className={inner + " flex items-center gap-3 !p-3"}>
              <Avatar name={name.replace(/[^A-Z]/g, "")} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">
                  {name}
                </span>
                <span className="muted-d block truncate text-xs">{text}</span>
              </span>
              {unread > 0 && (
                <span className="grid size-5 place-items-center rounded-full bg-[#3d7bff] text-[0.65rem] text-white">
                  {unread}
                </span>
              )}
            </li>
          ))}
        </ul>
      </Card>
      <ul className="grid gap-4 sm:grid-cols-2 md:grid-cols-4 lg:col-span-12 xl:grid-cols-7">
        {modules.map(([Icon, title, text]) => (
          <li key={title} className="rise">
            <Card className="h-full !gap-3 !p-5">
              <Icon className="size-5 text-[var(--accent)]" aria-hidden />
              <h3 className="font-semibold">{title}</h3>
              <p className="muted-d text-sm leading-6">{text}</p>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  )
}
