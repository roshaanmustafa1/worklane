import type { MessageRecord } from "@worklane/api-contracts"
import { connected, request } from "../api/client"

export type Message = {
  id: string
  from: string
  body: string
  time: number
}

/** A member's private chat, a project's channel, or null for the whole team. */
export type Chat = { member: string } | { project: string } | null

/** A conversation and its newest message. */
export type Recent = { chat: Chat; last: Message }

const toMessage = (m: MessageRecord): Message => ({
  id: m.id,
  from: m.senderId,
  body: m.text,
  time: Date.parse(m.createdAt),
})

export interface MessagesProvider {
  recent(workspace: string, viewer: string): Promise<Recent[]>
  list(workspace: string, chat: Chat): Promise<Message[]>
  send(
    workspace: string,
    viewer: string,
    chat: Chat,
    body: string
  ): Promise<void>
}

const base = (workspace: string) =>
  "/api/v1/workspaces/" + workspace + "/messages"

const api: MessagesProvider = {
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
  async send(workspace, _viewer, chat, body) {
    const audience = !chat
      ? {}
      : "member" in chat
        ? { to: chat.member }
        : { projectId: chat.project }
    await request(base(workspace), { body: { text: body, ...audience } })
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
  async send(workspace, viewer, chat, body) {
    const key = demoKey(workspace, chat)
    const message = {
      id: crypto.randomUUID(),
      from: viewer,
      body: body.trim(),
      time: Date.now(),
    }
    localStorage.setItem(
      key,
      JSON.stringify([...readDemo(key), message].slice(-200))
    )
  },
}

export const messagesProvider = connected ? api : demo
