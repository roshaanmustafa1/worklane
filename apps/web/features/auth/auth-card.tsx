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
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
      <p className="text-sm text-muted-foreground">
        {footer.text}{" "}
        <Link
          href={footer.href}
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          {footer.link}
        </Link>
      </p>
    </div>
  )
}
