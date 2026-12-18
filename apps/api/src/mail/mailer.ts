import nodemailer from "nodemailer"
import type { Config } from "../config.js"
import { log } from "../common/log.js"

export type Mail = { to: string; subject: string; text: string }
export type Mailer = { send(mail: Mail): void }

const RETRY_DELAYS = [2_000, 10_000, 60_000]

/**
 * Sends in the background with retries, so a slow mail server neither delays
 * a request nor reveals whether an address has an account. Queued mail is lost
 * if the process stops.
 */
export function createMailer(smtp: Config["smtp"]): Mailer {
  if (!smtp) {
    // Links and addresses are secrets or personal data, so only note the skip.
    return { send: () => log("warn", "email skipped: SMTP is not configured") }
  }
  const transport = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.port === 465,
    requireTLS: true,
    auth: { user: smtp.user, pass: smtp.password },
  })
  async function deliver(mail: Mail, attempt: number): Promise<void> {
    try {
      await transport.sendMail({ from: smtp!.from, ...mail })
    } catch (error) {
      const delay = RETRY_DELAYS[attempt]
      log("error", "email delivery failed", {
        attempt: attempt + 1,
        retrying: delay !== undefined,
        reason: error instanceof Error ? error.name : "unknown",
      })
      if (delay !== undefined)
        setTimeout(() => void deliver(mail, attempt + 1), delay).unref()
    }
  }
  return { send: (mail) => void deliver(mail, 0) }
}
