import type { Metadata } from "next"
import { PreviewApp } from "./preview-app"

export const metadata: Metadata = {
  title: "TrueTeams preview",
  robots: { index: false, follow: false },
}

/** The real dashboard with sample data, shown inside the website. */
export default function Preview() {
  return <PreviewApp />
}
