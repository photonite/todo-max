export type Suggestion = { canonical: string; email: string };

/** Suggestions containing the typed text, in the order given (most recent first). */
export function matchSuggestions(all: Suggestion[], typed: string, limit = 6) {
  const q = typed.trim().toLowerCase();
  return all
    .filter((s) => (s.email.toLowerCase().includes(q) || s.canonical.includes(q)) && s.email !== typed)
    .slice(0, limit);
}
