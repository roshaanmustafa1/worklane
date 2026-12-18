"use client"

import Link from "next/link"
import { useState, useSyncExternalStore, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { connected, nextPath, request } from "../api/client"

type FieldName = "name" | "email" | "password" | "confirm"
export type AuthMode = "sign-in" | "sign-up" | "forgot" | "reset"

const fields: Record<
  FieldName,
  { label: string; type: string; autoComplete: string; hint?: string }
> = {
  name: { label: "Full name", type: "text", autoComplete: "name" },
  email: { label: "Email", type: "email", autoComplete: "email" },
  password: {
    label: "Password",
    type: "password",
    autoComplete: "new-password",
    hint: "At least 10 characters.",
  },
  confirm: {
    label: "Confirm password",
    type: "password",
    autoComplete: "new-password",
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
        This reset link is not valid. Request a new one.
      </p>
    )
  if (done)
    return (
      <div className="space-y-3 text-sm">
        <p role="status">{result}</p>
        <Link
          href="/sign-in"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Sign in
        </Link>
      </div>
    )
  return (
    // post keeps passwords out of the address bar if scripts have not loaded.
    <form method="post" onSubmit={submit} className="space-y-4">
      {!connected && (
        <p className="rounded-md bg-muted p-3 text-sm text-muted-foreground">
          Preview only: nothing you type here is sent or saved yet.
        </p>
      )}
      {config.fields.map((name) => {
        const field = fields[name]
        const password = field.type === "password"
        const hint = signIn ? undefined : field.hint
        return (
          <div key={name} className="space-y-1.5">
            <div className="flex items-center justify-between gap-3 text-sm">
              <label htmlFor={name} className="font-medium">
                {field.label}
              </label>
              {signIn && name === "password" && (
                <Link
                  href="/forgot-password"
                  className="text-primary underline-offset-4 hover:underline"
                >
                  Forgot password?
                </Link>
              )}
            </div>
            <Input
              id={name}
              name={name}
              required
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
              aria-invalid={name === "confirm" && mismatched ? true : undefined}
              {...(password && !signIn
                ? { minLength: 10, maxLength: 128 }
                : {})}
            />
            {hint && (
              <p id={name + "-hint"} className="text-xs text-muted-foreground">
                {hint}
              </p>
            )}
          </div>
        )
      })}
      {config.fields.includes("password") && (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={visible}
            onChange={(e) => setVisible(e.target.checked)}
          />
          Show password
        </label>
      )}
      {error && (
        <p id="form-error" role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" disabled={busy}>
        {config.submit}
      </Button>
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {result}
      </p>
    </form>
  )
}
