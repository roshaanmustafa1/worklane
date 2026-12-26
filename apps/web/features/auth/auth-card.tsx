"use client"

import { useTranslation } from "react-i18next"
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
  const { t } = useTranslation()
  return (
    <div className="space-y-8 motion-safe:animate-in motion-safe:duration-400 motion-safe:fade-in motion-safe:slide-in-from-bottom-3">
      <div className="space-y-3">
        <Asterisk
          className="-ms-2 mb-4 size-11 text-primary"
          strokeWidth={2.5}
          aria-hidden
        />
        <h1 className="text-4xl font-semibold tracking-tight sm:text-[2.625rem] sm:leading-[1.1]">
          {t(title)}
        </h1>
        <p className="text-[0.9375rem] leading-6 text-muted-foreground">
          {t(description)}
        </p>
      </div>
      {children}
      <p className="text-center text-sm text-muted-foreground">
        {t(footer.text)}{" "}
        <Link
          href={footer.href}
          className="font-semibold text-primary underline-offset-4 hover:underline"
        >
          {t(footer.link)}
        </Link>
      </p>
    </div>
  )
}
