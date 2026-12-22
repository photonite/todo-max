/**
 * Google's file picker, run in the browser. Only the names and links of the files a
 * person picks leave this module: the access token stays in this tab's memory until it
 * expires, and is never stored or sent to our server.
 */

export type PickedFile = { name: string; url: string };
export type PickerConfig = { clientId: string; apiKey: string; appId: string };

/** Null unless all three values are set, which is what hides the Drive option. */
export function pickerConfig(): PickerConfig | null {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_PICKER_API_KEY;
  const appId = process.env.NEXT_PUBLIC_GOOGLE_APP_ID;
  return clientId && apiKey && appId ? { clientId, apiKey, appId } : null;
}

type PickerData = { action?: string; docs?: { name?: string; url?: string }[] };

/** What a picker callback means: files, an empty list for cancelled, or null for "not finished yet". */
export function readPickerData(data: PickerData): PickedFile[] | null {
  if (data.action === "cancel") return [];
  if (data.action !== "picked") return null;
  return (data.docs ?? []).flatMap(({ name, url }) => (name && url ? [{ name, url }] : []));
}

type Builder = {
  setOAuthToken(t: string): Builder;
  setDeveloperKey(k: string): Builder;
  setAppId(id: string): Builder;
  addView(view: string): Builder;
  enableFeature(feature: string): Builder;
  setCallback(cb: (data: PickerData) => void): Builder;
  build(): { setVisible(visible: boolean): void };
};
type GoogleGlobals = {
  accounts?: {
    oauth2?: {
      initTokenClient(config: {
        client_id: string;
        scope: string;
        prompt: string;
        callback: (r: { access_token?: string; expires_in?: number | string; error?: string }) => void;
        error_callback: () => void;
      }): { requestAccessToken(): void };
    };
  };
  picker?: { PickerBuilder: new () => Builder; ViewId: { DOCS: string }; Feature: { MULTISELECT_ENABLED: string } };
};
let access: { token: string; until: number } | null = null;

/** For signing out, so the next person in this tab is asked for their own Drive. */
export function forgetDriveAccess() {
  access = null;
}

const globals = () => window as unknown as { google?: GoogleGlobals; gapi?: { load(name: string, cb: () => void): void } };

const scripts = new Map<string, Promise<void>>();
function load(src: string) {
  let loading = scripts.get(src);
  if (!loading) {
    loading = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        scripts.delete(src);
        script.remove();
        reject(new Error(`Couldn't load ${src}`));
      };
      document.head.append(script);
    });
    scripts.set(src, loading);
  }
  return loading;
}

let ready: Promise<void> | null = null;
/** Loads Google's scripts ahead of the press, so the sign-in popup opens in the press itself and is not blocked as unrequested. */
export function preparePicker() {
  ready ??= (async () => {
    await Promise.all([load("https://accounts.google.com/gsi/client"), load("https://apis.google.com/js/api.js")]);
    const { gapi } = globals();
    if (!gapi) throw new Error("Google didn't load.");
    await new Promise<void>((resolve) => gapi.load("picker", resolve));
  })().catch((error) => { ready = null; throw error; });
  return ready;
}

/** Asks for access to picked files only and shows the picker. Empty if the person cancels or declines. */
export async function pickFiles(config: PickerConfig): Promise<PickedFile[]> {
  await preparePicker();
  const { google } = globals();
  const oauth = google?.accounts?.oauth2;
  if (!oauth) throw new Error("Google didn't load.");
  const picker = google?.picker;
  if (!picker) throw new Error("Google's picker didn't load.");

  const kept = access && Date.now() < access.until ? access.token : null;
  const token = kept ?? await new Promise<string | null>((resolve) => {
    oauth
      .initTokenClient({
        client_id: config.clientId,
        scope: "https://www.googleapis.com/auth/drive.file",
        // Consent is shown the first time only.
        prompt: "",
        callback: (r) => {
          if (r.error || !r.access_token) return resolve(null);
          // A minute short of its life, so it doesn't run out while the picker is open.
          access = { token: r.access_token, until: Date.now() + (Number(r.expires_in || 0) - 60) * 1000 };
          resolve(r.access_token);
        },
        error_callback: () => resolve(null),
      })
      .requestAccessToken();
  });
  if (!token) return [];

  return new Promise((resolve) => {
    new picker.PickerBuilder()
      .setOAuthToken(token)
      .setDeveloperKey(config.apiKey)
      .setAppId(config.appId)
      .addView(picker.ViewId.DOCS)
      .enableFeature(picker.Feature.MULTISELECT_ENABLED)
      .setCallback((data) => {
        const files = readPickerData(data);
        if (files) resolve(files);
      })
      .build()
      .setVisible(true);
  });
}
