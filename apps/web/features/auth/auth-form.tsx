"use client"

import { Eye, EyeOff } from "lucide-react"
import Link from "next/link"
import { useState, useSyncExternalStore, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { connected, nextPath, request } from "../api/client"
import { SocialButtons } from "./social-buttons"
import { useTranslation } from "react-i18next"

type FieldName = "name" | "email" | "password" | "confirm"
export type AuthMode = "sign-in" | "sign-up" | "forgot" | "reset"

const fields: Record<
  FieldName,
  {
    label: string
    type: string
    autoComplete: string
    placeholder: string
    hint?: string
  }
> = {
  name: {
    label: "Full name",
    type: "text",
    autoComplete: "name",
    placeholder: "Your name",
  },
  email: {
    label: "Email",
    type: "email",
    autoComplete: "email",
    placeholder: "you@company.com",
  },
  password: {
    label: "Password",
    type: "password",
    autoComplete: "new-password",
    placeholder: "••••••••••",
    hint: "At least 10 characters.",
  },
  confirm: {
    label: "Confirm password",
    type: "password",
    autoComplete: "new-password",
    placeholder: "••••••••••",
  },
}

const modes: Record<
  AuthMode,
  { fields: FieldName[]; submit: string; result: string }
> = {
  "sign-in": {
    fields: ["email", "password"],
    submit: "Sign in",
    result: "Sign-in is not connected yet, so you were not signed in.",
  },
  "sign-up": {
    fields: ["name", "email", "password", "confirm"],
    submit: "Create account",
    result: "Sign-up is not connected yet, so no account was created.",
  },
  forgot: {
    fields: ["email"],
    submit: "Send reset link",
    result: "Email is not connected yet, so no link was sent.",
  },
  reset: {
    fields: ["password", "confirm"],
    submit: "Save new password",
    result: "Password reset is not connected yet, so nothing changed.",
  },
}

/** Sends one account form and returns what to tell the person. */
async function submitAccount(mode: AuthMode, form: FormData) {
  const value = (name: string) => String(form.get(name) ?? "")
  const email = value("email")
  const password = value("password")
  if (mode === "forgot") {
    const server = await request<{ email: boolean }>("/api/v1/features")
    if (!server.email)
      throw new Error(
        "This server cannot send email yet, so no link was sent. Contact your administrator."
      )
    await request("/api/auth/request-password-reset", {
      body: { email, redirectTo: location.origin + "/reset-password" },
    })
    return "If an account uses that email, a reset link is on its way."
  }
  if (mode === "reset") {
    const token = new URLSearchParams(location.search).get("token")
    if (!token)
      throw new Error("This reset link is not valid. Request a new one.")
    await request("/api/auth/reset-password", {
      body: { token, newPassword: password },
    })
    return "Password saved. You can sign in with it now."
  }
  if (mode === "sign-in") {
    await request("/api/auth/sign-in/email", { body: { email, password } })
    location.replace(nextPath())
    return "Signed in."
  }
  const created = await request<{ token: string | null }>(
    "/api/auth/sign-up/email",
    {
      body: {
        name: value("name"),
        email,
        password,
        callbackURL: location.origin + nextPath(),
      },
    }
  )
  // No session means the address has to be confirmed first.
  if (!created.token)
    return "Check your email and follow the link to confirm your address."
  location.replace(nextPath())
  return "Account created."
}

const unchanging = () => () => {}

/** The account forms. Without an API they are a preview that sends nothing. */
export function AuthForm({ mode }: { mode: AuthMode }) {
  const { t } = useTranslation()
  const config = modes[mode]
  const signIn = mode === "sign-in"
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState("")
  const [result, setResult] = useState("")
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const missingToken = useSyncExternalStore(
    unchanging,
    () => !new URLSearchParams(location.search).get("token"),
    () => false
  )
  const mismatchText = "The passwords do not match."
  const mismatched = error === mismatchText
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const element = event.currentTarget
    const form = new FormData(element)
    const mismatch =
      config.fields.includes("confirm") &&
      form.get("password") !== form.get("confirm")
    setError(mismatch ? mismatchText : "")
    setResult("")
    if (mismatch) {
      element.querySelector<HTMLInputElement>('[name="confirm"]')?.focus()
      return
    }
    if (!connected) {
      setResult(config.result)
      element.reset()
      return
    }
    setBusy(true)
    try {
      setResult(await submitAccount(mode, form))
      if (mode === "forgot" || mode === "reset") element.reset()
      if (mode === "reset") setDone(true)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Try again.")
    }
    setBusy(false)
  }
  if (connected && mode === "reset" && missingToken)
    return (
      <p role="alert" className="text-sm text-destructive">
        {t("This reset link is not valid. Request a new one.")}
      </p>
    )
  if (done)
    return (
      <div className="space-y-3 text-sm">
        <p role="status">{t(result)}</p>
        <Link
          href="/sign-in"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          {t("Sign in")}
        </Link>
      </div>
    )
  return (
    // post keeps passwords out of the address bar if scripts have not loaded.
    <form
      method="post"
      onSubmit={submit}
      className="grid gap-x-3 gap-y-5 sm:grid-cols-2"
    >
      {!connected && (
        <p className="rounded-md bg-muted p-3 text-sm text-muted-foreground sm:col-span-2">
          {t("Preview only: nothing you type here is sent or saved yet.")}
        </p>
      )}
      {config.fields.map((name) => {
        const field = fields[name]
        const password = field.type === "password"
        const hint = signIn ? undefined : field.hint
        return (
          <div
            key={name}
            // The two new-password boxes share a row to keep the form short.
            className={cn(
              "min-w-0 space-y-2",
              !(mode === "sign-up" && password) && "sm:col-span-2"
            )}
          >
            <div className="flex items-center justify-between gap-3 text-sm">
              <label htmlFor={name} className="font-medium">
                {t(field.label)}
              </label>
              {signIn && name === "password" && (
                <Link
                  href="/forgot-password"
                  className="text-primary underline-offset-4 hover:underline"
                >
                  {t("Forgot password?")}
                </Link>
              )}
            </div>
            <div className="relative">
              <Input
                id={name}
                name={name}
                required
                placeholder={field.placeholder && t(field.placeholder)}
                className={cn(
                  "h-[3.25rem] rounded-full border-border bg-card px-4 shadow-xs transition-[border-color,box-shadow] placeholder:text-muted-foreground/50 focus-visible:border-foreground/40 focus-visible:ring-4 focus-visible:ring-foreground/10 focus-visible:ring-offset-0",
                  password && "pe-12"
                )}
                type={password && visible ? "text" : field.type}
                autoComplete={
                  signIn && password ? "current-password" : field.autoComplete
                }
                aria-describedby={
                  name === "confirm" && mismatched
                    ? "form-error"
                    : hint
                      ? name + "-hint"
                      : undefined
                }
                aria-invalid={
                  name === "confirm" && mismatched ? true : undefined
                }
                {...(password && !signIn
                  ? { minLength: 10, maxLength: 128 }
                  : {})}
              />
              {password && (
                <button
                  type="button"
                  aria-label={t("Show password")}
                  aria-pressed={visible}
                  onClick={() => setVisible(!visible)}
                  className="absolute inset-y-0 end-0 grid w-12 cursor-pointer place-items-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-ring"
                >
                  {visible ? (
                    <EyeOff className="size-4" aria-hidden />
                  ) : (
                    <Eye className="size-4" aria-hidden />
                  )}
                </button>
              )}
            </div>
            {hint && (
              <p id={name + "-hint"} className="text-xs text-muted-foreground">
                {t(hint)}
              </p>
            )}
          </div>
        )
      })}
      {error && (
        <p
          id="form-error"
          role="alert"
          className="text-sm text-destructive sm:col-span-2"
        >
          {t(error)}
        </p>
      )}
      <Button
        type="submit"
        size="lg"
        className="h-[3.25rem] w-full rounded-full bg-foreground text-base font-semibold text-background shadow-[0_16px_28px_-10px_rgb(0_0_0/0.45)] hover:bg-foreground/90 sm:col-span-2"
        disabled={busy}
      >
        {t(config.submit)}
      </Button>
      {(mode === "sign-in" || mode === "sign-up") && (
        <div className="pt-3 sm:col-span-2">
          <SocialButtons
            onChoose={(provider) => {
              setError("")
              setResult(
                t(
                  "{{provider}} sign-in is not set up yet. Use your email instead.",
                  { provider }
                )
              )
            }}
          />
        </div>
      )}
      <p
        role="status"
        className="text-sm text-muted-foreground empty:hidden sm:col-span-2"
      >
        {t(result)}
      </p>
    </form>
  )
}
