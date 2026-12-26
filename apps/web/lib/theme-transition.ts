import { flushSync } from "react-dom"

/**
 * Changes the theme with the new one spreading as a circle from the control
 * that asked for it. Without browser support, or with reduced motion, it
 * changes at once.
 */
export function changeTheme(
  setTheme: (theme: string) => void,
  theme: string,
  from?: Element
) {
  const root = document.documentElement
  const dark =
    theme === "system"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
      : theme === "dark"
  if (
    !document.startViewTransition ||
    dark === root.classList.contains("dark") ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return setTheme(theme)

  const box = from?.getBoundingClientRect()
  const x = box ? box.left + box.width / 2 : window.innerWidth / 2
  const y = box ? box.top + box.height / 2 : 0
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  )
  root.dataset.themeSwitch = ""
  const transition = document.startViewTransition(() => {
    // The class must be in place before the new picture is taken.
    root.classList.remove("light", "dark")
    root.classList.add(dark ? "dark" : "light")
    flushSync(() => setTheme(theme))
  })
  transition.ready
    .then(() => {
      root.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${radius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 650,
          easing: "cubic-bezier(0.65, 0, 0.35, 1)",
          pseudoElement: "::view-transition-new(root)",
        }
      )
    })
    // A skipped transition has already changed the theme.
    .catch(() => {})
  transition.finished.finally(() => delete root.dataset.themeSwitch)
}
