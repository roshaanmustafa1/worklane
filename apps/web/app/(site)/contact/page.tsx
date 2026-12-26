import { ContactLine, PageText } from "../_components/page-text"

export const metadata = { title: "Contact Us | TrueTeams" }

export default function Contact() {
  return (
    <PageText
      title="Contact Us"
      intro="Questions, problems or ideas about TrueTeams."
      sections={[
        ["Email", <ContactLine key="email" />],
        [
          "Reporting a problem",
          "Tell us what you were doing, what you expected and what happened instead. A screenshot helps. Never send your password.",
        ],
        [
          "Your data",
          "Use the same address to ask for a copy of your information or to have your account deleted.",
        ],
      ]}
    />
  )
}
