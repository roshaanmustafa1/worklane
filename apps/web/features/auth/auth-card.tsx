import { Asterisk } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

export function AuthCard({
  title,
  description,
  children,
  footer,
}: {
  title: string
  description: string
  children: ReactNode
  footer: { text: string; href: string; link: string }
}) {
  return (
    <div className="space-y-8 motion-safe:animate-in motion-safe:duration-500 motion-safe:fade-in motion-safe:slide-in-from-bottom-3">
      <div className="space-y-3">
        <Asterisk
          className="-ms-2 mb-4 size-11 text-emerald-500"
          strokeWidth={2.5}
          aria-hidden
        />
        <h1 className="text-4xl font-semibold tracking-tight sm:text-[2.625rem] sm:leading-[1.1]">
          {title}
        </h1>
        <p className="text-[0.9375rem] leading-6 text-muted-foreground">
          {description}
        </p>
      </div>
      {children}
      <p className="text-center text-sm text-muted-foreground">
        {footer.text}{" "}
        <Link
          href={footer.href}
          className="font-semibold text-emerald-600 underline-offset-4 hover:underline dark:text-emerald-400"
        >
          {footer.link}
        </Link>
      </p>
    </div>
  )
}
