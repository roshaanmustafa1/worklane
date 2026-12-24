import {
  Archive,
  BellOff,
  MailOpen,
  MoreHorizontal,
  Star,
  Trash2,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import type { Chat } from "./data"
import type { ChatPrefs } from "./prefs"

function Label({ icon: Icon, text }: { icon: typeof Star; text: string }) {
  return (
    <span className="flex items-center gap-2">
      <Icon className="size-4" aria-hidden />
      {text}
    </span>
  )
}

/** What can be done with one conversation. */
export function ChatMenu({
  chat,
  name,
  prefs,
  unread,
  lastTime,
  onCleared,
  className,
}: {
  chat: Chat
  name: string
  prefs: ChatPrefs
  unread: boolean
  /** The newest message, which deleting hides along with everything older. */
  lastTime: number | undefined
  /** Closes the chat if it is open. */
  onCleared: () => void
  className?: string
}) {
  const flags = prefs.flags(chat)
  const toggle = (name: "starred" | "muted" | "archived") =>
    prefs.change(chat, (old) => ({ ...old, [name]: !old[name] }))
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={"Options for " + name}
        className={cn(
          "grid size-8 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-muted focus-visible:outline-ring",
          className
        )}
      >
        <MoreHorizontal className="size-4" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem
          onClick={() => {
            if (unread && lastTime !== undefined) prefs.seen(chat, lastTime)
            else {
              // An open chat would mark itself read again at once.
              onCleared()
              prefs.change(chat, (old) => ({ ...old, unread: true }))
            }
          }}
        >
          <Label
            icon={MailOpen}
            text={unread ? "Mark as read" : "Mark as unread"}
          />
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => toggle("starred")}>
          <Label icon={Star} text={flags.starred ? "Remove star" : "Star"} />
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => toggle("muted")}>
          <Label icon={BellOff} text={flags.muted ? "Unmute" : "Mute"} />
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => toggle("archived")}>
          <Label
            icon={Archive}
            text={flags.archived ? "Move out of archive" : "Archive"}
          />
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={lastTime === undefined}
          onClick={() => {
            if (
              !window.confirm(
                "Delete this conversation for you? Others keep their copy."
              )
            )
              return
            prefs.change(chat, (old) => ({
              ...old,
              unread: false,
              cleared: lastTime!,
            }))
            onCleared()
          }}
        >
          <Label icon={Trash2} text="Delete conversation" />
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
