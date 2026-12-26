import { randomUUID } from "node:crypto"
import type { IncomingMessage, ServerResponse } from "node:http"
import {
  Catch,
  HttpException,
  type ArgumentsHost,
  type ExceptionFilter,
  type PipeTransform,
} from "@nestjs/common"
import { BadRequestException } from "@nestjs/common"
import type { ApiError } from "@trueteams/api-contracts"
import type { ZodType } from "zod"
import { log } from "./log.js"

/** Set by us from the socket, so a client cannot choose its rate-limit bucket. */
export const CLIENT_IP_HEADER = "x-trueteams-client-ip"

export type ApiRequest = IncomingMessage & {
  requestId?: string
  ip?: string
  params: Record<string, string>
}

export class ZodPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T>) {}
  transform(value: unknown): T {
    const result = this.schema.safeParse(value)
    if (result.success) return result.data
    const issue = result.error.issues[0]
    throw new BadRequestException(
      issue
        ? (issue.path.join(".") || "request") + ": " + issue.message
        : "Invalid request."
    )
  }
}

const codes: Record<number, string> = {
  400: "invalid_request",
  401: "unauthenticated",
  403: "forbidden",
  404: "not_found",
  409: "conflict",
  413: "too_large",
  429: "rate_limited",
}

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp()
    const request = http.getRequest<ApiRequest>()
    const response = http.getResponse<ServerResponse>()
    const status = error instanceof HttpException ? error.getStatus() : 500
    if (status >= 500)
      log("error", "unhandled error", {
        requestId: request.requestId ?? "",
        reason: error instanceof Error ? error.name : "unknown",
      })
    const body: ApiError = {
      code: codes[status] ?? "internal_error",
      message:
        status < 500 && error instanceof HttpException
          ? error.message
          : "Something went wrong.",
      ...(request.requestId ? { requestId: request.requestId } : {}),
    }
    response.statusCode = status
    response.setHeader("content-type", "application/json; charset=utf-8")
    response.end(JSON.stringify(body))
  }
}

/** Email links carry a one-time token in the path; keep it out of logs. */
export function safePath(url: string): string {
  return (url.split("?")[0] ?? "").replace(
    /^(\/api\/auth\/reset-password\/)[^/]+/i,
    "$1[redacted]"
  )
}

const AUTH_BODY_LIMIT = 32 * 1024

/** Better Auth reads its own body, so bound it before handing it over. */
export function limitAuthBody(
  request: ApiRequest,
  response: ServerResponse,
  next: () => void
): void {
  const length = Number(request.headers["content-length"] ?? 0)
  const status = request.headers["transfer-encoding"]
    ? 411
    : length > AUTH_BODY_LIMIT
      ? 413
      : 0
  if (!status) return next()
  response.statusCode = status
  response.end()
}

/** Request id, security headers and one log line per request. */
export function requestContext(
  request: ApiRequest,
  response: ServerResponse,
  next: () => void
): void {
  const started = Date.now()
  request.requestId = randomUUID()
  request.headers[CLIENT_IP_HEADER] = request.ip ?? ""
  response.setHeader("x-request-id", request.requestId)
  response.setHeader("x-content-type-options", "nosniff")
  response.setHeader("cache-control", "no-store")
  response.setHeader("referrer-policy", "no-referrer")
  response.setHeader(
    "content-security-policy",
    "default-src 'none'; frame-ancestors 'none'"
  )
  response.on("finish", () =>
    log("info", "request", {
      requestId: request.requestId ?? "",
      method: request.method ?? "",
      // The query can carry tokens, so only the path is logged.
      path: safePath(request.url ?? ""),
      status: response.statusCode,
      ms: Date.now() - started,
    })
  )
  next()
}

const BODY_LIMIT = 256 * 1024

/** Every body stays small except the two that may carry a file. */
export function limitBody(
  request: ApiRequest & { method?: string; url?: string },
  response: ServerResponse,
  next: () => void
): void {
  const message =
    request.method === "POST" &&
    /^\/api\/v1\/workspaces\/[^/]+\/(messages|tasks\/[^/]+\/attachments)\/?(\?|$)/.test(
      request.url ?? ""
    )
  const length = Number(request.headers["content-length"] ?? 0)
  if (message || length <= BODY_LIMIT) return next()
  response.statusCode = 413
  response.end()
}
