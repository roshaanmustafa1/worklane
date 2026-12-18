import { randomBytes } from "node:crypto"
import { z } from "zod"

const schema = z.object({
  NODE_ENV: z.string().default("development"),
  API_HOST: z.string().default("127.0.0.1"),
  API_PORT: z.coerce.number().int().min(0).max(65535).default(4000),
  API_URL: z.url().default("http://localhost:4000"),
  APP_URL: z.url().default("http://localhost:3000"),
  /** Number of reverse proxies in front of the API. */
  API_TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
  AUTH_SECRET: z.string().min(32).optional(),
  /** The restricted application role. Without it data is kept in memory. */
  DATABASE_URL: z.string().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().default(465),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  MAIL_FROM: z.string().optional(),
})

export type Config = {
  production: boolean
  host: string
  port: number
  apiUrl: string
  appUrl: string
  secret: string
  trustProxy: number
  databaseUrl?: string
  smtp?: {
    host: string
    port: number
    user: string
    password: string
    from: string
  }
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  // Blank entries in .env mean "not set".
  const values = schema.parse(
    Object.fromEntries(Object.entries(env).filter(([, value]) => value))
  )
  const production = values.NODE_ENV === "production"
  const { SMTP_HOST, SMTP_USER, SMTP_PASSWORD } = values
  const smtp =
    SMTP_HOST && SMTP_USER && SMTP_PASSWORD
      ? {
          host: SMTP_HOST,
          port: values.SMTP_PORT,
          user: SMTP_USER,
          password: SMTP_PASSWORD,
          from: values.MAIL_FROM ?? SMTP_USER,
        }
      : undefined
  if (production && (!values.AUTH_SECRET || !smtp || !values.DATABASE_URL))
    throw new Error(
      "AUTH_SECRET, DATABASE_URL and SMTP settings are required in production"
    )
  return {
    production,
    host: values.API_HOST,
    port: values.API_PORT,
    apiUrl: values.API_URL,
    appUrl: new URL(values.APP_URL).origin,
    trustProxy: values.API_TRUST_PROXY,
    // Development only: sessions end when the server restarts.
    secret: values.AUTH_SECRET ?? randomBytes(32).toString("hex"),
    ...(smtp ? { smtp } : {}),
    ...(values.DATABASE_URL ? { databaseUrl: values.DATABASE_URL } : {}),
  }
}
