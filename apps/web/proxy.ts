import { NextResponse, type NextRequest } from "next/server"

const apiUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? ""

/**
 * Shows a signed-out visitor the website instead of the app, or sign-in when
 * they followed a link into it. Only the cookie's presence is checked; the API
 * still verifies the session.
 */
export function proxy(request: NextRequest) {
  // Demo mode has no accounts. An API on another host keeps its cookie to
  // itself, so the check in the browser has to decide there.
  const host = request.headers.get("host")?.split(":")[0]
  if (!apiUrl || new URL(apiUrl).hostname !== host) return
  const signedIn = request.cookies
    .getAll()
    .some(({ name }) => name.endsWith("better-auth.session_token"))
  if (signedIn) return
  const { pathname, search } = request.nextUrl
  if (!search) return NextResponse.rewrite(new URL("/home", request.url))
  const target = new URL("/sign-in", request.url)
  target.searchParams.set("next", pathname + search)
  return NextResponse.redirect(target)
}

export const config = { matcher: "/" }
