/** A rejected change whose message is safe to show to the user. */
export class ValidationError extends Error {}

export function saveErrorMessage(error: unknown): string {
  return error instanceof ValidationError
    ? error.message
    : "Could not save. Check your browser storage and try again."
}
