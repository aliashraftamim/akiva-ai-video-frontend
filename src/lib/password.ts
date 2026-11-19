/** Mirrors the API's newPasswordSchema (backend auth DTO): 12+ characters, at most 72 bytes. */
export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_BYTES = 72;

/** Error for a new password, or undefined when the API will accept it. */
export function newPasswordError(value: string): string | undefined {
  if (!value) return "Enter a new password.";
  if (value.length < PASSWORD_MIN_LENGTH) return `Use at least ${PASSWORD_MIN_LENGTH} characters.`;
  // bcrypt ignores everything after 72 bytes, so the API rejects longer passwords.
  if (new TextEncoder().encode(value).length > PASSWORD_MAX_BYTES) return `Use at most ${PASSWORD_MAX_BYTES} bytes.`;
  return undefined;
}

/** Error for the "confirm password" field. */
export function confirmPasswordError(password: string, confirm: string): string | undefined {
  if (!confirm) return "Repeat the new password.";
  return password === confirm ? undefined : "The passwords do not match.";
}
