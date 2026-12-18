import Link from "next/link"
import { ThemeSwitcher } from "@/components/theme-switcher"
import { connected } from "@/features/api/client"

const points = [
  "Boards, lists, calendar and timeline on the same tasks",
  "Documents, time tracking and reports beside the work",
  "Issues and manual test cases for every project",
]

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <aside className="hidden flex-col justify-between gap-10 bg-primary p-12 text-primary-foreground lg:flex">
        <p className="text-lg font-semibold">Worklane</p>
        <div className="max-w-md space-y-6">
          <p className="text-3xl leading-tight font-semibold tracking-tight">
            Plan the work, then see where it stands.
          </p>
          <ul className="space-y-3">
            {points.map((point) => (
              <li key={point} className="border-t border-current/25 pt-3">
                {point}
              </li>
            ))}
          </ul>
        </div>
        {!connected && <p className="text-sm">Preview build</p>}
      </aside>
      <div className="flex min-w-0 flex-col p-6 sm:p-10">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="font-semibold">
            <span className="lg:hidden">Worklane</span>
            {!connected && (
              <span className="hidden text-sm lg:inline">Open the demo</span>
            )}
          </Link>
          <ThemeSwitcher />
        </header>
        <main className="m-auto w-full max-w-sm py-10">{children}</main>
      </div>
    </div>
  )
}
