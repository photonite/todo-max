# Google setup

Papelito uses Google for sign-in, and optionally for attaching Drive files and searching your contacts. All three use the same Google Cloud project.

## Sign-in

Google is the only sign-in method. Email sign-in is disabled.

1. In the [Google Cloud Console](https://console.cloud.google.com/auth/clients), create an OAuth client of type **Web application** (you will be asked to configure the consent screen first; add your Google accounts as test users).
2. Add these values to the client:
   - Authorized JavaScript origins: `http://localhost:3000` and `http://localhost:3100`
   - Authorized redirect URI: `http://127.0.0.1:54321/auth/v1/callback`
3. Create `supabase/.env.local` (git-ignored) with the client's credentials:
   ```
   SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID=your-client-id
   SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET=your-client-secret
   ```
4. Restart Supabase so it reads them: `npx supabase stop` then `npx supabase start`

Redirects back to the app (`http://localhost:<port>/auth/callback`) are allow-listed in `supabase/config.jsonc` under `auth.additional_redirect_urls`.

If Google reports `redirect_uri_mismatch`, add the exact `redirect_uri` from the error's request details to the Google client's authorized redirect URIs. This is the Supabase callback, not the app's `/auth/callback`; also check that Supabase is using that client's credentials.

For a hosted Supabase project, enable Google and disable Email under Authentication > Providers, use that project's callback URL as the redirect URI in Google, and add your app's `/auth/callback` URL to the allowed redirect URLs.

## Attaching from Drive

A todo or subtask can hold links: press 📎 in the comment box and paste one. To also offer **From Drive**, in the Google Cloud project that owns `NEXT_PUBLIC_GOOGLE_CLIENT_ID`:

1. Enable the **Google Picker API** (APIs & Services → Library).
2. Create an **API key** (APIs & Services → Credentials). Restrict it to the Picker API and to your websites (`http://localhost:3100/*` locally), since it is visible in the browser. Put it in `.env.local` as `NEXT_PUBLIC_GOOGLE_PICKER_API_KEY`.
3. Put the project **number** (shown on the project's dashboard) in `NEXT_PUBLIC_GOOGLE_APP_ID`.
4. Add the scope `https://www.googleapis.com/auth/drive.file` to the OAuth consent screen.
5. Restart `npm run dev`.

Without these, attaching by link works and the Drive button is hidden.

## Contact suggestions

When inviting someone by email, Papelito can search your Google contacts. It asks for access only when you press **Search my Google contacts**, and the browser talks to Google directly: contacts and the access token never reach the server. The option is hidden unless `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is set.

To try it locally, in the Google Cloud project you use for sign-in:

1. Enable the [People API](https://console.cloud.google.com/apis/library/people.googleapis.com).
2. Under [Data access](https://console.cloud.google.com/auth/scopes), add the scopes `https://www.googleapis.com/auth/contacts.readonly` and `https://www.googleapis.com/auth/contacts.other.readonly`.
3. Under [Audience](https://console.cloud.google.com/auth/audience), make sure your Google account is a test user.
4. On your OAuth client, check that the address you open the app at (such as `http://localhost:3100`) is an authorized JavaScript origin.
5. Set `NEXT_PUBLIC_GOOGLE_CLIENT_ID` in `.env.local` to the client's ID and restart `npm run dev`.

Before a public launch: both scopes are *sensitive*, so Google has to verify the app first. That takes a privacy policy, a verified domain and a review of the consent screen. Until then only test users can use it without warnings.
