import { PageText } from "../_components/page-text"

export const metadata = { title: "About Us | TrueTeams" }

export default function About() {
  return (
    <PageText
      title="About Us"
      intro="TrueTeams is a team management platform that keeps a team's work in one place."
      sections={[
        [
          "Why we built it",
          "Teams lose time when tasks live in one tool, hours in another, test results in a sheet and decisions in a chat. TrueTeams puts them side by side, so anyone can see where things stand.",
        ],
        [
          "What it does",
          "Boards and deadlines, calendar, time tracking, QA, documents, reports, messaging and roles that control who can see and change things.",
        ],
        [
          "Who it is for",
          "Product, design, development, marketing and support teams that want one shared picture of their work.",
        ],
        [
          "Languages",
          "The app is available in English, Arabic, German, Spanish and French.",
        ],
        [
          "What is next",
          "A mobile app is planned. Until then TrueTeams runs in your phone's browser.",
        ],
      ]}
    />
  )
}
