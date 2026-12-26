import {
  Download,
  FileText,
  Image as ImageIcon,
  Paperclip,
  Trash2,
} from "lucide-react"
import { useState } from "react"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { connected, requestFile } from "../api/client"
import { useWorkspace } from "../dashboard/context"
import type { Task, TaskFile } from "../dashboard/model"
import { canWrite } from "../dashboard/modules"
import { ACCEPTED, fileSize, readFiles } from "./files"
import { useTaskAction } from "./use-task-action"
import { useTranslation } from "react-i18next"

export function TaskFiles({
  task,
  readOnly = false,
}: {
  task: Task
  readOnly?: boolean
}) {
  const { t } = useTranslation()
  const { data } = useWorkspace()
  const { commit, pending, error } = useTaskAction()
  const [problem, setProblem] = useState("")
  const writer = !readOnly && canWrite(data.viewer.role)
  const files = task.attachments ?? []

  async function add(input: HTMLInputElement) {
    const chosen = input.files
    if (!chosen?.length) return
    setProblem("")
    try {
      const ready = await readFiles(chosen)
      commit({ type: "attach", id: task.id, files: ready })
    } catch (reason) {
      setProblem(
        reason instanceof Error ? reason.message : t("Could not read it.")
      )
    }
    // Lets the same file be chosen again.
    input.value = ""
  }

  async function download(file: TaskFile) {
    setProblem("")
    try {
      const url =
        file.url ??
        URL.createObjectURL(
          await requestFile(
            "/api/v1/workspaces/" +
              data.workspace.id +
              "/tasks/" +
              task.id +
              "/attachments/" +
              file.id
          )
        )
      const link = document.createElement("a")
      link.href = url
      link.download = file.name
      link.click()
      if (connected) setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      setProblem(t("Could not download {{name}}.", { name: file.name }))
    }
  }

  return (
    <section className="space-y-3" aria-labelledby="files-heading">
      <div className="flex items-center justify-between gap-2">
        <h3 id="files-heading" className="text-sm font-semibold">
          {t("Files")}
        </h3>
        {writer && (
          <label
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "focus-within:ring-2 focus-within:ring-ring",
              pending && "pointer-events-none opacity-50"
            )}
          >
            <Paperclip aria-hidden />
            {t("Add file")}
            <input
              type="file"
              multiple
              accept={ACCEPTED}
              className="sr-only"
              disabled={pending}
              onChange={(event) => void add(event.currentTarget)}
            />
          </label>
        )}
      </div>
      {files.length > 0 ? (
        <ul className="divide-y rounded-2xl border">
          {files.map((file) => {
            const Icon = file.type.startsWith("image/") ? ImageIcon : FileText
            return (
              <li key={file.id} className="flex items-center gap-3 px-3 py-2">
                <Icon className="size-4 shrink-0" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{file.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {fileSize(file.size)}
                  </span>
                </span>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={t("Download {{name}}", { name: file.name })}
                  onClick={() => void download(file)}
                >
                  <Download aria-hidden />
                </Button>
                {writer && (
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={t("Remove {{name}}", { name: file.name })}
                    disabled={pending}
                    onClick={() => {
                      if (
                        window.confirm(
                          t('Delete "{{name}}"?', { name: file.name })
                        )
                      )
                        commit({
                          type: "detach",
                          id: task.id,
                          attachment: file.id,
                        })
                    }}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          {readOnly ? t("No files.") : t("Images and documents up to 2 MB.")}
        </p>
      )}
      {(problem || error) && (
        <p role="alert" className="text-sm text-destructive">
          {problem || error}
        </p>
      )}
    </section>
  )
}
