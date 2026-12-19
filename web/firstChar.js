// First visible character of a display name for an avatar (job 150).
// charAt(0) returns half of a surrogate pair for an emoji or other non-BMP first character; Array.from keeps it whole.
export function firstChar(s) {
  return Array.from(String(s ?? ''))[0] || '';
}
