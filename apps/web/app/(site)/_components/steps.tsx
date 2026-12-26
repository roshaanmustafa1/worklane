import { Check, Link2, Mail } from "lucide-react"
import { Card } from "./effects"

const field =
  "rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-2.5 text-sm"

// Sample people and work, drawn to show what each step looks like.
function Create() {
  return (
    <div className="space-y-2.5">
      <p className="muted-d text-xs">Workspace name</p>
      <p className={field}>
        TaskGo Studio
        <span className="caret" />
      </p>
      <p className="rounded-xl bg-[var(--brand)] py-2.5 text-center text-sm font-semibold text-[var(--bg)]">
        Create workspace
      </p>
    </div>
  )
}

function Invite() {
  return (
    <div className="space-y-2">
      {[
        ["Moni Roy", "Admin"],
        ["Liam Parker", "Member"],
        ["Sara Ahmed", "Viewer"],
      ].map(([name, role]) => (
        <p key={name} className={field + " flex items-center gap-2.5"}>
          <Mail className="size-4 text-[var(--accent)]" />
          <span className="me-auto">{name}</span>
          <span className="muted-d text-xs">{role}</span>
        </p>
      ))}
      <p className="muted-d flex items-center justify-center gap-2 pt-1 text-xs">
        <Link2 className="size-3.5" /> Or copy the invite link
      </p>
    </div>
  )
}

function Move() {
  return (
    <div className="space-y-2">
      {["Design system setup", "Build the invoice screen"].map((task) => (
        <p key={task} className={field + " flex items-center gap-2.5"}>
          <span className="grid size-5 place-items-center rounded-full bg-[#14b88a] text-white">
            <Check className="size-3" />
          </span>
          {task}
        </p>
      ))}
      <p className={field + " flex items-center gap-2.5"}>
        <span className="tick grid size-5 place-items-center rounded-full">
          <Check className="size-3" />
        </span>
        Password reset link
      </p>
      <div className="h-2 overflow-hidden rounded-full bg-[var(--line)]">
        <span className="fill block h-full rounded-full bg-[#14b88a]" />
      </div>
    </div>
  )
}

const steps = [
  ["Create your workspace", "Sign up, name your team and you are in.", Create],
  ["Invite your people", "Choose what each person may see and do.", Invite],
  ["Move work to done", "Plan on the board, test in QA and close it.", Move],
] as const

export function Steps() {
  return (
    <ol className="steps">
      {steps.map(([title, text, Drawing], index) => (
        <li key={title} className="step rise">
          <span className="step-number display" aria-hidden>
            {index + 1}
          </span>
          <Card className="h-full w-full">
            <div
              className="step-screen rounded-2xl border border-[var(--line)] bg-[var(--soft)] p-4"
              aria-hidden
            >
              <Drawing />
            </div>
            <div className="space-y-2">
              <h3 className="display text-2xl">{title}</h3>
              <p className="muted-d text-sm leading-6">{text}</p>
            </div>
          </Card>
        </li>
      ))}
    </ol>
  )
}
