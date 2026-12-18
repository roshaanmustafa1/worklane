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
import type { ApiError } from "@worklane/api-contracts"
import type { ZodType } from "zod"
import { log } from "./log.js"

/** Set by us from the socket, so a client cannot choose its rate-limit bucket. */
export const CLIENT_IP_HEADER = "x-worklane-client-ip"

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
  response.on("finish", () =>
    log("info", "request", {
      requestId: request.requestId ?? "",
      method: request.method ?? "",
      // The query can carry tokens, so only the path is logged.
      path: (request.url ?? "").split("?")[0] ?? "",
      status: response.statusCode,
      ms: Date.now() - started,
    })
  )
  next()
}
