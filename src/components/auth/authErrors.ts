import { ApiError } from "@/lib/http/errors";

/** The fields this form renders: a server message has to land on one of them. */
export const FORM_FIELDS = ["name", "email", "phone", "password"] as const;
export type FormField = (typeof FORM_FIELDS)[number];

/**
 * The API fails a field once per rule, in class-validator's own wording — a
 * short password arrives as three entries ("must be longer than or equal to 10
 * characters", "must be a string", …). Zod already covers every rule the API
 * documents, so this only has to turn the leftovers into one sentence a person
 * can act on, and drop the ones that are about the request rather than the
 * value.
 */
function fieldSentence(message: string): string | undefined {
  const minimum = /must be longer than or equal to (\d+) characters/i.exec(
    message,
  );
  if (minimum) return `Use at least ${minimum[1]} characters.`;

  const maximum = /must be shorter than or equal to (\d+) characters/i.exec(
    message,
  );
  if (maximum) return `Use no more than ${maximum[1]} characters.`;

  if (/must be an email/i.test(message)) return "Enter a valid email address.";

  // "must be a string", "property phoneNumber should not exist": nothing about
  // the value the visitor is looking at, so nothing to show them.
  if (/must be a string|should not exist/i.test(message)) return undefined;

  return message.charAt(0).toUpperCase() + message.slice(1);
}

/** `errors: [{ field, message }]` → one message per input. */
export function fieldErrors(
  error: unknown,
): Partial<Record<FormField, string>> {
  if (!(error instanceof ApiError)) return {};

  const mapped: Partial<Record<FormField, string>> = {};

  for (const entry of error.errors ?? []) {
    const field = FORM_FIELDS.find((name) => name === entry.field);

    if (!field || mapped[field]) continue;

    const sentence = fieldSentence(entry.message);
    if (sentence) mapped[field] = sentence;
  }

  return mapped;
}
