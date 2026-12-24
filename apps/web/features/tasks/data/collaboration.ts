import type {
  CollaborationChange,
  Dashboard,
  Task,
} from "../../dashboard/model"
import { ValidationError } from "../../dashboard/data/errors"

function content(value: string, limit: number): string {
  const text = value.trim()
  if (!text || text.length > limit)
    throw new ValidationError("Enter between 1 and " + limit + " characters.")
  return text
}

export function changeCollaboration(
  data: Dashboard,
  change: CollaborationChange
) {
  const previous = data.tasks.find((task) => task.id === change.id)
  if (!previous) throw new Error("Unknown task")
  let task: Task = previous
  let action: string
  switch (change.type) {
    case "description":
      if (change.description.length > 10000)
        throw new ValidationError("The description is too long.")
      task = { ...previous, description: change.description.trim() }
      action = "updated description on"
      break
    case "comment":
      task = {
        ...previous,
        comments: [
          ...previous.comments,
          {
            id: crypto.randomUUID(),
            author: data.viewer.id,
            body: content(change.body, 4000),
            time: Date.now(),
          },
        ],
      }
      action = "commented on"
      break
    case "attach":
      task = {
        ...previous,
        attachments: [
          ...(previous.attachments ?? []),
          ...change.files.map((file) => ({ ...file, id: crypto.randomUUID() })),
        ],
      }
      action = "attached a file to"
      break
    case "detach":
      task = {
        ...previous,
        attachments: (previous.attachments ?? []).filter(
          (file) => file.id !== change.attachment
        ),
      }
      action = "removed a file from"
      break
    case "add-subtask":
      task = {
        ...previous,
        subtasks: [
          ...previous.subtasks,
          {
            id: crypto.randomUUID(),
            title: content(change.title, 120),
            done: false,
          },
        ],
      }
      action = "added a checklist item to"
      break
    case "toggle-subtask":
    case "remove-subtask": {
      const item = previous.subtasks.find(
        (entry) => entry.id === change.subtask
      )
      if (!item) throw new Error("Unknown checklist item")
      task = {
        ...previous,
        subtasks:
          change.type === "remove-subtask"
            ? previous.subtasks.filter((entry) => entry.id !== item.id)
            : previous.subtasks.map((entry) =>
                entry.id === item.id ? { ...entry, done: !entry.done } : entry
              ),
      }
      action =
        change.type === "remove-subtask"
          ? "removed a checklist item from"
          : "updated checklist on"
      break
    }
  }
  return {
    task,
    tasks: data.tasks.map((entry) => (entry.id === task.id ? task : entry)),
    action,
  }
}
