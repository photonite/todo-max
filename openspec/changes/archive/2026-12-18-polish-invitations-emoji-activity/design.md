# Design

## Context

The worktree already contains invitation notification actions, local database migrations, activity profile lookup, an OpenMoji asset route and an expanded picker. These are partially verified, not a completed baseline: the notification decline currently bypasses the existing todo-rejection confirmation, native editing fields still render their own emoji, and the board browser flow failed on an outdated locator. The main activity and emoji specs were edited in the worktree before this proposal; the deltas must preserve the intended behavior when they are synchronized.

## Goals / Non-Goals

**Goals:**
- Preserve verified-address authorization, invitation privacy, accessibility and existing text while making the new presentation consistent.
- Make the plan testable against both the existing worktree and a clean migration sequence.

**Non-Goals:**
- Redesigning board sharing, adding new sharing roles, replacing stored emoji characters, or changing the existing todo-link rejection policy.
- Revealing invitation identities to other members or fetching emoji artwork from a third-party service at runtime.

## Decisions

### Invitation response paths

Use the existing authenticated invitation response actions and serialize responses against the board or todo before rechecking the invitation. Notification actions use explicit labels, pending state and visible failure feedback. Preserve the existing confirmation before a todo invitation is declined; canceling leaves it available.

An email invitation decline settles that invitation. Choosing not to join a reusable board link is not a permanent rejection: leave without creating membership and allow the same user and other eligible users to use the link later. This deliberately differs from todo links, whose existing per-user rejection remains unchanged.

### Private activity identities

Keep invitee identity lookup owner-scoped and require a unique verified-address match. Display a name and a Google-hosted photo or initials where permitted, and a neutral fallback when no trustworthy name exists. Do not return an invited person's name, photo or address to other members through activity. Actor and subject names are shown without substituting a full email for a missing name. This is a narrow exception to the general connected-profile rule, not broad profile access.

Restore the activity-type icon in each event's leading position. Place any displayed person's avatar immediately alongside that person's name in the localized sentence, never in the icon's position or detached at the end of the entry. Preserve the word order and directionality of each locale and omit the avatar when that person's name is not displayed.

### Emoji rendering and picker

Use colored OpenMoji assets served by the application, with a versioned cache key and attribution. Match full grapheme sequences in displayed content, preserve the original characters for storage, selection and assistive technology, and fall back to device rendering when an emoji has no corresponding OpenMoji drawing. Editable fields retain native emoji rendering, preserving their existing caret, selection, input methods, keyboard behavior and screen-reader access.

Keep the picker grouped and localized, with frequently used emoji and categories for notes and tasks, vacation and travel, work, study, parties, and camping. Keep it scrollable and keyboard accessible at phone width. Use the existing picker and text handling rather than a second unrelated emoji system.

## Risks / Trade-offs

- [Verified-address canonicalization can match multiple accounts] → Return no identity for ambiguous matches and test direct unauthorized requests.
- [Concurrent invitation responses can race] → Lock the parent resource before re-reading invitation state and test acceptance versus decline.
- [Large emoji asset set affects deployment and loading] → Trace only the required colored assets, use immutable versioned caching, and verify production asset serving and license attribution.
- [Editable text can differ visually from displayed content] → Retain native emoji while editing, as explicitly chosen, rather than changing editor behavior or ordinary character styling.
- [The worktree and main specs were changed before this proposal] → Reconcile them against the deltas and verify every task before marking it complete.

## Migration Plan

Apply the invitation notification, response and activity profile migrations in order to a backed-up local database, without resetting it, then deploy them before code that calls their functions. Verify authorization and state transitions with transactional tests. For rollback, deploy compatible application code first and use a new corrective migration if database functions need reverting; do not rewrite migrations already applied.
