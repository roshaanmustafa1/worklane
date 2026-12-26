import {
  ForbiddenException,
  HttpException,
  Inject,
  Injectable,
  NotFoundException,
  SetMetadata,
  UnauthorizedException,
  createParamDecorator,
  type CanActivate,
  type ExecutionContext,
} from "@nestjs/common"
import { Reflector } from "@nestjs/core"
import { fromNodeHeaders } from "better-auth/node"
import { workspaceRoles, type WorkspaceRole } from "@trueteams/api-contracts"
import type { Auth } from "../auth/auth.js"
import type { Config } from "../config.js"
import type { Scope } from "../work/work.service.js"
import type { ApiRequest } from "./http.js"

export const AUTH = Symbol("Auth")
export const CONFIG = Symbol("Config")

/** read: everyone. write: not viewers. manage: owners and admins. */
export type Permission = "read" | "write" | "manage"
const allowed: Record<Permission, readonly WorkspaceRole[]> = {
  read: workspaceRoles,
  write: ["owner", "admin", "member"],
  manage: ["owner", "admin"],
}
const PERMISSION = "trueteams:permission"
export const Allow = (permission: Permission) =>
  SetMetadata(PERMISSION, permission)

type ScopedRequest = ApiRequest & { scope?: Scope }
export const WorkspaceScope = createParamDecorator(
  (_: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<ScopedRequest>().scope
)

const WINDOW = 60_000
const LIMIT = 300

/**
 * Rate limit, origin check, session and workspace membership, in that order.
 * The workspace comes from the URL but is trusted only after membership.
 */
@Injectable()
export class WorkspaceGuard implements CanActivate {
  private hits = new Map<string, number>()
  private windowEnds = 0

  constructor(
    @Inject(AUTH) private readonly auth: Auth,
    @Inject(CONFIG) private readonly config: Config,
    @Inject(Reflector) private readonly reflector: Reflector
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<ScopedRequest>()
    this.limit(request.ip ?? "unknown")
    // Cookies are sent by browsers automatically, so writes must name us.
    const origin = request.headers.origin
    if (
      !["GET", "HEAD", "OPTIONS"].includes(request.method ?? "") &&
      origin !== this.config.appUrl
    )
      throw new ForbiddenException("This request origin is not allowed.")
    const headers = fromNodeHeaders(request.headers)
    const session = await this.auth.api.getSession({ headers })
    if (!session) throw new UnauthorizedException("Sign in to continue.")

    const workspaceId = request.params.workspaceId ?? ""
    const query = { organizationId: workspaceId }
    let role: string
    let memberIds: Set<string>
    try {
      role = (await this.auth.api.getActiveMemberRole({ headers, query })).role
      const { members } = await this.auth.api.listMembers({ headers, query })
      memberIds = new Set(members.map((m) => m.userId))
    } catch {
      // The same answer whether the workspace is missing or not theirs.
      throw new NotFoundException("Workspace not found.")
    }
    const permission =
      this.reflector.get<Permission>(PERMISSION, context.getHandler()) ??
      "manage"
    const roles = role.split(",")
    if (!allowed[permission].some((r) => roles.includes(r)))
      throw new ForbiddenException("Your role does not allow this.")
    request.scope = {
      workspaceId,
      memberIds,
      userId: session.user.id,
      manager: allowed.manage.some((r) => roles.includes(r)),
      owner: roles.includes("owner"),
    }
    return true
  }

  private limit(key: string): void {
    const now = Date.now()
    if (now > this.windowEnds) {
      this.hits.clear()
      this.windowEnds = now + WINDOW
    }
    const count = (this.hits.get(key) ?? 0) + 1
    this.hits.set(key, count)
    if (count > LIMIT)
      throw new HttpException("Too many requests. Try again shortly.", 429)
  }
}
