// In development, poke the email sender every 5 seconds so no extra process is needed.
// In production, a scheduler calls POST /api/notifications/send instead.
export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "development") return;
  const secret = process.env.NOTIFICATIONS_SECRET;
  if (!secret || !process.env.SMTP_URL) return;

  const timer = setInterval(() => {
    const url = `http://127.0.0.1:${process.env.PORT ?? 3000}/api/notifications/send`;
    fetch(url, { method: "POST", headers: { authorization: `Bearer ${secret}` } }).then(
      (response) => {
        if (!response.ok) console.warn(`notification emails: sender responded ${response.status}`);
      },
      () => {
        // The server is still starting or restarting; the next tick will try again.
      },
    );
  }, 5_000);
  timer.unref();
}
