import { Download, FileText } from "lucide-react"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { requestFile } from "../api/client"
import { useWorkspace } from "../dashboard/context"
import type { Task, TaskFile } from "../dashboard/model"
import { fileSize } from "./files"

/** A file sent with a comment: a picture is shown, anything downloads. */
export function CommentFile({ task, file }: { task: Task; file: TaskFile }) {
  const { t } = useTranslation()
  const { data } = useWorkspace()
  const [fetched, setFetched] = useState("")
  const workspace = data.workspace.id
  // The demo keeps the file's address with it; a saved file is fetched.
  useEffect(() => {
    if (file.url) return
    let address = ""
    let active = true
    requestFile(
      "/api/v1/workspaces/" +
        workspace +
        "/tasks/" +
        task.id +
        "/attachments/" +
        file.id
    )
      .then((blob) => {
        if (!active) return
        address = URL.createObjectURL(blob)
        setFetched(address)
      })
      .catch(() => {})
    return () => {
      active = false
      if (address) URL.revokeObjectURL(address)
    }
  }, [workspace, task.id, file.id, file.url])
  const url = file.url ?? fetched
  const picture = file.type.startsWith("image/")
  return (
    <a
      href={url || undefined}
      download={file.name}
      aria-label={t("Download {{name}}", { name: file.name })}
      className="mt-2 block w-fit max-w-full overflow-hidden rounded-xl border bg-muted hover:border-primary focus-visible:outline-ring"
    >
      {picture && url && (
        // A file from this workspace, at an address only this page has.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="max-h-40 max-w-full object-contain" />
      )}
      <span className="flex items-center gap-2 px-3 py-2 text-xs font-medium">
        <FileText className="size-4 shrink-0" aria-hidden />
        <span className="truncate">{file.name}</span>
        <span className="text-muted-foreground">{fileSize(file.size)}</span>
        <Download className="size-3.5 shrink-0" aria-hidden />
      </span>
    </a>
  )
}
