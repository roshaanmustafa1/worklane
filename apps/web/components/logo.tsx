/* eslint-disable @next/next/no-img-element -- small local SVGs need no optimising */

const src = {
  light: "/Trueteams%20Logo.svg",
  // The same logo, all white, for dark backgrounds.
  dark: "/Trueteams%20Logo%20Dark.svg",
}

/** The TrueTeams logo. `onDark` is for panels that stay dark in both themes. */
export function Logo({
  className = "h-8",
  onDark = false,
}: {
  className?: string
  onDark?: boolean
}) {
  const image = (file: string, extra: string) => (
    <img
      src={file}
      alt="TrueTeams"
      width={2067}
      height={437}
      className={`w-auto ${extra} ${className}`}
    />
  )
  if (onDark) return image(src.dark, "")
  return (
    <>
      {image(src.light, "dark:hidden")}
      {image(src.dark, "hidden dark:block")}
    </>
  )
}

/** The mark without the lettering; all white in dark mode. */
export function Monogram({ className = "size-8" }: { className?: string }) {
  return (
    <>
      <img
        src="/Trueteams%20Monogram.svg"
        alt=""
        width={431}
        height={437}
        className={`dark:hidden ${className}`}
      />
      <img
        src="/Trueteams%20Monogram%20Dark.svg"
        alt=""
        width={431}
        height={437}
        className={`hidden dark:block ${className}`}
      />
    </>
  )
}
