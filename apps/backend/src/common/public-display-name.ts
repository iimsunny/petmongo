// Older accounts used a phone number as their nickname.
export const PRIVATE_DISPLAY_NAME_PATTERN =
  '(^[[:space:]]*[+]?[0-9][0-9() -]{6,}[[:space:]]*$|@)';

const privateDisplayName = /(^\s*[+]?[0-9][0-9() -]{6,}\s*$|@)/;

export function publicDisplayName(value?: string | null): string | null {
  const name = value?.trim();
  return name && !privateDisplayName.test(name) ? name : null;
}
