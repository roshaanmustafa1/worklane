import { useEffect, useState } from "react"
import type { Chat } from "./data"
import { chatKey } from "./parts"

export type Flags = {
  starred?: boolean
  muted?: boolean
  archived?: boolean
  /** Marked unread by hand. */
  unread?: boolean
  /** Messages up to this time were deleted from this person's view. */
  cleared?: number
  /** The newest message read. */
  read?: number
}
type Prefs = { since: number; chats: Record<string, Flags> }

function load(key: string): Prefs {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "") as Prefs
    if (typeof saved.since === "number" && saved.chats) return saved
  } catch {
    // Nothing saved yet: only what arrives from now on counts as unread.
  }
  return { since: Date.now(), chats: {} }
}

/**
 * How one person keeps their conversations. It stays in this browser and
 * changes nothing for anyone else.
 */
export function useChatPrefs(key: string) {
  const [prefs, setPrefs] = useState(() => load(key))
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(prefs))
  }, [key, prefs])
  function change(chat: Chat, next: (old: Flags) => Flags) {
    setPrefs((old) => {
      const id = chatKey(chat)
      const flags = old.chats[id] ?? {}
      const updated = next(flags)
      return updated === flags
        ? old
        : { ...old, chats: { ...old.chats, [id]: updated } }
    })
  }
  return {
    since: prefs.since,
    flags: (chat: Chat): Flags => prefs.chats[chatKey(chat)] ?? {},
    change,
    seen: (chat: Chat, time: number) =>
      change(chat, (old) =>
        (old.read ?? 0) >= time && !old.unread
          ? old
          : { ...old, read: Math.max(time, old.read ?? 0), unread: false }
      ),
    readAll: () =>
      setPrefs((old) => ({
        since: Date.now(),
        chats: Object.fromEntries(
          Object.entries(old.chats).map(([id, flags]) => [
            id,
            { ...flags, unread: false },
          ])
        ),
      })),
  }
}
export type ChatPrefs = ReturnType<typeof useChatPrefs>
