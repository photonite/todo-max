export type Suggestion = { canonical: string; email: string };

/** Suggestions containing the typed text, in the order given (most recent first). */
export function matchSuggestions(all: Suggestion[], typed: string, limit = 6) {
  const q = typed.trim().toLowerCase();
  return all
    .filter((s) => (s.email.toLowerCase().includes(q) || s.canonical.includes(q)) && s.email !== typed)
    .slice(0, limit);
}

/** The same equivalence the database uses for invite matching (private.canonical_email). */
export function canonicalEmail(email: string) {
  const lower = email.toLowerCase();
  const [local, domain] = lower.split("@");
  return domain === "gmail.com" || domain === "googlemail.com" ? `${local.replaceAll(".", "")}@gmail.com` : lower;
}

export type ContactSuggestion = { email: string; name: string | null };

/**
 * Remembered addresses first, then contacts that aren't among them. A remembered address
 * that Google matched (by name, say) is included even if the typed text isn't in it.
 */
export function mergeSuggestions(
  all: Suggestion[],
  typed: string,
  contacts: { name: string | null; email: string }[],
  limit = 6,
) {
  const found = new Set(contacts.map((c) => canonicalEmail(c.email)));
  const direct = new Set(matchSuggestions(all, typed, Infinity));
  const remembered = all.filter((s) => direct.has(s) || (found.has(s.canonical) && s.email !== typed)).slice(0, limit);
  const seen = new Set(all.map((s) => s.canonical));
  const fromGoogle: ContactSuggestion[] = [];
  for (const c of contacts) {
    const key = canonicalEmail(c.email);
    if (seen.has(key) || c.email === typed) continue;
    seen.add(key);
    fromGoogle.push(c);
  }
  return { remembered, contacts: fromGoogle.slice(0, limit) };
}
