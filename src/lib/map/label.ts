const MAX_LINE = 22;
const MAX_LINES = 3;

/**
 * A compact node label: drops the "<Vendor> Certified" prefix and a trailing
 * "Certification", then wraps into at most three short lines.
 */
export function shortLabel(name: string): string[] {
  const trimmed = name.replace(/\s+Certification$/, "").trim();
  const stripped = trimmed.replace(/^.*?\bCertified:?\s+/, "");
  // "Confluent Cloud Certified Operator" would shrink to "Operator": keep it.
  const text = stripped.includes(" ") ? stripped : trimmed;

  const lines: string[] = [];
  for (const word of text.split(/\s+/)) {
    const last = lines[lines.length - 1];
    if (last !== undefined && `${last} ${word}`.length <= MAX_LINE) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else {
      lines.push(word);
    }
  }
  if (lines.length <= MAX_LINES) return lines;
  return [...lines.slice(0, MAX_LINES - 1), `${lines[MAX_LINES - 1]}…`];
}
