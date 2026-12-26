/**
 * True inside the website's picture of the dashboard. That document runs on
 * sample data only, so a visitor never calls the API or touches an account.
 */
export const isPreview =
  typeof window !== "undefined" && window.location.pathname === "/preview"
