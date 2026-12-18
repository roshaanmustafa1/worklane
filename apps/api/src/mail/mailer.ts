import nodemailer from "nodemailer"
import type { Config } from "../config.js"
import { log } from "../common/log.js"
import type { JobQueue } from "../jobs/queue.js"

export type Mail = { to: string; subject: string; text: string }
export type Mailer = { send(mail: Mail): void }

/**
 * Sends as a background job, so a slow mail server neither delays a request
 * nor reveals whether an address has an account.
 */
export function createMailer(smtp: Config["smtp"], jobs: JobQueue): Mailer {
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
    connectionTimeout: 10_000,
    socketTimeout: 20_000,
  })
  return {
    send: (mail) =>
      jobs.add("email", async () => {
        await transport.sendMail({ from: smtp.from, ...mail })
      }),
  }
}
