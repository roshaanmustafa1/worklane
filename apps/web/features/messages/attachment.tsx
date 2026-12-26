import { Download, FileText } from "lucide-react"
import { useEffect, useState } from "react"
import { messagesProvider, type Message } from "./data"
import { useTranslation } from "react-i18next"

const size = (bytes: number) =>
  bytes < 1024 * 1024
    ? Math.max(1, Math.round(bytes / 1024)) + " KB"
    : (bytes / (1024 * 1024)).toFixed(1) + " MB"

/** An image shown in the chat, or a file to download. */
export function Attachment({
  workspace,
  message,
}: {
  workspace: string
  message: Message
}) {
  const { t } = useTranslation()
  const file = message.attachment!
  const image = file.type.startsWith("image/")
  const [url, setUrl] = useState<string>()
  const [failed, setFailed] = useState(false)
  const id = message.id
  useEffect(() => {
    let active = true
    let made: string | undefined
    messagesProvider
      .file(workspace, id)
      .then((blob) => {
        if (!active) return
        made = URL.createObjectURL(blob)
        setUrl(made)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
      if (made) URL.revokeObjectURL(made)
    }
  }, [workspace, id])

  if (failed)
    return (
      <p className="text-xs text-destructive">
        {t("Could not load")} {file.name}.
      </p>
    )
  return (
    <a
      href={url}
      download={file.name}
      className="mt-1 block w-fit max-w-full rounded-lg border bg-card focus-visible:outline-ring"
    >
      {image && url ? (
        // A blob address, which the Next image loader cannot fetch.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={file.name}
          className="max-h-48 max-w-full rounded-lg object-contain"
        />
      ) : (
        <span className="flex items-center gap-2 px-3 py-2 text-sm">
          <FileText className="size-5 shrink-0" aria-hidden />
          <span className="min-w-0">
            <span className="block truncate font-medium">{file.name}</span>
            <span className="block text-xs text-muted-foreground">
              {size(file.size)}
            </span>
          </span>
          <Download className="size-4 shrink-0" aria-hidden />
        </span>
      )}
    </a>
  )
}
