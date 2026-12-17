export const RETURN_COOKIE = "todo-max-return-to";

// With the steps an email's buttons can ask for, and no other query.
const SHARE_PATH = /^\/s\/[A-Za-z0-9_-]{43}(\?do=decline)?$/;
const TODO_PATH = /^\/t\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(\?do=(reopen|start|done|reply|share))?$/i;

export const isTodoPath = (path: string) => TODO_PATH.test(path);

/** Only a share page or a todo is a valid place to return to after sign-in. Anything else goes to the list. */
export function safeReturnPath(value: string | undefined): string {
  return value && (SHARE_PATH.test(value) || TODO_PATH.test(value)) ? value : "/";
}
