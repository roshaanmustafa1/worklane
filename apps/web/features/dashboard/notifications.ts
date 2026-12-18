import type { Activity, Dashboard } from "./model"

export function notificationKind(action: string) {
  if (action === "commented on") return "comments"
  if (action === "completed" || action === "reopened") return "completions"
  return "updates"
}
/** Teammates' activity, without the kinds the viewer has muted. */
export function notificationsFor(data: Dashboard): Activity[] {
  return data.activity.filter(
    (a) =>
      a.actor !== data.viewer.id &&
      !data.preferences.muted.includes(notificationKind(a.action))
  )
}
