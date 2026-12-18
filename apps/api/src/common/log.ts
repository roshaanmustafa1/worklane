/** One JSON object per line. Never pass bodies, tokens or addresses. */
export function log(
  level: "info" | "warn" | "error",
  message: string,
  fields: Record<string, string | number | boolean> = {}
): void {
  process.stdout.write(
    JSON.stringify({
      time: new Date().toISOString(),
      level,
      message,
      ...fields,
    }) + "\n"
  )
}
