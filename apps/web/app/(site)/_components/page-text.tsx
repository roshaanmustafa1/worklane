import { Backdrop } from "./effects"

/**
 * Add the real addresses here. Until then the pages say they are not published,
 * rather than showing one that does not exist.
 */
export const CONTACT_EMAIL = ""

export function ContactLine() {
  return CONTACT_EMAIL ? (
    <a
      className="text-[var(--accent)] underline"
      href={"mailto:" + CONTACT_EMAIL}
    >
      {CONTACT_EMAIL}
    </a>
  ) : (
    <>Our contact address will be published here soon.</>
  )
}

export function PageText({
  title,
  intro,
  sections,
}: {
  title: string
  intro: string
  sections: readonly (readonly [string, React.ReactNode])[]
}) {
  return (
    <div className="hero -mt-20 px-4 pt-40 pb-24 sm:px-8 lg:px-12">
      <Backdrop />
      <div className="w-full space-y-10">
        <header className="space-y-4 text-center">
          <h1 className="display text-4xl sm:text-6xl">{title}</h1>
          <p className="muted-d mx-auto max-w-xl text-lg">{intro}</p>
        </header>
        <div className="glass space-y-8 p-6 sm:p-10">
          {sections.map(([heading, body]) => (
            <section key={heading} className="space-y-2">
              <h2 className="text-xl font-semibold">{heading}</h2>
              <p className="muted-d leading-7">{body}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
