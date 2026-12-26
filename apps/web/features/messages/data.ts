import type { ChatStatus } from "@trueteams/api-contracts"
import type { MessageRecord } from "@trueteams/api-contracts"
import { connected, request, requestFile } from "../api/client"

export type Message = {
  id: string
  from: string
  body: string
  time: number
  attachment: { name: string; type: string; size: number } | null
}

export const FILE_LIMIT = 2 * 1024 * 1024

async function dataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error("Could not read the file."))
    reader.readAsDataURL(file)
  })
}
/** The base64 after the "data:...," prefix. */
const base64 = (url: string) => url.slice(url.indexOf(",") + 1)

/** A member's private chat, a project's channel, or null for the whole team. */
export type Chat = { member: string } | { project: string } | null

/** A conversation and its newest message. */
export type Recent = { chat: Chat; last: Message }

const toMessage = (m: MessageRecord): Message => ({
  id: m.id,
  from: m.senderId,
  body: m.text,
  time: Date.parse(m.createdAt),
  attachment: m.attachment,
})

export interface MessagesProvider {
  /** Says "I am here" and, for an open chat, how far I read and if I type. */
  status(
    workspace: string,
    open?: { chat: Chat; typing: boolean; readAt: number | undefined }
  ): Promise<ChatStatus>
  recent(workspace: string, viewer: string): Promise<Recent[]>
  list(workspace: string, chat: Chat): Promise<Message[]>
  send(
    workspace: string,
    viewer: string,
    chat: Chat,
    body: string,
    file?: File
  ): Promise<void>
  /** The bytes of a message's attachment. */
  file(workspace: string, messageId: string): Promise<Blob>
}

const base = (workspace: string) =>
  "/api/v1/workspaces/" + workspace + "/messages"

const api: MessagesProvider = {
  async status(workspace, open) {
    const chat = open?.chat
    return request<ChatStatus>(base(workspace) + "/status", {
      body: open
        ? {
            chat: !chat
              ? {}
              : "member" in chat
                ? { to: chat.member }
                : { projectId: chat.project },
            typing: open.typing,
            ...(open.readAt !== undefined && {
              readAt: new Date(open.readAt).toISOString(),
            }),
          }
        : {},
    })
  },
  async list(workspace, chat) {
    const query = !chat
      ? ""
      : "member" in chat
        ? "?with=" + encodeURIComponent(chat.member)
        : "?project=" + encodeURIComponent(chat.project)
    const rows = await request<MessageRecord[]>(base(workspace) + query)
    return rows.map(toMessage)
  },
  async recent(workspace, viewer) {
    const rows = await request<MessageRecord[]>(base(workspace) + "/recent")
    return rows.map((m) => ({
      chat: m.projectId
        ? { project: m.projectId }
        : m.recipientId
          ? { member: m.senderId === viewer ? m.recipientId : m.senderId }
          : null,
      last: toMessage(m),
    }))
  },
  async file(workspace, messageId) {
    return requestFile(
      base(workspace) + "/" + encodeURIComponent(messageId) + "/attachment"
    )
  },
  async send(workspace, _viewer, chat, body, file) {
    const audience = !chat
      ? {}
      : "member" in chat
        ? { to: chat.member }
        : { projectId: chat.project }
    const attachment = file && {
      name: file.name.slice(0, 200),
      data: base64(await dataUrl(file)),
    }
    await request(base(workspace), {
      body: { text: body, ...audience, ...(attachment && { attachment }) },
    })
  },
}

// The demo keeps its chat in this browser.
const demoPrefix = (workspace: string) =>
  "worklane:messages:v1:" + workspace + ":"
function demoKey(workspace: string, chat: Chat) {
  const name = !chat
    ? "team"
    : "member" in chat
      ? "member:" + chat.member
      : "project:" + chat.project
  return demoPrefix(workspace) + name
}
const demoFile = (workspace: string, id: string) =>
  "worklane:message-file:" + workspace + ":" + id
function demoChat(name: string): Chat {
  const [kind, id = ""] = name.split(":")
  return kind === "member"
    ? { member: id }
    : kind === "project"
      ? { project: id }
      : null
}
function readDemo(key: string): Message[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "[]")
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}
const demo: MessagesProvider = {
  // The demo has nobody else to be online.
  async status() {
    return { presence: {}, typing: [], readAt: null }
  },
  async recent(workspace) {
    const prefix = demoPrefix(workspace)
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(prefix))
      .flatMap((key) => {
        const last = readDemo(key).at(-1)
        return last ? [{ chat: demoChat(key.slice(prefix.length)), last }] : []
      })
  },
  async list(workspace, chat) {
    return readDemo(demoKey(workspace, chat))
  },
  async file(workspace, messageId) {
    const saved = localStorage.getItem(demoFile(workspace, messageId))
    if (!saved) throw new Error("This file no longer exists.")
    return (await fetch(saved)).blob()
  },
  async send(workspace, viewer, chat, body, file) {
    const key = demoKey(workspace, chat)
    const message = {
      id: crypto.randomUUID(),
      from: viewer,
      body: body.trim() || file?.name || "",
      time: Date.now(),
      attachment: file
        ? { name: file.name, type: file.type, size: file.size }
        : null,
    }
    if (file)
      try {
        localStorage.setItem(
          demoFile(workspace, message.id),
          await dataUrl(file)
        )
      } catch {
        throw new Error("This browser has no room left for the file.")
      }
    localStorage.setItem(
      key,
      JSON.stringify([...readDemo(key), message].slice(-200))
    )
  },
}

export const messagesProvider = connected ? api : demo
