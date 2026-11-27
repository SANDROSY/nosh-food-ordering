// Postgres error codes raised on purpose by our SQL functions carry messages
// that are safe to show. Everything else gets a generic message.
const USER_FACING = new Set(["22023", "42501", "P0002", "23505", "23503"]);

export function friendlyError(
  error: { code?: string; message: string } | null | undefined,
): string {
  if (!error) return "Something went wrong. Please try again.";
  if (error.code === "23505") return "That name is already taken.";
  if (error.code === "23503") return "This item is still in use, so it can't be deleted.";
  if (error.code && USER_FACING.has(error.code)) return capitalise(error.message);
  console.error(error);
  return "Something went wrong. Please try again.";
}

function capitalise(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1) + (s.endsWith(".") ? "" : ".");
}

export type FormState = { error?: string; ok?: string } | null;
