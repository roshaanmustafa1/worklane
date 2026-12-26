import { randomUUID } from "node:crypto"
import { betterAuth } from "better-auth"
import { APIError, createAuthMiddleware } from "better-auth/api"
import { memoryAdapter } from "better-auth/adapters/memory"
import { prismaAdapter } from "better-auth/adapters/prisma"
import { organization } from "better-auth/plugins"
import { createAccessControl } from "better-auth/plugins/access"
import {
  adminAc,
  defaultStatements,
  memberAc,
  ownerAc,
} from "better-auth/plugins/organization/access"
import { z } from "zod"
import { CLIENT_IP_HEADER } from "../common/http.js"
import type { Config } from "../config.js"
import type { Database } from "../database/client.js"
import type { Mailer } from "../mail/mailer.js"

const access = createAccessControl(defaultStatements)
const roles = {
  owner: access.newRole(ownerAc.statements),
  admin: access.newRole(adminAc.statements),
  member: access.newRole(memberAc.statements),
  // Spelled out, so widening what members may do never widens viewers.
  viewer: access.newRole({
    organization: [],
    member: [],
    invitation: [],
    team: [],
    ac: ["read"],
  }),
}

// Other members load this, so a remote address is not accepted.
const inlineImage = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/

/** A malformed id would otherwise reach a uuid column and fail as a 500. */
const checkIds = createAuthMiddleware(async (ctx) => {
  const image: unknown = ctx.body?.image
  if (
    (ctx.path === "/update-user" || ctx.path === "/sign-up/email") &&
    image != null &&
    !(typeof image === "string" && inlineImage.test(image))
  )
    throw new APIError("BAD_REQUEST", { message: "That photo is not valid." })
  if (!ctx.path?.startsWith("/organization/")) return
  const ids: unknown[] = [
    ctx.query?.id,
    ctx.query?.organizationId,
    ctx.body?.invitationId,
    ctx.body?.organizationId,
  ]
  if (ids.some((id) => id != null && !z.guid().safeParse(id).success))
    throw new APIError("BAD_REQUEST", { message: "That id is not valid." })
})

/**
 * Better Auth owns users, sessions, workspaces (organizations), memberships
 * and invitations. Without a database they are kept in memory.
 */
export function createAuth(
  config: Config,
  mailer: Mailer,
  onWorkspaceDeleted: (workspaceId: string) => Promise<void>,
  database?: Database
) {
  const tables = {
    user: [],
    session: [],
    account: [],
    verification: [],
    organization: [],
    member: [],
    invitation: [],
  }
  return betterAuth({
    appName: "TrueTeams",
    baseURL: config.apiUrl,
    basePath: "/api/auth",
    secret: config.secret,
    database: database
      ? prismaAdapter(database, { provider: "postgresql" })
      : memoryAdapter(tables),
    trustedOrigins: [config.appUrl],
    rateLimit: { enabled: true },
    hooks: { before: checkIds },
    advanced: {
      ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] },
      database: { generateId: () => randomUUID() },
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      // Without a mail server nobody could verify, so development skips it.
      requireEmailVerification: Boolean(config.smtp),
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        mailer.send({
          to: user.email,
          subject: "Reset your TrueTeams password",
          text:
            "Use this link to choose a new password:\n" +
            url +
            "\n\nIf you did not ask for this, ignore this email.",
        })
      },
    },
    emailVerification: {
      sendOnSignUp: Boolean(config.smtp),
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url }) => {
        mailer.send({
          to: user.email,
          subject: "Confirm your TrueTeams email",
          text: "Confirm your email address:\n" + url,
        })
      },
    },
    plugins: [
      organization({
        ac: access,
        roles,
        creatorRole: "owner",
        cancelPendingInvitationsOnReInvite: true,
        requireEmailVerificationOnInvitation: Boolean(config.smtp),
        sendInvitationEmail: async (data) => {
          mailer.send({
            to: data.email,
            subject: "You are invited to a TrueTeams workspace",
            text:
              data.inviter.user.name +
              " invited you to " +
              data.organization.name +
              ":\n" +
              config.appUrl +
              "/accept-invitation?id=" +
              encodeURIComponent(data.id),
          })
        },
        organizationHooks: {
          afterDeleteOrganization: async (data) => {
            await onWorkspaceDeleted(data.organization.id)
          },
        },
      }),
    ],
  })
}
export type Auth = ReturnType<typeof createAuth>
