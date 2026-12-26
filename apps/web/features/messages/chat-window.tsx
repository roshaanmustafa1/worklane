import { ChatSkeleton } from "../dashboard/skeletons"
import {
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  Paperclip,
  SendHorizontal,
  Smile,
  X,
} from "lucide-react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../dashboard/context"
import type { Member } from "../dashboard/model"
import { canWrite } from "../dashboard/modules"
import { Avatar } from "../dashboard/shared"
import { Attachment } from "./attachment"
import { ChatMenu } from "./chat-menu"
import { FILE_LIMIT, messagesProvider, type Chat, type Message } from "./data"
import type { ChatPrefs } from "./prefs"
import { statusText, Typing, type Presence } from "./status"
import {
  chatKey,
  clock,
  ContactAvatar,
  contacts,
  dayLabel,
  type Contact,
} from "./parts"
import { useTranslation } from "react-i18next"

const REFRESH_MS = 4000
const STATUS_MS = 3000
/** Typing stops being reported this long after the last key. */
const IDLE_MS = 4000
const emojis = [..."😀😂😊😍😎🤔😅😢😡👍👎👏🙏💪🔥🎉✅❌💚👀🚀💡📌⏰"]
export const windowClass =
  "pointer-events-auto flex flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-raised"
export const iconButton =
  "grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-ring"

/** The floating window beside the dock: a recipient picker or one chat. */
export function ChatWindow({
  target,
  prefs,
  presence,
  lastTime,
  onSent,
}: {
  target: Chat | "new"
  prefs: ChatPrefs
  presence: Record<string, Presence>
  /** The newest message of the open conversation, if any. */
  lastTime: number | undefined
  onSent: () => void
}) {
  const { t } = useTranslation()
  const { data, openChat } = useWorkspace()
  const [large, setLarge] = useState(false)
  const { people, teams } = contacts(data)
  const contact =
    target === "new"
      ? undefined
      : [...people, ...teams].find((c) => chatKey(c.chat) === chatKey(target))
  // The person or project has gone since the window was opened.
  if (target !== "new" && !contact) return null
  const title = contact?.name ?? t("New message")
  return (
    <section
      aria-label={title}
      className={cn(
        windowClass,
        "fixed inset-x-[5px] bottom-[5px] h-[32rem] max-h-[calc(100svh-5rem)] sm:static",
        large ? "sm:h-[40rem] sm:w-[36rem]" : "sm:w-72",
        "motion-safe:animate-in motion-safe:transition-[width,height] motion-safe:duration-400 motion-safe:ease-out motion-safe:fade-in motion-safe:slide-in-from-bottom-4"
      )}
      onKeyDown={(event) => {
        if (event.key === "Escape") openChat(undefined)
      }}
    >
      <header className="flex h-14 shrink-0 items-center gap-0.5 border-b ps-3 pe-2">
        {contact && (
          <ContactAvatar
            contact={contact}
            className="size-9"
            presence={presence[contact.member?.id ?? ""]}
          />
        )}
        <div className={cn("min-w-0 flex-1", contact ? "ps-2" : "ps-1")}>
          <h2 className="truncate text-sm leading-tight font-semibold">
            {title}
          </h2>
          {contact && (
            <p className="truncate text-xs text-muted-foreground">
              {contact.member
                ? statusText(presence[contact.member.id])
                : contact.detail}
            </p>
          )}
        </div>
        {contact && (
          <ChatMenu
            chat={contact.chat}
            name={contact.name}
            prefs={prefs}
            unread={false}
            lastTime={lastTime}
            onCleared={() => openChat(undefined)}
          />
        )}
        <button
          type="button"
          aria-label={
            large ? t("Make window smaller") : t("Make window larger")
          }
          className={cn(iconButton, "max-sm:hidden")}
          onClick={() => setLarge(!large)}
        >
          {large ? (
            <Minimize2 className="size-4" aria-hidden />
          ) : (
            <Maximize2 className="size-4" aria-hidden />
          )}
        </button>
        <button
          type="button"
          aria-label={t("Close chat")}
          className={iconButton}
          onClick={() => openChat(undefined)}
        >
          <X className="size-4" aria-hidden />
        </button>
      </header>
      {contact ? (
        <Conversation
          key={chatKey(contact.chat)}
          contact={contact}
          prefs={prefs}
          onSent={onSent}
        />
      ) : (
        <Picker all={[...people, ...teams]} presence={presence} />
      )}
    </section>
  )
}

function Picker({
  all,
  presence,
}: {
  all: Contact[]
  presence: Record<string, Presence>
}) {
  const { t } = useTranslation()
  const { openChat } = useWorkspace()
  const [query, setQuery] = useState("")
  const [highlight, setHighlight] = useState(0)
  const found = all.filter((c) =>
    c.name.toLowerCase().includes(query.trim().toLowerCase())
  )
  const current = Math.min(highlight, found.length - 1)
  return (
    <>
      <div className="px-3 pt-3">
        <input
          autoFocus
          role="combobox"
          aria-label={t("Recipient")}
          aria-expanded
          aria-controls="recipients"
          aria-activedescendant={
            found.length ? "to-" + chatKey(found[current]!.chat) : undefined
          }
          placeholder={t("Type a name")}
          className="h-10 w-full rounded-full border border-transparent bg-muted px-4 text-sm transition-colors outline-none focus:border-primary/50 focus:bg-card"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setHighlight(0)
          }}
          onKeyDown={(event) => {
            const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
            if (step && found.length) {
              event.preventDefault()
              setHighlight((current + step + found.length) % found.length)
            } else if (event.key === "Enter" && found.length) {
              event.preventDefault()
              openChat(found[current]!.chat)
            }
          }}
        />
      </div>
      <p className="px-4 pt-4 pb-1 text-[0.6875rem] font-semibold tracking-wider text-muted-foreground uppercase">
        {t("Suggested")}
      </p>
      <ul
        id="recipients"
        role="listbox"
        aria-label={t("Suggested")}
        className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-2"
      >
        {found.map((c, index) => (
          <li
            key={chatKey(c.chat)}
            id={"to-" + chatKey(c.chat)}
            role="option"
            aria-selected={index === current}
            className={cn(
              "flex cursor-pointer items-center gap-3 rounded-xl px-2 py-2",
              index === current && "bg-primary/10"
            )}
            onMouseEnter={() => setHighlight(index)}
            onClick={() => openChat(c.chat)}
          >
            <ContactAvatar
              contact={c}
              className="size-10"
              presence={presence[c.member?.id ?? ""]}
            />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">
                {c.name}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {c.detail}
              </span>
            </span>
          </li>
        ))}
        {!found.length && (
          <li className="px-4 py-3 text-sm text-muted-foreground">
            {t("No match")}
          </li>
        )}
      </ul>
    </>
  )
}

function Conversation({
  contact,
  prefs,
  onSent,
}: {
  contact: Contact
  prefs: ChatPrefs
  onSent: () => void
}) {
  const { t } = useTranslation()
  const { data } = useWorkspace()
  const workspace = data.workspace.id
  const [all, setMessages] = useState<Message[]>()
  const [file, setFile] = useState<File>()
  const [failed, setFailed] = useState(false)
  const [sent, setSent] = useState(0)
  const [draft, setDraft] = useState("")
  const [picking, setPicking] = useState(false)
  const [sending, setSending] = useState(false)
  const [problem, setProblem] = useState("")
  const list = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLTextAreaElement>(null)
  // Follow new messages unless the reader has scrolled up to older ones.
  const follow = useRef(true)
  const [others, setOthers] = useState<{
    typing: string[]
    readAt: string | null
  }>({ typing: [], readAt: null })
  // Changes when I start or stop typing, to report it at once.
  const [pulse, setPulse] = useState(0)
  const lastKey = useRef(0)
  // The object is new on every render; its two ids identify the conversation.
  const chat = contact.chat
  const member = chat && "member" in chat ? chat.member : undefined
  const project = chat && "project" in chat ? chat.project : undefined

  useEffect(() => {
    const target: Chat = member ? { member } : project ? { project } : null
    let active = true
    let busy = false
    function load() {
      if (busy) return
      busy = true
      messagesProvider
        .list(workspace, target)
        .then((next) => {
          if (!active) return
          setMessages(next)
          setFailed(false)
        })
        .catch(() => {
          if (active) setFailed(true)
        })
        .finally(() => (busy = false))
    }
    load()
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") load()
    }, REFRESH_MS)
    return () => {
      active = false
      clearInterval(timer)
    }
  }, [workspace, member, project, sent])

  // Without what this person deleted from their own view.
  const cleared = prefs.flags(chat).cleared ?? 0
  const messages = all?.filter((m) => m.time > cleared)
  const newest = messages?.at(-1)
  const newestId = newest?.id
  const newestTime = newest?.time
  useLayoutEffect(() => {
    const view = list.current
    if (view && follow.current) view.scrollTop = view.scrollHeight
  }, [newestId])
  useEffect(() => {
    const target: Chat = member ? { member } : project ? { project } : null
    let active = true
    function report() {
      const visible = document.visibilityState === "visible"
      messagesProvider
        .status(workspace, {
          chat: target,
          typing: Date.now() - lastKey.current < IDLE_MS,
          // Seen only if the window could actually be looked at.
          readAt: visible ? newestTime : undefined,
        })
        .then((next) => {
          if (active) setOthers(next)
        })
        .catch(() => {})
    }
    report()
    const timer = setInterval(report, STATUS_MS)
    return () => {
      active = false
      clearInterval(timer)
    }
  }, [workspace, member, project, newestTime, pulse])
  const typing = others.typing.length
  useLayoutEffect(() => {
    const view = list.current
    if (view && follow.current) view.scrollTop = view.scrollHeight
  }, [typing])
  const mine = messages?.findLast((m) => m.from === data.viewer.id)
  const seen = mine && others.readAt && Date.parse(others.readAt) >= mine.time

  function type(text: string) {
    const was = Date.now() - lastKey.current < IDLE_MS
    lastKey.current = text ? Date.now() : 0
    setDraft(text)
    if (was !== Boolean(text)) setPulse((n) => n + 1)
  }

  const key = chatKey(chat)
  useEffect(() => {
    if (newestTime !== undefined)
      prefs.seen(member ? { member } : project ? { project } : null, newestTime)
    // prefs is new on every render; only a newer message matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, newestTime])

  async function send() {
    const body = draft.trim()
    if ((!body && !file) || sending) return
    setSending(true)
    setProblem("")
    try {
      await messagesProvider.send(workspace, data.viewer.id, chat, body, file)
      type("")
      setFile(undefined)
      follow.current = true
      setSent((n) => n + 1)
      onSent()
    } catch (reason) {
      setProblem(
        reason instanceof Error
          ? reason.message
          : t("Could not send. Try again.")
      )
    } finally {
      setSending(false)
    }
  }

  function attach(input: HTMLInputElement) {
    const picked = input.files?.[0]
    // Lets the same file be chosen again.
    input.value = ""
    if (!picked) return
    if (!picked.size || picked.size > FILE_LIMIT) {
      setProblem(t("Attach a file of up to 2 MB."))
      return
    }
    setProblem("")
    setFile(picked)
    box.current?.focus()
  }

  const author = (id: string): Member =>
    data.members.find((m) => m.id === id) ?? {
      id,
      name: t("Former member"),
      role: "Member",
    }

  return (
    <>
      <div
        ref={list}
        role="log"
        aria-label={t("Messages with {{name}}", { name: contact.name })}
        tabIndex={0}
        className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 py-2 focus-visible:outline-ring"
        onScroll={(event) => {
          const view = event.currentTarget
          follow.current =
            view.scrollHeight - view.scrollTop - view.clientHeight < 80
        }}
      >
        {/* A short chat sits just above the box, not at the far top. */}
        <div className="mt-auto">
          {!messages && !failed && <ChatSkeleton />}
          {!messages?.length && (messages || failed) && (
            <p className="py-4 text-center text-sm text-muted-foreground">
              {messages
                ? t("No messages yet. Say hello.")
                : t("Could not load messages.")}
            </p>
          )}
          {messages?.map((message, index) => {
            const previous = messages[index - 1]
            const day = dayLabel(message.time)
            const newDay = !previous || dayLabel(previous.time) !== day
            const sender = author(message.from)
            // Messages in a row from one person form one group.
            const first = newDay || previous?.from !== message.from
            const own = message.from === data.viewer.id
            const next = messages[index + 1]
            const last =
              !next || next.from !== message.from || dayLabel(next.time) !== day
            return (
              <div key={message.id} className={first ? "mt-2" : "mt-0.5"}>
                {newDay && (
                  <p className="mx-auto mb-2 w-fit rounded-full bg-muted px-3 py-0.5 text-[0.6875rem] font-medium text-muted-foreground">
                    {day}
                  </p>
                )}
                <div
                  className={cn("flex items-end gap-2", own && "justify-end")}
                >
                  {!own &&
                    (last ? (
                      <Avatar member={sender} className="size-7" />
                    ) : (
                      <span aria-hidden className="w-7 shrink-0" />
                    ))}
                  <div
                    className={cn(
                      "flex max-w-[80%] min-w-0 flex-col gap-1",
                      own ? "items-end" : "items-start"
                    )}
                  >
                    {own ? (
                      <span className="sr-only">{t("You")}</span>
                    ) : (
                      <span
                        className={
                          // A private chat already names the other person.
                          first && !member
                            ? "px-1 text-xs font-semibold text-muted-foreground"
                            : "sr-only"
                        }
                      >
                        {sender.name}
                      </span>
                    )}
                    {message.body !== message.attachment?.name && (
                      <p
                        className={cn(
                          "rounded-2xl px-3 py-2 text-sm break-words whitespace-pre-wrap",
                          own
                            ? "rounded-ee-md bg-primary text-primary-foreground"
                            : "rounded-es-md bg-muted"
                        )}
                      >
                        {message.body}
                      </p>
                    )}
                    {message.attachment && (
                      <Attachment workspace={workspace} message={message} />
                    )}
                  </div>
                </div>
                {last && (
                  <p
                    className={cn(
                      "mt-0.5 text-[0.6875rem] text-muted-foreground",
                      own ? "text-end" : "ps-9"
                    )}
                  >
                    <time dateTime={new Date(message.time).toISOString()}>
                      {clock(message.time)}
                    </time>
                    {member && message.id === mine?.id && (
                      <span>{" · " + t(seen ? "Seen" : "Sent")}</span>
                    )}
                  </p>
                )}
              </div>
            )
          })}
          {others.typing.map((id) => (
            <div key={id} className="mt-3">
              <Typing member={author(id)} />
            </div>
          ))}
        </div>
      </div>
      {!canWrite(data.viewer.role) ? (
        <p className="border-t p-3 text-center text-sm text-muted-foreground">
          {t("Your role can read messages but not send them.")}
        </p>
      ) : (
        <form
          className="shrink-0 p-3 pt-1"
          onSubmit={(event) => {
            event.preventDefault()
            void send()
          }}
        >
          {(problem || (failed && messages)) && (
            <p role="alert" className="px-1 pb-1.5 text-xs text-destructive">
              {problem || t("New messages could not be loaded. Retrying.")}
            </p>
          )}
          <div className="rounded-2xl border border-input transition-colors focus-within:border-primary/60">
            <textarea
              ref={box}
              autoFocus
              aria-label={t("Message {{name}}", { name: contact.name })}
              placeholder={t("Write a message…")}
              rows={2}
              maxLength={4000}
              value={draft}
              className="block field-sizing-content max-h-32 w-full resize-none bg-transparent px-3 pt-2.5 pb-1 text-sm outline-none"
              onChange={(event) => type(event.target.value)}
              onKeyDown={(event) => {
                // Shift+Enter adds a line; Enter while composing picks a word.
                if (
                  event.key === "Enter" &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault()
                  void send()
                }
              }}
            />
            {file && (
              <p className="mx-2 mb-1 flex items-center gap-2 rounded-lg bg-muted px-2.5 py-1.5 text-xs">
                <Paperclip className="size-3.5 shrink-0" aria-hidden />
                <span className="min-w-0 flex-1 truncate">{file.name}</span>
                <button
                  type="button"
                  aria-label={t("Remove {{name}}", { name: file.name })}
                  className="cursor-pointer focus-visible:outline-ring"
                  onClick={() => setFile(undefined)}
                >
                  <X className="size-3.5" aria-hidden />
                </button>
              </p>
            )}
            {picking && (
              <div className="grid grid-cols-8 gap-0.5 border-t p-2">
                {emojis.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    className="cursor-pointer rounded p-1 text-lg hover:bg-muted focus-visible:outline-ring"
                    onClick={() => {
                      setDraft((text) => text + emoji)
                      setPicking(false)
                      box.current?.focus()
                    }}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
            <div className="flex items-center gap-0.5 p-1.5">
              {(
                [
                  ["Add a photo or GIF", "image/*", ImageIcon],
                  ["Attach a file", undefined, Paperclip],
                ] as const
              ).map(([label, accept, Icon]) => (
                <label
                  key={label}
                  title={t(label)}
                  className={cn(iconButton, "focus-within:outline-2")}
                >
                  <Icon className="size-4.5" aria-hidden />
                  <input
                    type="file"
                    accept={accept}
                    aria-label={t(label)}
                    className="sr-only"
                    onChange={(event) => attach(event.currentTarget)}
                  />
                </label>
              ))}
              <button
                type="button"
                aria-label={t("Add emoji")}
                aria-expanded={picking}
                className={iconButton}
                onClick={() => setPicking(!picking)}
              >
                <Smile className="size-4.5" aria-hidden />
              </button>
              <Button
                type="submit"
                size="sm"
                aria-label={t("Send")}
                title={t("Send")}
                className="ms-auto size-8 rounded-full p-0"
                disabled={sending || (!draft.trim() && !file)}
              >
                <SendHorizontal className="size-4" aria-hidden />
              </Button>
            </div>
          </div>
        </form>
      )}
    </>
  )
}
