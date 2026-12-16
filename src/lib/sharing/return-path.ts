export const RETURN_COOKIE = "todo-max-return-to";

const SHARE_PATH = /^\/s\/[A-Za-z0-9_-]{43}$/;

/** Only a share page is a valid place to return to after sign-in. Anything else goes to the list. */
export function safeReturnPath(value: string | undefined): string {
  return value && SHARE_PATH.test(value) ? value : "/";
}
