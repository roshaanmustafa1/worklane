import { Check, Clock, FlaskConical, MessageSquare } from "lucide-react"

const teams = [
  "product team",
  "design team",
  "dev team",
  "marketing team",
  "support team",
]

/** The kinds of team, turning over one at a time. */
export function TeamReel() {
  return (
    <>
      <span className="sr-only">whole team</span>
      <span className="reel" aria-hidden>
        <span className="reel-strip">
          {/* The first again at the end, so the loop has no jump. */}
          {[...teams, teams[0]].map((team, index) => (
            <span key={index} className="reel-word">
              {team}
            </span>
          ))}
        </span>
      </span>
    </>
  )
}

/** Two shafts of light and slow rings of light. */
export function Beams() {
  return (
    <div className="beams" aria-hidden>
      <span className="rings">
        {[0, 1, 2, 3].map((ring) => (
          <span key={ring} style={{ animationDelay: ring * -3 + "s" }} />
        ))}
      </span>
      <span className="beam beam-left" />
      <span className="beam beam-right" />
    </div>
  )
}

const notes = [
  [Check, "Moved to Done", "Password reset link", "note-a", "#14b88a"],
  [MessageSquare, "Moni Roy", "Testing is finished.", "note-b", "#3d7bff"],
  [Clock, "Timer running", "01:24:08", "note-c", "#22a6e6"],
  [FlaskConical, "QA run", "12 passed, 1 failed", "note-d", "#e09b2d"],
] as const

/** Things happening in the workspace, drifting over the dashboard. */
export function Notes() {
  return (
    <div aria-hidden>
      {notes.map(([Icon, title, text, place, color]) => (
        <div key={title} className={"note " + place}>
          <span className="note-icon" style={{ background: color }}>
            <Icon className="size-4" />
          </span>
          <span className="text-start">
            <span className="block text-sm font-semibold">{title}</span>
            <span className="muted-d block text-xs">{text}</span>
          </span>
        </div>
      ))}
    </div>
  )
}
