import { ContactLine, PageText } from "../_components/page-text"

export const metadata = { title: "Privacy Policy | TrueTeams" }

export default function Privacy() {
  return (
    <PageText
      title="Privacy Policy"
      intro="What TrueTeams keeps about you, why, and what you can ask for. Last updated 26 December 2026."
      sections={[
        [
          "What we collect",
          "Your name, email address and password when you create an account. The password is stored only in scrambled (hashed) form. We also keep what you and your team add: projects, tasks, comments, messages, documents, files, time entries and test records.",
        ],
        [
          "Sign-in records",
          "For each signed-in session we record the IP address and browser type, to keep accounts secure.",
        ],
        [
          "How we use it",
          "To run the service: showing your work to the members of your workspace, and sending emails that verify your address, reset your password or deliver an invitation. We do not sell your information.",
        ],
        [
          "Cookies and browser storage",
          "A cookie keeps you signed in. Your browser also remembers choices such as theme and language. We do not use advertising cookies.",
        ],
        [
          "Who can see it",
          "Members of your workspace see the workspace's content according to their role. Companies that host our servers, database and email handle data so that the service can work.",
        ],
        [
          "Sharing on WhatsApp",
          "When you press Share on WhatsApp, the task's name and link open in WhatsApp. What you send from there is covered by WhatsApp's own policy.",
        ],
        [
          "Your choices",
          "You can ask us for a copy of your information, to correct it or to delete your account.",
        ],
        ["Contact", <ContactLine key="contact" />],
      ]}
    />
  )
}
