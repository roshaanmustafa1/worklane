import {
  ArrowLeft,
  Folder,
  MessageSquarePlus,
  MoreVertical,
  SendHorizontal,
  Users,
} from "lucide-react"
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { useWorkspace } from "../dashboard/context"
import type { Member, Project } from "../dashboard/model"
import { canWrite, roleName } from "../dashboard/modules"
import { Avatar } from "../dashboard/shared"
import { messagesProvider, type Chat, type Message, type Recent } from "./data"

const REFRESH_MS = 4000
// What is left of the screen under the top bar and around the page padding.
const height = "h-[calc(100svh-106px)] min-h-96 sm:h-[calc(100svh-122px)]"
const bar = "flex h-16 shrink-0 items-center gap-3 border-b px-4"
const round =
  "grid size-10 shrink-0 cursor-pointer place-items-center rounded-full focus-visible:outline-ring"
const solid = {
  success: "bg-emerald-700",
  info: "bg-blue-600",
  warning: "bg-amber-700",
}

function dayLabel(time: number) {
  const day = new Date(time).toDateString()
  if (day === new Date().toDateString()) return "Today"
  if (day === new Date(Date.now() - 86_400_000).toDateString())
    return "Yesterday"
  return new Date(time).toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
  })
}
const clock = (time: number) =>
  new Date(time).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  })
const listTime = (time: number) =>
  dayLabel(time) === "Today" ? clock(time) : dayLabel(time)

const chatKey = (chat: Chat) =>
  !chat ? "team" : "member" in chat ? chat.member : chat.project

function TeamAvatar() {
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
      <Users className="size-4.5" aria-hidden />
    </span>
  )
}
function ProjectAvatar({ project }: { project: Project }) {
  return (
    <span
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-full text-white",
        solid[project.accent]
      )}
    >
      <Folder className="size-4.5" aria-hidden />
    </span>
  )
}

function Row({
  icon,
  title,
  detail,
  time,
  on,
  onClick,
}: {
  icon: ReactNode
  title: string
  detail?: string
  time?: number
  on?: boolean
  onClick: () => void
}) {
  return (
    <li>
      <button
        type="button"
        aria-current={on ? "true" : undefined}
        className={cn(
          "flex w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2.5 text-start transition-colors hover:bg-muted focus-visible:outline-ring",
          on && "bg-accent hover:bg-accent"
        )}
        onClick={onClick}
      >
        {icon}
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-2">
            <span className="min-w-0 flex-1 truncate text-sm font-semibold">
              {title}
            </span>
            {time !== undefined && (
              <span className="shrink-0 text-xs text-muted-foreground">
                {listTime(time)}
              </span>
            )}
          </span>
          {detail && (
            <span className="block truncate text-xs text-muted-foreground">
              {detail}
            </span>
          )}
        </span>
      </button>
    </li>
  )
}

/** A chat list beside the open team, project or one-to-one conversation. */
export function MessagesView() {
  const { data, navigate, chat, openChat } = useWorkspace()
  const workspace = data.workspace.id
  const viewer = data.viewer.id
  // The list column shows chats, or one of the two "new chat" steps.
  const [step, setStep] = useState<"chats" | "new" | "teams">("chats")
  const [recent, setRecent] = useState<Recent[]>([])
  const [sent, setSent] = useState(0)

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

  const others = data.members.filter((m) => m.id !== viewer)
  const projects = data.projects.filter((p) => !p.archived)
  const memberOf = (c: Chat) =>
    c && "member" in c ? others.find((m) => m.id === c.member) : undefined
  const projectOf = (c: Chat) =>
    c && "project" in c ? projects.find((p) => p.id === c.project) : undefined
  // A chat whose person or project has gone falls back to the team.
  const partner = memberOf(chat)
  const project = projectOf(chat)
  const open: Chat = partner
    ? { member: partner.id }
    : project
      ? { project: project.id }
      : null
  const lastOf = (c: Chat) =>
    recent.find((r) => chatKey(r.chat) === chatKey(c))?.last
  const preview = (last: Message | undefined, fallback: string) =>
    last ? (last.from === viewer ? "You: " : "") + last.body : fallback

  // The whole team stays on top; the rest follow by their newest message.
  const started = recent
    .map((r) => r.chat)
    .filter((c) => memberOf(c) || projectOf(c))
  if (open && !started.some((c) => chatKey(c) === chatKey(open)))
    started.push(open)
  started.sort(
    (a, b) => (lastOf(b)?.time ?? Infinity) - (lastOf(a)?.time ?? Infinity)
  )

  function pick(next: Chat) {
    openChat(next)
    setStep("chats")
  }
  function chatRow(c: Chat) {
    const last = lastOf(c)
    const member = memberOf(c)
    const group = projectOf(c)
    return (
      <Row
        key={chatKey(c)}
        icon={
          member ? (
            <Avatar member={member} className="size-10" />
          ) : group ? (
            <ProjectAvatar project={group} />
          ) : (
            <TeamAvatar />
          )
        }
        title={member?.name ?? group?.name ?? "Team chat"}
        detail={preview(
          last,
          member ? roleName(member.role) : group ? "Project team" : "Whole team"
        )}
        {...(last ? { time: last.time } : {})}
        on={chatKey(c) === chatKey(open)}
        onClick={() => pick(c)}
      />
    )
  }

  return (
    <section
      aria-label="Messages"
      className={cn(
        height,
        "flex flex-col overflow-hidden rounded-xl border bg-card shadow-panel md:flex-row"
      )}
    >
      <div className="flex max-h-[45%] min-h-0 shrink-0 flex-col border-b md:max-h-none md:w-80 md:border-e md:border-b-0">
        {step === "chats" ? (
          <div className={bar}>
            <h1 className="flex-1 text-xl font-semibold tracking-tight">
              Chats
            </h1>
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label="Chat options"
                className={cn(round, "hover:bg-muted")}
              >
                <MoreVertical className="size-5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => navigate("Team")}>
                  Add team member
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <button
              type="button"
              aria-label="New chat"
              title="New chat"
              className={cn(
                round,
                "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90"
              )}
              onClick={() => setStep("new")}
            >
              <MessageSquarePlus className="size-5" aria-hidden />
            </button>
          </div>
        ) : (
          <div className={bar}>
            <button
              type="button"
              aria-label="Back"
              className={cn(round, "hover:bg-muted")}
              onClick={() => setStep(step === "teams" ? "new" : "chats")}
            >
              <ArrowLeft className="size-5" aria-hidden />
            </button>
            <h1 className="text-base font-semibold">
              {step === "teams" ? "Team chats" : "New chat"}
            </h1>
          </div>
        )}
        <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto p-2">
          {step === "chats" && (
            <>
              {chatRow(null)}
              {started.map(chatRow)}
            </>
          )}
          {step === "new" && (
            <>
              <Row
                icon={<TeamAvatar />}
                title="Team chat"
                detail="Choose a team"
                onClick={() => setStep("teams")}
              />
              <li className="px-2.5 pt-3 pb-1 text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                Members
              </li>
              {others.map((member) => (
                <Row
                  key={member.id}
                  icon={<Avatar member={member} className="size-10" />}
                  title={member.name}
                  detail={roleName(member.role)}
                  onClick={() => pick({ member: member.id })}
                />
              ))}
              {!others.length && (
                <li className="space-y-3 px-2.5 py-4 text-center">
                  <p className="text-sm text-muted-foreground">
                    No one else is in this workspace yet.
                  </p>
                  <Button size="sm" onClick={() => navigate("Team")}>
                    Add team member
                  </Button>
                </li>
              )}
            </>
          )}
          {step === "teams" && (
            <>
              <Row
                icon={<TeamAvatar />}
                title="Whole team"
                detail="Everyone in the workspace"
                onClick={() => pick(null)}
              />
              {projects.map((p) => (
                <Row
                  key={p.id}
                  icon={<ProjectAvatar project={p} />}
                  title={p.name}
                  detail="Project team"
                  onClick={() => pick({ project: p.id })}
                />
              ))}
            </>
          )}
        </ul>
      </div>
      <Conversation
        key={chatKey(open)}
        chat={open}
        icon={
          partner ? (
            <Avatar member={partner} className="size-10" />
          ) : project ? (
            <ProjectAvatar project={project} />
          ) : (
            <TeamAvatar />
          )
        }
        title={partner?.name ?? (project ? project.name : "Team chat")}
        subtitle={
          partner
            ? "Only the two of you can see this"
            : project
              ? "Project team chat, visible to the workspace"
              : data.members.length +
                (data.members.length === 1 ? " member" : " members")
        }
        onSent={() => setSent((n) => n + 1)}
      />
    </section>
  )
}

function Conversation({
  chat,
  icon,
  title,
  subtitle,
  onSent,
}: {
  chat: Chat
  icon: ReactNode
  title: string
  subtitle: string
  onSent: () => void
}) {
  const { data } = useWorkspace()
  const workspace = data.workspace.id
  const [messages, setMessages] = useState<Message[]>()
  const [failed, setFailed] = useState(false)
  const [sent, setSent] = useState(0)
  const [draft, setDraft] = useState("")
  const [sending, setSending] = useState(false)
  const [problem, setProblem] = useState("")
  const list = useRef<HTMLDivElement>(null)
  // Follow new messages unless the reader has scrolled up to older ones.
  const follow = useRef(true)
  // The object is new on every render; its two ids identify the conversation.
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

  const newest = messages?.at(-1)?.id
  useLayoutEffect(() => {
    const box = list.current
    if (box && follow.current) box.scrollTop = box.scrollHeight
  }, [newest])

  async function send() {
    const body = draft.trim()
    if (!body || sending) return
    setSending(true)
    setProblem("")
    try {
      await messagesProvider.send(workspace, data.viewer.id, chat, body)
      setDraft("")
      follow.current = true
      setSent((n) => n + 1)
      onSent()
    } catch (reason) {
      setProblem(
        reason instanceof Error ? reason.message : "Could not send. Try again."
      )
    } finally {
      setSending(false)
    }
  }

  const author = (id: string): Member =>
    data.members.find((m) => m.id === id) ?? {
      id,
      name: "Former member",
      role: "Member",
    }

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className={bar}>
        {icon}
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold">{title}</h2>
          <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
        </div>
      </header>
      <div
        ref={list}
        role="log"
        aria-label={"Messages with " + title}
        tabIndex={0}
        className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-muted/40 p-4 focus-visible:outline-ring sm:px-6"
        onScroll={(e) => {
          const box = e.currentTarget
          follow.current =
            box.scrollHeight - box.scrollTop - box.clientHeight < 80
        }}
      >
        {!messages?.length && (
          <p className="mx-auto mt-10 w-fit rounded-full border bg-card px-4 py-1.5 text-sm text-muted-foreground">
            {messages
              ? "No messages yet. Say hello."
              : failed
                ? "Could not load messages."
                : "Loading messages…"}
          </p>
        )}
        {messages?.map((message, index) => {
          const previous = messages[index - 1]
          const day = dayLabel(message.time)
          const newDay = !previous || dayLabel(previous.time) !== day
          const mine = message.from === data.viewer.id
          const sender = author(message.from)
          return (
            <div key={message.id} className="space-y-3">
              {newDay && (
                <p className="text-center text-xs font-medium text-muted-foreground">
                  {day}
                </p>
              )}
              <div className={cn("flex gap-2.5", mine && "flex-row-reverse")}>
                {!mine && <Avatar member={sender} />}
                <div
                  className={cn(
                    "flex max-w-[75%] min-w-0 flex-col gap-1",
                    mine ? "items-end" : "items-start"
                  )}
                >
                  <p className="text-xs text-muted-foreground">
                    <span className={mine ? "sr-only" : "font-medium"}>
                      {mine ? "You" : sender.name}{" "}
                    </span>
                    <time dateTime={new Date(message.time).toISOString()}>
                      {clock(message.time)}
                    </time>
                  </p>
                  <p
                    className={cn(
                      "max-w-full rounded-2xl px-3.5 py-2 text-sm break-words whitespace-pre-wrap shadow-xs",
                      mine
                        ? "rounded-se-sm bg-primary text-primary-foreground"
                        : "rounded-ss-sm border bg-card"
                    )}
                  >
                    {message.body}
                  </p>
                </div>
              </div>
            </div>
          )
        })}
      </div>
      {!canWrite(data.viewer.role) ? (
        <p className="border-t p-3 text-center text-sm text-muted-foreground">
          Your role can read messages but not send them.
        </p>
      ) : (
        <form
          className="space-y-2 border-t p-3"
          onSubmit={(e) => {
            e.preventDefault()
            void send()
          }}
        >
          {(problem || (failed && messages)) && (
            <p role="alert" className="text-xs text-destructive">
              {problem || "New messages could not be loaded. Retrying."}
            </p>
          )}
          <div className="flex items-end gap-2">
            <textarea
              aria-label={"Message " + title}
              placeholder="Type a message"
              rows={1}
              maxLength={4000}
              value={draft}
              className="field-sizing-content max-h-32 min-h-11 min-w-0 flex-1 resize-none rounded-3xl border bg-muted/40 px-4 py-2.5 text-sm focus-visible:outline-ring"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                // Shift+Enter adds a line; Enter while composing picks a word.
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault()
                  void send()
                }
              }}
            />
            <Button
              type="submit"
              aria-label="Send message"
              className="size-11 shrink-0 rounded-full"
              disabled={sending || !draft.trim()}
            >
              <SendHorizontal />
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
