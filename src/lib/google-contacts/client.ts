/**
 * Talks to Google from the browser. Contacts and the access token stay in this page's
 * memory: nothing here may send them to our server or persist them.
 */

const GIS_SRC = "https://accounts.google.com/gsi/client";
const PEOPLE = "https://people.googleapis.com/v1/";
const SOURCES = [
  { scope: "https://www.googleapis.com/auth/contacts.readonly", path: "people:searchContacts" },
  { scope: "https://www.googleapis.com/auth/contacts.other.readonly", path: "otherContacts:search" },
];

export type Contact = { name: string | null; email: string };

type TokenResponse = { access_token?: string; expires_in?: number | string; scope?: string; error?: string };
type Gis = {
  initTokenClient(config: {
    client_id: string;
    scope: string;
    login_hint?: string;
    callback: (response: TokenResponse) => void;
    error_callback: (error: { type?: string }) => void;
  }): { requestAccessToken(): void };
};
declare global {
  interface Window {
    google?: { accounts?: { oauth2?: Gis } };
  }
}

/** `user` ties access to the signed-in todo-max user, so it can't carry over to the next one. */
let access: { user: string; token: string; expiresAt: number; paths: string[] } | null = null;
let loading: Promise<Gis> | null = null;

export class AccessError extends Error {
  constructor(readonly reason: "declined" | "blocked" | "expired" | "failed") {
    super(reason);
  }
}

export function hasAccess(user: string) {
  if (access && (access.user !== user || Date.now() >= access.expiresAt)) access = null;
  return access !== null;
}

function loadGis(): Promise<Gis> {
  const ready = window.google?.accounts?.oauth2;
  if (ready) return Promise.resolve(ready);
  loading ??= new Promise<Gis>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      loading = null;
      script.remove();
      reject(new AccessError("failed"));
    };
    script.src = GIS_SRC;
    script.async = true;
    script.onload = () => {
      const gis = window.google?.accounts?.oauth2;
      if (gis) resolve(gis);
      else fail();
    };
    script.onerror = fail;
    document.head.append(script);
  });
  return loading;
}

async function call(token: string, path: string, query: string, signal?: AbortSignal): Promise<Contact[]> {
  const params = new URLSearchParams({ query, readMask: "names,emailAddresses", pageSize: "10" });
  const res = await fetch(`${PEOPLE}${path}?${params}`, { headers: { Authorization: `Bearer ${token}` }, signal });
  if (res.status === 401) throw new AccessError("expired");
  if (!res.ok) throw new AccessError("failed");
  const body: {
    results?: { person?: { names?: { displayName?: string }[]; emailAddresses?: { value?: string }[] } }[];
  } = await res.json();
  return (body.results ?? []).flatMap(({ person }) =>
    (person?.emailAddresses ?? []).flatMap(({ value }) =>
      value ? [{ name: person?.names?.[0]?.displayName ?? null, email: value }] : [],
    ),
  );
}

/** Asks Google for read-only access. Call only in response to the user choosing to search. */
export async function connect(clientId: string, user: string): Promise<void> {
  const gis = await loadGis();
  const response = await new Promise<TokenResponse>((resolve, reject) => {
    gis
      .initTokenClient({
        client_id: clientId,
        scope: SOURCES.map((s) => s.scope).join(" "),
        login_hint: user,
        callback: resolve,
        error_callback: (e) => reject(new AccessError(e.type === "popup_failed_to_open" ? "blocked" : "declined")),
      })
      .requestAccessToken();
  });
  if (response.error || !response.access_token) throw new AccessError("declined");
  // People can untick individual permissions on the consent screen.
  const granted = new Set((response.scope ?? "").split(" "));
  const paths = SOURCES.filter((s) => granted.has(s.scope)).map((s) => s.path);
  if (!paths.length) throw new AccessError("declined");

  const token = response.access_token;
  // Google asks for an empty query first, to warm the search cache. A failure here isn't fatal.
  await Promise.allSettled(paths.map((path) => call(token, path, "")));
  access = { user, token, paths, expiresAt: Date.now() + (Number(response.expires_in) || 3600) * 1000 - 30_000 };
}

export async function searchContacts(user: string, query: string, signal: AbortSignal): Promise<Contact[]> {
  if (!hasAccess(user) || !access) throw new AccessError("expired");
  const current = access;
  const results = await Promise.allSettled(current.paths.map((path) => call(current.token, path, query, signal)));
  signal.throwIfAborted();
  const failures = results.flatMap((r) => (r.status === "rejected" ? [r.reason] : []));
  if (failures.some((e) => e instanceof AccessError && e.reason === "expired")) {
    if (access === current) access = null;
    throw new AccessError("expired");
  }
  // One source failing still leaves the other's results useful.
  if (failures.length === results.length) throw new AccessError("failed");
  return results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
}
