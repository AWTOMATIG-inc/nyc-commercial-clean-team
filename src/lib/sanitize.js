// Helpers for public routes that take input from anyone on the internet.

// Copies only the listed fields, and only when they are strings. Anything
// else (extra fields, File uploads, objects) is dropped.
export function pickStrings(source, fields, maxLength = 2000) {
  const picked = {};
  for (const field of fields) {
    const value = source?.[field];
    if (typeof value === "string" && value.length <= maxLength) {
      picked[field] = value;
    }
  }
  return picked;
}

export function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

export function isEmail(value) {
  return (
    typeof value === "string" &&
    value.length <= 254 &&
    /^\S+@\S+\.\S+$/.test(value)
  );
}

// Stricter than isEmail, for addresses we send mail to. Exactly one address with
// a real domain: no commas or brackets that a mailer could read as a list.
const SINGLE_EMAIL_PATTERN =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

export function isSingleEmail(value) {
  return (
    typeof value === "string" &&
    value.length <= 254 &&
    SINGLE_EMAIL_PATTERN.test(value)
  );
}

// For customer text placed inside HTML emails.
export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
