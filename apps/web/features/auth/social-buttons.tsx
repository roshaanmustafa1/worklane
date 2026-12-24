const providers = [
  {
    name: "Google",
    icon: (
      <>
        <path
          fill="#4285F4"
          d="M22.6 12.3c0-.8-.1-1.5-.2-2.3H12v4.3h5.9a5 5 0 0 1-2.2 3.3v2.8h3.6c2.1-1.9 3.3-4.8 3.3-8.1Z"
        />
        <path
          fill="#34A853"
          d="M12 23c3 0 5.4-1 7.3-2.6l-3.6-2.8a6.6 6.6 0 0 1-9.9-3.5H2.1V17A11 11 0 0 0 12 23Z"
        />
        <path
          fill="#FBBC05"
          d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7H2.1a11 11 0 0 0 0 10l3.7-2.9Z"
        />
        <path
          fill="#EA4335"
          d="M12 5.4c1.6 0 3 .6 4.2 1.6l3.1-3.1A11 11 0 0 0 2.1 7l3.7 2.9A6.6 6.6 0 0 1 12 5.4Z"
        />
      </>
    ),
  },
  {
    name: "GitHub",
    icon: (
      <path d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.7 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5Z" />
    ),
  },
  {
    name: "Apple",
    icon: (
      <path d="M17.05 12.54c-.03-2.5 2.04-3.7 2.13-3.76-1.16-1.7-2.97-1.93-3.61-1.96-1.54-.16-3 .9-3.78.9-.78 0-1.98-.88-3.26-.86a4.82 4.82 0 0 0-4.07 2.47c-1.74 3.01-.44 7.47 1.25 9.91.83 1.2 1.82 2.54 3.11 2.49 1.25-.05 1.72-.81 3.23-.81 1.5 0 1.93.81 3.25.78 1.34-.02 2.19-1.22 3.01-2.42.95-1.39 1.34-2.73 1.36-2.8-.03-.01-2.6-1-2.62-3.94ZM14.58 5.2c.69-.83 1.15-1.99 1.02-3.14-.99.04-2.19.66-2.9 1.49-.64.74-1.2 1.92-1.05 3.05 1.1.09 2.23-.56 2.93-1.4Z" />
    ),
  },
]

/** Sign-in with another service. The caller says what a choice does. */
export function SocialButtons({
  onChoose,
}: {
  onChoose: (provider: string) => void
}) {
  return (
    <div className="space-y-5">
      <p className="flex items-center justify-center gap-3 text-xs text-muted-foreground before:h-px before:w-20 before:bg-linear-to-l before:from-border after:h-px after:w-20 after:bg-linear-to-r after:from-border">
        or continue with
      </p>
      <div className="grid grid-cols-3 gap-3">
        {providers.map(({ name, icon }) => (
          <button
            key={name}
            type="button"
            aria-label={"Continue with " + name}
            title={name}
            onClick={() => onChoose(name)}
            className="grid h-12 cursor-pointer place-items-center rounded-full border bg-muted/60 transition-colors hover:bg-muted focus-visible:outline-ring"
          >
            <svg
              viewBox="0 0 24 24"
              className="size-5 fill-current"
              aria-hidden
            >
              {icon}
            </svg>
          </button>
        ))}
      </div>
    </div>
  )
}
