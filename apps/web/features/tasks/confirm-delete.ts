import { translate } from "@/lib/i18n"

/** Says what goes with the task, since it cannot be brought back. */
export const confirmDeleteTask = (name: string) =>
  window.confirm(
    translate(
      'Delete "{{name}}" for everyone? Its comments, files, checklist and logged time are deleted too. This cannot be undone.',
      { name }
    )
  )
