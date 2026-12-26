import { Bold, FileUp, ImagePlus, Italic, List, X } from "lucide-react"
import { useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { connected } from "../api/client"
import { useWorkspace } from "../dashboard/context"
import type { NewFile, Task } from "../dashboard/model"
import { canWrite } from "../dashboard/modules"
import { ACCEPTED, fileSize, readFiles } from "./files"
import { useTaskAction } from "./use-task-action"

/** Marks a line of a comment that stands for one of the task's files. */
export const FILE_MARK = "📎 "

const tool =
  "grid size-6 cursor-pointer place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-ring focus-within:ring-2 focus-within:ring-ring"

const TOOLS = [
  ["Bold", Bold, "**", false],
  ["Italic", Italic, "_", false],
  ["Bulleted list", List, "- ", true],
] as const

export function CommentEditor({ task }: { task: Task }) {
  const { t } = useTranslation()
  const { data, save } = useWorkspace()
  const [body, setBody] = useState("")
  const [files, setFiles] = useState<NewFile[]>([])
  const [problem, setProblem] = useState("")
  const [sending, setSending] = useState(false)
  const { commit, pending, error } = useTaskAction()
  const field = useRef<HTMLTextAreaElement>(null)
  const busy = pending || sending

  /** Puts marks around the selected words, or at the start of their lines. */
  function format(mark: string, lines = false) {
    const input = field.current
    if (!input) return
    const { selectionStart: from, selectionEnd: to } = input
    const start = lines ? body.lastIndexOf("\n", from - 1) + 1 : from
    const chosen = body.slice(start, to)
    const next = lines
      ? chosen.replace(/^/gm, mark)
      : mark + (chosen || t("text")) + mark
    setBody(body.slice(0, start) + next + body.slice(to))
    requestAnimationFrame(() => {
      input.focus()
      const end = start + next.length
      if (lines) input.setSelectionRange(end, end)
      else input.setSelectionRange(start + mark.length, end - mark.length)
    })
  }

  async function choose(input: HTMLInputElement) {
    if (!input.files?.length) return
    setProblem("")
    try {
      const ready = await readFiles(input.files)
      setFiles((held) => [...held, ...ready])
    } catch (reason) {
      setProblem(
        t(reason instanceof Error ? reason.message : "Could not read it.")
      )
    }
    input.value = ""
  }

  async function send() {
    if (busy || (!body.trim() && !files.length)) return
    setProblem("")
    setSending(true)
    // One file a request, so each stays within the server's size limit.
    const waiting = [...files]
    while (waiting.length) {
      const message = await save(
        { type: "attach", id: task.id, files: [waiting[0]!] },
        true
      )
      if (message) {
        setProblem(t(message))
        setSending(false)
        return
      }
      const sent = waiting.shift()!
      setFiles([...waiting])
      setBody((text) => (text ? text + "\n" : "") + FILE_MARK + sent.name)
    }
    setSending(false)
    const text = [
      body.trim(),
      ...files.map((file) => FILE_MARK + file.name),
    ].filter(Boolean)
    commit({ type: "comment", id: task.id, body: text.join("\n") }, () =>
      setBody("")
    )
  }

  const picker = (accept: string, label: string, Icon: typeof ImagePlus) => (
    <label className={tool} title={label}>
      <Icon className="size-3.5" aria-hidden />
      <input
        type="file"
        multiple
        accept={accept}
        aria-label={label}
        className="sr-only"
        disabled={busy}
        onChange={(event) => void choose(event.currentTarget)}
      />
    </label>
  )

  return (
    <form
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault()
        void send()
      }}
    >
      <label htmlFor="task-comment" className="block text-sm font-medium">
        {t("Comment as")} {data.viewer.name}
      </label>
      <div className="overflow-hidden rounded-2xl border bg-muted focus-within:border-primary">
        <div className="flex items-center gap-0.5 border-b bg-card px-1.5 py-0.5">
          {TOOLS.map(([label, Icon, mark, lines]) => (
            <button
              key={label}
              type="button"
              className={tool}
              title={t(label)}
              aria-label={t(label)}
              disabled={busy}
              onClick={() => format(mark, lines)}
            >
              <Icon className="size-3.5" aria-hidden />
            </button>
          ))}
          {canWrite(data.viewer.role) && (
            <>
              <span className="mx-1 h-4 w-px bg-border" aria-hidden />
              {picker("image/*", t("Add image"), ImagePlus)}
              {picker(ACCEPTED, t("Add document"), FileUp)}
            </>
          )}
        </div>
        <textarea
          ref={field}
          id="task-comment"
          rows={3}
          maxLength={3500}
          value={body}
          disabled={busy}
          onChange={(event) => setBody(event.target.value)}
          placeholder={t("Share an update…")}
          className="block w-full resize-y bg-transparent px-3 py-2.5 text-sm outline-none"
        />
        {files.length > 0 && (
          <ul className="flex flex-wrap gap-2 px-2 pb-2">
            {files.map((file, index) => (
              <li
                key={index}
                className="flex max-w-full items-center gap-2 rounded-xl border bg-card py-1 ps-1 pe-2 text-xs"
              >
                {file.type.startsWith("image/") ? (
                  // The chosen file itself, not yet saved anywhere.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={file.url}
                    alt=""
                    className="size-8 rounded-lg object-cover"
                  />
                ) : (
                  <FileUp className="ms-2 size-4" aria-hidden />
                )}
                <span className="max-w-40 truncate">{file.name}</span>
                <span className="text-muted-foreground">
                  {fileSize(file.size)}
                </span>
                <button
                  type="button"
                  aria-label={t("Remove {{name}}", { name: file.name })}
                  disabled={busy}
                  onClick={() => setFiles(files.filter((_, i) => i !== index))}
                  className="cursor-pointer rounded-full p-0.5 hover:bg-muted focus-visible:outline-ring"
                >
                  <X className="size-3.5" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {connected
            ? t("Everyone in this workspace can read comments.")
            : t("Comments are saved in this browser demo.")}
        </p>
        <Button
          type="submit"
          disabled={busy || (!body.trim() && !files.length)}
        >
          {busy ? t("Posting…") : t("Post comment")}
        </Button>
      </div>
      {(problem || error) && (
        <p role="alert" className="text-sm text-destructive">
          {problem || error}
        </p>
      )}
    </form>
  )
}
