import { ContactLine, PageText } from "../_components/page-text"

export const metadata = { title: "Terms and Conditions | TrueTeams" }

export default function Terms() {
  return (
    <PageText
      title="Terms and Conditions"
      intro="The rules for using TrueTeams. Creating an account means you accept them. Last updated 26 December 2026."
      sections={[
        [
          "Your account",
          "Give accurate details, keep your password private and tell us if someone else is using your account. You are responsible for what happens under it.",
        ],
        [
          "Your content",
          "What you and your team add stays yours. You allow us to store, process and show it only as needed to run the service.",
        ],
        [
          "Acceptable use",
          "Do not use TrueTeams to break the law, harass others, upload harmful software, send spam or try to get into data that is not yours.",
        ],
        [
          "Workspaces",
          "The owner and admins of a workspace decide who joins it and what each member may see and change.",
        ],
        [
          "Plans and payment",
          "Creating an account is free. Paid plans are not on sale yet and the prices on this website are samples. Payment and refund terms will be published before anything is charged.",
        ],
        [
          "Availability",
          "We work to keep the service running, but we do not promise that it will never be interrupted or free of mistakes. Keep your own copies of anything you cannot afford to lose.",
        ],
        [
          "Ending your use",
          "You may stop using TrueTeams at any time. We may suspend an account that breaks these terms.",
        ],
        [
          "Changes",
          "If these terms change, the new version and its date will appear on this page.",
        ],
        ["Contact", <ContactLine key="contact" />],
      ]}
    />
  )
}
