import { isPreview } from "../preview/mode"
import { ValidationError } from "../dashboard/data/errors"

/** Without this the app runs on browser-only demo data. */
export const apiUrl = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(
  /\/+$/,
  ""
)
export const connected = Boolean(apiUrl) && !isPreview

/** A failed request; its message is safe to show. */
export class ApiRequestError extends ValidationError {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message)
  }
}

/** Calls the API with the session cookie. A body makes it a POST by default. */
export async function request<T>(
  path: string,
  { method, body }: { method?: string; body?: unknown } = {}
): Promise<T> {
  let response: Response
  try {
    response = await fetch(apiUrl + path, {
      method: method ?? (body === undefined ? "GET" : "POST"),
      credentials: "include",
      ...(body === undefined
        ? {}
        : {
            headers: { "content-type": "application/json" },
            body: JSON.stringify(body),
          }),
    })
  } catch {
    throw new ApiRequestError(
      "Could not reach the server. Check your connection and try again.",
      0
    )
  }
  const text = await response.text()
  let data: unknown = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    // Not JSON; the status below is enough.
  }
  if (!response.ok) {
    const message = (data as { message?: unknown } | null)?.message
    throw new ApiRequestError(
      response.status === 429
        ? "Too many attempts. Wait a moment and try again."
        : typeof message === "string" && message
          ? message
          : "The request failed. Try again.",
      response.status
    )
  }
  return data as T
}

/** Where to go after signing in: only a path on this site. */
export function nextPath(): string {
  const next = new URLSearchParams(location.search).get("next") ?? ""
  return /^\/(?![/\\])/.test(next) ? next : "/"
}

export async function signOut() {
  try {
    await request("/api/auth/sign-out", { body: {} })
  } catch (error) {
    window.alert(
      "You are still signed in. " +
        (error instanceof Error ? error.message : "Try again.")
    )
    return
  }
  location.replace("/sign-in")
}

/** A file the API serves to the signed-in user. */
export async function requestFile(path: string): Promise<Blob> {
  const response = await fetch(apiUrl + path, { credentials: "include" })
  if (!response.ok)
    throw new ApiRequestError("Could not load the file.", response.status)
  return response.blob()
}
