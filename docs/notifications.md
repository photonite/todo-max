# Notifications and email

## Notifications

When someone acts on a todo you share with them, the other person sees a notification in the app. The owner of a board is also told when someone joins it or leaves it, and a person you invite to a board by email, who already has an account, gets a notification they can join from, in addition to the email. Three events also send an email: a todo you shared was finished, your invite was declined, and a todo you accepted was reopened. Emails wait 30 seconds and are skipped if they stopped being true or were read in the app first. A notification opens its todo, both in the app and from the link in its email.

In-app notifications need no setup. To see the emails locally:

1. Add the variables from the "Notification emails" section of `.env.example` to your `.env.local`. Set `NOTIFICATIONS_SECRET` to any long random string, `SUPABASE_SECRET_KEY` to the secret key printed by `npx supabase status`, and `APP_URL` to the address you open the app at.
2. Restart Supabase so it exposes the test inbox's SMTP port: `npx supabase stop` then `npx supabase start`. Your data is kept.
3. Restart `npm run dev`. It checks for due emails every 5 seconds.
4. Have the other account finish a todo you shared, don't open the notification, and after about 30 seconds look in the test inbox at http://127.0.0.1:54324. No mail leaves your machine.

## Invitation emails

When you share a todo with a specific person, Papelito can email them the invitation. It uses the same settings as above, so once notification emails work locally, invitations do too: open a todo, click your photo, enter an address, press **Invite** and look in the test inbox. Invitations are sent immediately and don't need the scheduler.

The email contains your name and the link, nothing about the todo. Each user can send 20 in any 24 hours, counting failed attempts. Without `SMTP_URL`, `MAIL_FROM` and `APP_URL` the app gives you the link to send yourself.

## When deploying

- Point `SMTP_URL` at a real provider (for Resend: `smtps://resend:<api key>@smtp.resend.com:465`) and set `MAIL_FROM` to an address on a domain verified with it, and `APP_URL` to the public URL.
- Have a scheduler call `POST /api/notifications/send` every 15–30 seconds with the header `Authorization: Bearer <NOTIFICATIONS_SECRET>`. The built-in interval only runs in development.

Searching Google contacts while inviting is set up in [Google setup](google-setup.md#contact-suggestions).
