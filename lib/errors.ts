/**
 * An already-safe, user-facing error. Throw this from the service layer when
 * you've turned a backend failure into a message that's OK to show a user
 * (e.g. after unwrapping a Supabase `{ error }` or a Server Action `Result`).
 */
export class AppError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AppError";
  }
}

/**
 * Standard return shape for Server Actions (and any backend that returns
 * instead of throwing). Actions must NOT throw across the server→client
 * boundary — they return a safe message here, and the client-side service
 * function unwraps it and throws an `AppError`. See CLAUDE.md → Error handling.
 */
export type Result<T> =
  | { data: T; error: null }
  | { data: null; error: string };

/**
 * Normalizes any thrown value into a user-facing message. Extend this as new
 * error shapes appear (fetch Response, Supabase PostgrestError, Zod, etc.) so
 * the global query/mutation error handler always has something clean to show.
 */
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    // AppError messages are already safe/user-facing; generic Error messages
    // are surfaced as-is here — keep sensitive detail out of thrown Errors.
    return error.message;
  }
  if (typeof error === "string" && error) {
    return error;
  }
  return "Something went wrong. Please try again.";
}
