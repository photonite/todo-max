# Design

## Context

See the proposal for motivation. `TodoForm` and `AddBoard` disable submission while pending but leave other controls and dismissal paths active. `Sheet` owns Escape and backdrop dismissal, while `AppFrame` and `useUnsaved` handle some note navigation and drafts. These component-local states do not provide a place to report results after a form unmounts. Board style changes are saved individually as choices are made.

Next.js dispatches client-initiated Server Actions sequentially, so a stalled action can block unrelated saves and sign-out. Some existing actions also issue redirects from the server, which can navigate away after the person has left a pending form.

## Goals / Non-Goals

**Goals:**
- Keep operation state and submitted values alive across in-app form dismissal and route changes.
- Preserve existing validation, unsaved-draft prompts, permissions, and ordinary success behavior when the user stays.
- Support overlapping work without conflating results or losing the latest automatic choice.

**Non-Goals:**
- Guaranteeing operation completion or draft recovery after browser reload, tab close, or a new session.
- Changing page-loading skeletons or blocking unrelated forms and navigation.
- Automatically retrying uncertain requests or claiming an operation was canceled when the server may have received it.
- Fixing end-to-end use without JavaScript. The existing streamed content and JavaScript-dependent controls prevent some forms from being reached; address this separately in a future change while retaining the existing Server Action entry points.

## Decisions

### Track operations above transient forms

Use an app-level client operation owner that survives in-app navigation. Each operation has an identity, scope, status, submitted snapshot or recoverable choice when applicable, and result. The owner initiates or retains the asynchronous work independently of the form's lifetime. Forms subscribe while mounted; a persistent accessible status surface shows pending and failed operations after leaving.

Component-local pending state alone is insufficient because closing the component can lose its error, values, and completion handling. Keep recovery data in memory for the current session, clear it after successful completion or explicit discard, and clear it on sign-out or account change. Do not retain secrets or persist form contents to browser storage.

Account changes are an explicit exception to in-app continuation: first warn and require confirmation that the outcome and recovery may be lost. Once confirmed, clear the former account's operation state rather than revealing it under the next account.

Generated invitation links are not retained after their initiating form closes. If delivery did not succeed, tell the person that the invitation may need to be withdrawn and recreated. If its outcome is unknown, explain the uncertainty and ask them to check the invitation before deciding what to do; do not retry automatically.

### Keep tracked save responses out of session management

The proxy and server Supabase client can write refreshed authentication cookies. Instead of changing the application's session management, isolate the independent endpoints used for tracked saves: exclude those routes from proxy session refresh, send no cookies from the browser, and do not read or write authentication cookies in their handlers. Verify that success and error responses contain no `Set-Cookie` header.

The browser supplies an already available access token for the account that initiated the operation. The server verifies that token with Supabase and uses a request-scoped client bound to it, preserving resource authorization and row-level security. Do not retain tokens in recovery snapshots or send queued work under a different account. If a valid token is unavailable or rejected before a mutation, report the authentication problem and keep an unsent draft editable; do not automatically resubmit.

Normal browser and server session refresh, sign-in, invitation flows, and progressive-enhancement Server Actions remain unchanged. In particular, token refresh is not suppressed or initiated by a tracked save request. This protects the responses of tracked save endpoints only: unrelated page, authentication, and overlapping account-transition responses retain their existing session race risks. Remove the provisional generation-cookie implementation rather than deploy it as a complete boundary.

### Use independent mutation requests

Move the affected mutation logic into shared server-side functions, and expose narrowly scoped POST route handlers so unrelated operations and confirmed account changes do not share the Server Action client queue. Retain Server Action entry points where needed for existing progressive-enhancement behavior; both paths use the same validation, authorization, and mutation logic. Do not expose a generic action dispatcher.

Each route handler must validate its inputs, preserve the existing user and resource authorization, and enforce same-origin or equivalent CSRF protection before changing data. Preserve invitation and account-switch access rules, including flows that are intentionally available without a signed-in user. Independent account-transition requests may still use the existing cookie-based session flow; they are outside the cookie-free save-response guarantee.

Return successful navigation destinations as data to the client rather than issuing an unconditional server redirect for a tracked mutation. Navigate only if the initiating form is still active; otherwise update the operation status and relevant data in place. Preserve existing redirects for untracked and progressive-enhancement paths.

When a board is no longer accessible, render an unavailable-board screen at its current URL with a way to open the default board instead of redirecting automatically. This also applies to direct visits to inaccessible board URLs, so refreshing after a background leave cannot cause late navigation.

### Treat submission and automatic saving differently

Capture a complete submission snapshot before disabling any controls, including picker-backed and hidden values. Lock the submitting form's editing and submit controls while it is pending; leave the action to request closing available. On a settled failure, display the error and restore editability without losing the snapshot.

Automatic-save controls remain responsive. Serialize or coalesce writes per entity and setting so an older completion cannot overwrite a later choice, and track queued as well as in-flight work as pending. Do not use global form disabling or disable the entire style panel after each selection.

### Route all in-app exits through one pending-work decision

Connect close buttons, cancel, Escape, backdrop and in-app navigation to the relevant operation scope. If work is pending, offer Stay and a separate confirmation to leave while work continues; this can be offered immediately. Integrate with existing unsaved-change checks so unsubmitted drafts still receive their existing discard protection and simultaneous pending and unsaved work are not silently discarded.

After confirmed departure, success must update the relevant data without taking the user away from their current destination. Failure must remain visible and offer recovery of the exact submitted values or failed automatic choice. A recovered draft is edited and resubmitted only by explicit user action. Operations without editable drafts report their failure without inventing draft recovery.

### Preserve per-operation outcomes

Do not treat an interrupted response or an unknown outcome as a definite failure that is safe to retry. Keep an unresolved operation visibly pending until its outcome is known; never automatically repeat a potentially non-idempotent submission. Multiple operations have distinct state and recovery entries. Handle navigation-producing server actions so their completion after departure does not unexpectedly redirect the user.

## Risks / Trade-offs

- [An operation never settles] -> The user may confirm leaving immediately; the unresolved operation stays visible without a misleading success or automatic retry.
- [A request succeeds but its response is lost] -> Treat the result as uncertain rather than issuing a duplicate creation; surface the uncertainty.
- [Mutation endpoints weaken an existing security boundary] -> Share the existing authorization and validation, enforce CSRF protection, and test unauthenticated, unauthorized, malformed, and cross-origin requests.
- [Two transports diverge] -> Keep business logic shared with Server Actions and verify equivalent results, permissions, and progressive-enhancement behavior.
- [Several saves affect the same setting] -> Order writes per setting and test delayed, reversed, and failed responses.
- [Sensitive drafts survive longer in memory] -> Restrict snapshots to recovery-relevant fields, scope them to the current account, and clear them on success, discard, or account change.
- [A late tracked save response affects a newer session] -> Verify tracked save endpoints never set cookies and test delayed responses across sign-out and account switching.
- [An unrelated authentication or page response races with an account transition] -> This remains an existing risk outside the narrower save-response guarantee; do not claim all session transitions are isolated.
- [Navigation and existing draft guards conflict] -> Exercise each exit route and mixed pending/unsaved cases; do not make a confirmed in-flight save look discarded.
