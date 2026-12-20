export function postTrackedSave(path: string, accessToken: string, locale: string, body: FormData, options: { keepalive?: boolean } = {}) {
  if (!/^\/api\/form-saves\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+$/i.test(path)) {
    throw new Error("Invalid tracked save path.");
  }
  return fetch(path, {
    method: "POST",
    credentials: "same-origin",
    redirect: "error",
    cache: "no-store",
    headers: {
      authorization: `Bearer ${accessToken}`,
      "x-form-locale": locale,
    },
    body,
    ...(options.keepalive && { keepalive: true }),
  });
}
