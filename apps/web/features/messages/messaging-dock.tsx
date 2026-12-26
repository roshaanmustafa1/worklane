import {
  ChevronDown,
  ChevronUp,
  MoreHorizontal,
  Search,
  SquarePen,
  Star,
  BellOff,
} from "lucide-react"
import { useEffect, useState } from "react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../dashboard/context"
import { Avatar } from "../dashboard/shared"
import { ChatMenu } from "./chat-menu"
import { ChatWindow, iconButton, windowClass } from "./chat-window"
import { useChatPrefs } from "./prefs"
import { messagesProvider, type Chat, type Recent } from "./data"
import { chatKey, ContactAvatar, contacts, listTime } from "./parts"
import { PresenceDot, type Presence } from "./status"
import { useTranslation } from "react-i18next"

const REFRESH_MS = 4000
const HEARTBEAT_MS = 20_000
const tabs = ["Direct", "Teams", "Archived"] as const

/** The messaging bar in the corner of every page, with its chat window. */
export function MessagingDock() {
  const { t } = useTranslation()
  const { data, navigate, chat, openChat, dock, setDock } = useWorkspace()
  const workspace = data.workspace.id
  const viewer = data.viewer.id
  const prefs = useChatPrefs(
    "worklane:messages:prefs:" + workspace + ":" + viewer
  )
  const [recent, setRecent] = useState<Recent[]>([])
  const [sent, setSent] = useState(0)
  const [tab, setTab] = useState<(typeof tabs)[number]>("Direct")
  const [query, setQuery] = useState("")
  const [presence, setPresence] = useState<Record<string, Presence>>({})

  // Also while the tab is in the background: the person is still online.
  useEffect(() => {
    let active = true
    function beat() {
      messagesProvider
        .status(workspace)
        .then((next) => {
          if (active) setPresence(next.presence)
        })
        .catch(() => {})
    }
    beat()
    const timer = setInterval(beat, HEARTBEAT_MS)
    return () => {
      active = false
      clearInterval(timer)
    }
  }, [workspace])

  useEffect(() => {
    let active = true
    function load() {
      messagesProvider
        .recent(workspace, viewer)
        .then((next) => {
          if (active) setRecent(next)
        })
        // The open conversation reports connection problems.
        .catch(() => {})
    }
    load()
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") load()
    }, REFRESH_MS)
    return () => {
      active = false
      clearInterval(timer)
    }
  }, [workspace, viewer, sent])

  const newestOf = (target: Chat) =>
    recent.find((r) => chatKey(r.chat) === chatKey(target))?.last
  /** The newest message this person has not deleted. */
  const lastOf = (target: Chat) => {
    const last = newestOf(target)
    return last && last.time > (prefs.flags(target).cleared ?? 0)
      ? last
      : undefined
  }
  const isUnread = (target: Chat) => {
    const flags = prefs.flags(target)
    if (flags.unread) return true
    const last = lastOf(target)
    return Boolean(
      !flags.muted &&
      last &&
      last.from !== viewer &&
      last.time > (flags.read ?? prefs.since)
    )
  }
  const { people, teams } = contacts(data)
  const unread = [...people, ...teams].filter((c) => isUnread(c.chat)).length
  const needle = query.trim().toLowerCase()
  // Newest conversations first; the rest keep their order below them.
  const starred = (c: { chat: Chat }) => Number(!!prefs.flags(c.chat).starred)
  const inTab =
    tab === "Archived"
      ? [...people, ...teams].filter((c) => prefs.flags(c.chat).archived)
      : (tab === "Direct" ? people : teams).filter(
          (c) => !prefs.flags(c.chat).archived
        )
  const rows = inTab
    .filter((c) => c.name.toLowerCase().includes(needle))
    .sort(
      (a, b) =>
        starred(b) - starred(a) ||
        (lastOf(b.chat)?.time ?? 0) - (lastOf(a.chat)?.time ?? 0)
    )

  return (
    <div className="pointer-events-none fixed end-[5px] bottom-[5px] z-20 flex items-end gap-[5px]">
      {chat !== undefined && (
        <ChatWindow
          target={chat}
          prefs={prefs}
          presence={presence}
          lastTime={chat === "new" ? undefined : newestOf(chat)?.time}
          onSent={() => setSent((n) => n + 1)}
        />
      )}
      <section
        aria-label={t("Messaging")}
        className={cn(
          windowClass,
          "w-72 motion-safe:transition-[height] motion-safe:duration-400 motion-safe:ease-out",
          // Both heights are fixed, so that opening and closing can animate.
          // Closed on a phone, it stays narrow so it covers less of the board.
          dock ? "h-[36rem] max-h-[calc(100svh-5rem)]" : "h-[58px] max-sm:w-52",
          // A chat takes the whole width of a phone.
          chat !== undefined && "max-sm:hidden"
        )}
      >
        <header
          className={cn(
            "flex h-14 shrink-0 items-center gap-0.5 ps-3 pe-2",
            dock && "border-b"
          )}
        >
          <button
            type="button"
            aria-expanded={dock}
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 self-stretch text-start focus-visible:outline-ring"
            onClick={() => setDock(!dock)}
          >
            <span className="relative shrink-0">
              <Avatar member={data.viewer} />
              <PresenceDot online />
            </span>
            <span className="text-[0.9375rem] font-semibold tracking-tight">
              {t("Messaging")}
            </span>
            {unread > 0 && (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[0.6875rem] font-semibold text-primary-foreground tabular-nums">
                {unread}
                <span className="sr-only"> {t("unread conversations")}</span>
              </span>
            )}
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={t("Messaging options")}
              className={cn(iconButton, !dock && "max-sm:hidden")}
            >
              <MoreHorizontal className="size-4" aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={prefs.readAll}>
                {t("Mark all as read")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate("Team")}>
                {t("Add team member")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <button
            type="button"
            aria-label={t("New message")}
            title={t("New message")}
            className={cn(iconButton, !dock && "max-sm:hidden")}
            onClick={() => openChat("new")}
          >
            <SquarePen className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            aria-label={dock ? t("Collapse messaging") : t("Expand messaging")}
            className={iconButton}
            onClick={() => setDock(!dock)}
          >
            {dock ? (
              <ChevronDown className="size-4" aria-hidden />
            ) : (
              <ChevronUp className="size-4" aria-hidden />
            )}
          </button>
        </header>
        {/* Always rendered, so it slides out of sight instead of vanishing. */}
        <div inert={!dock} className="flex min-h-0 flex-1 flex-col">
          <div className="relative shrink-0 px-3 pt-3">
            <Search
              aria-hidden
              className="pointer-events-none absolute start-6 top-5.5 size-4 text-muted-foreground"
            />
            <input
              type="search"
              aria-label={t("Search messages")}
              placeholder={t("Search messages")}
              className="h-9 w-full rounded-full border border-transparent bg-muted ps-10 pe-4 text-sm transition-colors outline-none focus:border-primary/50 focus:bg-card"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div className="m-3 mb-2 flex shrink-0 rounded-full bg-muted p-1">
            {tabs.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={tab === name}
                className="flex-1 cursor-pointer rounded-full py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-ring aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-sm"
                onClick={() => setTab(name)}
              >
                {t(name)}
              </button>
            ))}
          </div>
          <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-2">
            {rows.map((contact) => {
              const last = lastOf(contact.chat)
              const fresh = isUnread(contact.chat)
              return (
                <li key={chatKey(contact.chat)} className="group relative">
                  <button
                    type="button"
                    className={cn(
                      "flex w-full cursor-pointer items-center gap-3 rounded-xl px-2 py-2.5 text-start transition-colors hover:bg-muted focus-visible:outline-ring",
                      chat !== undefined &&
                        chat !== "new" &&
                        chatKey(chat) === chatKey(contact.chat) &&
                        "bg-primary/10 hover:bg-primary/10"
                    )}
                    onClick={() => openChat(contact.chat)}
                  >
                    <ContactAvatar
                      contact={contact}
                      className="size-11"
                      presence={presence[contact.member?.id ?? ""]}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-2">
                        <span
                          className={cn(
                            "min-w-0 flex-1 truncate text-sm font-medium",
                            fresh && "font-bold"
                          )}
                        >
                          {contact.name}
                        </span>
                        {prefs.flags(contact.chat).starred && (
                          <span title={t("Starred")}>
                            <Star className="size-3" aria-hidden />
                            <span className="sr-only">{t("Starred")}</span>
                          </span>
                        )}
                        {prefs.flags(contact.chat).muted && (
                          <span title={t("Muted")}>
                            <BellOff className="size-3" aria-hidden />
                            <span className="sr-only">{t("Muted")}</span>
                          </span>
                        )}
                        {last && (
                          <span className="shrink-0 text-[0.6875rem] text-muted-foreground tabular-nums">
                            {listTime(last.time)}
                          </span>
                        )}
                      </span>
                      <span className="flex items-center gap-2">
                        <span
                          className={cn(
                            "min-w-0 flex-1 truncate text-xs text-muted-foreground",
                            fresh && "font-semibold text-foreground"
                          )}
                        >
                          {last
                            ? (last.from === viewer
                                ? t("You")
                                : (data.members
                                    .find((m) => m.id === last.from)
                                    ?.name.split(" ")[0] ??
                                  t("Former member"))) +
                              ": " +
                              last.body
                            : contact.detail}
                        </span>
                        {fresh && (
                          <span className="size-2.5 shrink-0 rounded-full bg-primary">
                            <span className="sr-only">{t("Unread")}</span>
                          </span>
                        )}
                      </span>
                    </span>
                  </button>
                  <ChatMenu
                    chat={contact.chat}
                    name={contact.name}
                    prefs={prefs}
                    unread={fresh}
                    lastTime={newestOf(contact.chat)?.time}
                    onCleared={() => {
                      if (
                        chat !== undefined &&
                        chat !== "new" &&
                        chatKey(chat) === chatKey(contact.chat)
                      )
                        openChat(undefined)
                    }}
                    className="absolute end-2 top-1.5 border bg-card opacity-0 shadow-sm group-hover:opacity-100 focus-visible:opacity-100 data-popup-open:opacity-100 [@media(hover:none)]:opacity-100"
                  />
                </li>
              )
            })}
            {!rows.length && (
              <li className="px-4 py-6 text-center text-sm text-muted-foreground">
                {needle ? t("No match") : t("No one else is here yet.")}
              </li>
            )}
          </ul>
        </div>
      </section>
    </div>
  )
}
