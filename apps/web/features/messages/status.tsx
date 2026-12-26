import { translate } from "@/lib/i18n"
import { currentLocale } from "@/lib/i18n"
import type { ChatStatus } from "@trueteams/api-contracts"
import type { Member } from "../dashboard/model"
import { Avatar } from "../dashboard/shared"
import { useTranslation } from "react-i18next"

export type Presence = ChatStatus["presence"][string]

/** "Online", or how long ago the person was last here. */
export function statusText(presence: Presence | undefined) {
  if (!presence) return translate("Offline")
  if (presence.online) return translate("Online")
  const last = new Date(presence.lastActiveAt)
  const minutes = Math.max(
    1,
    Math.round((Date.now() - last.getTime()) / 60_000)
  )
  if (minutes < 60)
    return translate("Active {{count}} min ago", { count: minutes })
  if (minutes < 24 * 60)
    return translate("Active {{count}} h ago", {
      count: Math.floor(minutes / 60),
    })
  if (minutes < 48 * 60) return translate("Active yesterday")
  return translate("Active on {{date}}", {
    date: last.toLocaleDateString(currentLocale(), {
      day: "numeric",
      month: "short",
    }),
  })
}

/** The dot on a person's avatar: green when online, red when offline. */
export function PresenceDot({ online }: { online: boolean }) {
  const { t } = useTranslation()
  return (
    <span
      className={
        "absolute end-0 bottom-0 size-3 rounded-full border-2 border-card " +
        (online ? "bg-emerald-500" : "bg-red-500")
      }
    >
      <span className="sr-only">{online ? t("Online") : t("Offline")}</span>
    </span>
  )
}

/** Three bouncing dots while someone writes. */
export function Typing({ member }: { member: Member }) {
  const { t } = useTranslation()
  return (
    <div role="status" className="flex items-end gap-2.5">
      <Avatar member={member} />
      <span className="flex h-9 items-center gap-1 rounded-2xl rounded-es-sm bg-muted px-4">
        {["", "[animation-delay:150ms]", "[animation-delay:300ms]"].map(
          (delay) => (
            <span
              key={delay}
              aria-hidden
              className={
                "size-1.5 rounded-full bg-muted-foreground motion-safe:animate-bounce " +
                delay
              }
            />
          )
        )}
        <span className="sr-only">
          {member.name} {t("is typing")}
        </span>
      </span>
    </div>
  )
}
