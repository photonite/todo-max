# Tasks

## 1. Invitation responses

- [x] 1.1 Reconcile the existing board and todo response functions with verified-account eligibility, settled invitations and serialized concurrent responses; verify with database authorization and race tests, using a new corrective migration if needed.
- [x] 1.2 Preserve permanent email-invitation declines and nonpersistent board-link "not now" behavior; verify both same-user retry and other-user joining in database and browser tests.
- [x] 1.3 Add todo-decline confirmation to notification actions, preserve accessible labels and pending/error feedback, and test confirmation, cancellation and failures.

## 2. Activity identity and presentation

- [x] 2.1 Verify the owner-only, uniquely verified invitee lookup and generic fallbacks with database and activity tests, including ambiguous matches and direct requests by members and outsiders.
- [x] 2.2 Restore each activity event's type icon and put any user avatar immediately next to its associated name; test actors, invitees, absent names and localized right-to-left word order.
- [x] 2.3 Verify activity never displays full email addresses and retains names, photos and privacy where authorized; test fallback and inaccessible photo handling.

## 3. Colored emoji

- [x] 3.1 Reconcile the local colored OpenMoji route, supported sequence matching, versioned cache key and license attribution; test sequence rendering, unsupported fallback and production asset serving.
- [x] 3.2 Cover supported emoji throughout displayed content while retaining native editable fields and unchanged stored characters; verify editing, insertion, selection and accessible text.
- [x] 3.3 Verify and complete localized picker groups for popular and planning, work, study, vacation, travel, party and camping emoji; test insertion, keyboard operation and the 375-pixel layout.

## 4. Integration

- [x] 4.1 Fix the outdated board-sharing browser-test locator and rerun the invitation and reusable-link flows against local services.
- [x] 4.2 Run focused unit, database and browser tests, type-check, targeted lint and production build; record any environment limitations without marking unverified work complete.
