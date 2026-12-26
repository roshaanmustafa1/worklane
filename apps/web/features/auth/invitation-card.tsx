"use client"

import { InvitationSkeleton } from "../dashboard/skeletons"
import Link from "next/link"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { ApiRequestError, connected, request } from "../api/client"
import { useTranslation } from "react-i18next"

export function InvitationCard() {
  return connected ? <Invitation /> : <Preview />
}

function Preview() {
  const { t } = useTranslation()
  const [result, setResult] = useState("")
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {t(
          "Invitations are not connected yet, so this preview has no real workspace or sender."
        )}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          size="lg"
          onClick={() => setResult("Nothing was joined in this preview.")}
        >
          {t("Accept invitation")}
        </Button>
        <Button
          size="lg"
          variant="outline"
          onClick={() => setResult("Nothing was declined in this preview.")}
        >
          {t("Decline")}
        </Button>
      </div>
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {t(result)}
      </p>
    </div>
  )
}

type Details = {
  organizationId: string
  organizationName: string
  inviterEmail: string
  email: string
}

function Invitation() {
  const { t } = useTranslation()
  const [id, setId] = useState("")
  const [details, setDetails] = useState<Details>()
  const [signedOut, setSignedOut] = useState(false)
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const invitation =
      new URLSearchParams(location.search).get("id")?.trim() ?? ""
    async function load() {
      setId(invitation)
      if (!(await request("/api/auth/get-session"))) return setSignedOut(true)
      setDetails(
        await request<Details>(
          "/api/auth/organization/get-invitation?id=" +
            encodeURIComponent(invitation)
        )
      )
    }
    load().catch((error) =>
      setMessage(
        error instanceof ApiRequestError && error.status === 0
          ? error.message
          : "This invitation is not available. It may have expired, or it was sent to a different email."
      )
    )
  }, [])
  async function answer(action: "accept-invitation" | "reject-invitation") {
    setBusy(true)
    try {
      await request("/api/auth/organization/" + action, {
        body: { invitationId: id },
      })
      if (action === "accept-invitation")
        return location.replace(
          details ? "/?workspace=" + details.organizationId : "/"
        )
      setDetails(undefined)
      setMessage("Invitation declined.")
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Try again.")
    }
    setBusy(false)
  }
  if (signedOut) {
    const next = encodeURIComponent("/accept-invitation?id=" + id)
    return (
      <div className="space-y-3 text-sm">
        <p className="text-muted-foreground">
          {t(
            "Sign in or create an account with the invited email to continue."
          )}
        </p>
        <div className="flex gap-4 font-medium text-primary">
          <Link href={"/sign-in?next=" + next}>{t("Sign in")}</Link>
          <Link href={"/sign-up?next=" + next}>{t("Create account")}</Link>
        </div>
      </div>
    )
  }
  return (
    <div className="space-y-4">
      {details && (
        <>
          <p className="text-sm wrap-anywhere">
            {t("{{inviter}} invited {{email}} to", {
              inviter: details.inviterEmail,
              email: details.email,
            })}{" "}
            <strong>{details.organizationName}</strong>.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="lg"
              disabled={busy}
              onClick={() => answer("accept-invitation")}
            >
              {t("Accept invitation")}
            </Button>
            <Button
              size="lg"
              variant="outline"
              disabled={busy}
              onClick={() => answer("reject-invitation")}
            >
              {t("Decline")}
            </Button>
          </div>
        </>
      )}
      {!details && !message && <InvitationSkeleton />}
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {t(message)}
      </p>
    </div>
  )
}
