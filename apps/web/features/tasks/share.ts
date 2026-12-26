/** Opens WhatsApp with the task's name and link ready to send. No API needed. */
export function shareOnWhatsApp(
  workspace: string,
  task: { id: string; title: string }
) {
  // Only teammates who can sign in to the workspace can open the link.
  const link = new URL(location.origin)
  link.searchParams.set("workspace", workspace)
  link.searchParams.set("task", task.id)
  window.open(
    "https://wa.me/?text=" + encodeURIComponent(task.title + "\n" + link.href),
    "_blank",
    "noopener,noreferrer"
  )
}
