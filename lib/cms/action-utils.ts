export type ActionState = { error?: string };

/** Maps the two Postgres errors the admin can actually cause to copy. */
export function dbError(error: unknown): string {
  const code = (error as { code?: string } | null)?.code;

  if (code === "23505") return "That slug is already in use.";
  if (code === "23503")
    return "This item is still referenced and cannot be deleted.";

  console.error(error);
  return "The change could not be saved. Check the server log.";
}

export function formString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export function formBoolean(formData: FormData, key: string): boolean {
  return formData.get(key) === "on" || formData.get(key) === "true";
}
