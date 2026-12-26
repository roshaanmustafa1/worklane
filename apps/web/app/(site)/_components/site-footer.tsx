import { ArrowUp } from "lucide-react"
import Link from "next/link"

const columns = [
  [
    "Product",
    [
      ["Features", "/home#features"],
      ["How it works", "/home#how"],
      ["Pricing", "/pricing"],
      ["Questions", "/home#faq"],
    ],
  ],
  [
    "Account",
    [
      ["Sign in", "/sign-in"],
      ["Create account", "/sign-up"],
      ["Forgot password", "/forgot-password"],
    ],
  ],
  [
    "Company",
    [
      ["About Us", "/about"],
      ["Contact Us", "/contact"],
      ["Privacy Policy", "/privacy"],
      ["Terms and Conditions", "/terms"],
    ],
  ],
] as const

export function SiteFooter({ brand }: { brand: React.ReactNode }) {
  return (
    <footer className="site-footer">
      <div className="grid gap-10 max-sm:justify-items-center max-sm:text-center sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1.2fr_1.4fr]">
        <div className="space-y-4 max-sm:flex max-sm:flex-col max-sm:items-center">
          {brand}
          <p className="muted-d max-w-xs text-sm leading-6">
            One place for your team&apos;s projects, tasks, hours, testing and
            conversations.
          </p>
        </div>
        {columns.map(([heading, links]) => (
          <nav key={heading} aria-label={heading} className="space-y-3">
            <h2 className="text-sm font-semibold">{heading}</h2>
            <ul className="space-y-2">
              {links.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="foot-link">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold">Languages</h2>
          <ul className="flex flex-wrap gap-2 text-xs max-sm:justify-center">
            {["English", "العربية", "Deutsch", "Español", "Français"].map(
              (language) => (
                <li key={language} className="chip !px-3 !py-1.5">
                  {language}
                </li>
              )
            )}
          </ul>
        </div>
      </div>
      <p className="wordmark display" aria-hidden>
        TrueTeams
      </p>
      <div className="muted-d flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-6 text-sm max-sm:justify-center max-sm:text-center">
        <p>© {new Date().getFullYear()} TrueTeams. All rights reserved.</p>
        <button
          type="button"
          className="btn btn-glass !min-h-10 gap-2"
          data-top
        >
          Back to top
          <ArrowUp className="size-4" aria-hidden />
        </button>
      </div>
    </footer>
  )
}
