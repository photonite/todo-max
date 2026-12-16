# Proposal

## Why

A todo can be shared with exactly one other person. Most things worth collaborating on (a trip, a dinner, a move) involve three or four, and today that is impossible: a second invite is refused and a link dies after the first person accepts it.

## What Changes

- A shared todo can have any number of **members** alongside its owner. There is still one status per todo: anyone involved can tick it done or reopen it, and any member can start it.
- The owner can invite several email addresses, each with its own invitation, at any time.
- The owner can turn on a **reusable invite link** that anyone can join through until it is turned off. The link is not stored, so copying it again issues a new one and retires the old one. **BREAKING**: a link no longer dies after its first acceptance.
- The share form becomes a **People** screen: owner, members, pending and declined invites, add by email, and the link.
- The owner can **remove one person** without affecting the others. A removed person cannot rejoin through the link, only through a new email invite.
- A member can **leave** a todo.
- Members see each other's names, never each other's email addresses. Pending invited addresses are visible to the owner only.
- Notifications go to everyone involved except the person who acted. Email stays reserved for "a member finished your todo", "the owner reopened it" and "your invite was declined".
- Existing shares, accepted and pending, keep working, including links already handed out.

Only the owner adds or removes people, edits the title or due date, and deletes the todo.

Out of scope: per-person completion, claiming or locking a todo, roles beyond owner and member, transferring ownership, comments, and the UI redesign (explored separately, after this).

## Capabilities

### New Capabilities

None.

### Modified Capabilities
- `todo-sharing`: from one recipient per todo to many members, with reusable links, per-person removal and leaving.
- `notifications`: events fan out to everyone involved, a notification for leaving, and staleness rules that hold when more than two people act on a todo.
- `invite-emails`: several invitations per todo, each sent and counted separately.
- `todos`: the list labels a shared todo with all of its members.

## Impact

- Database: `todo_shares` is replaced by separate members, invites and links, with a data migration. Status guard, RLS policies, sharing functions, notification triggers, email claiming, invite-email claiming and the remembered-addresses trigger all depend on it.
- App: share panel, todo item, share page (`/s/[token]`), server actions, the list query, live updates, notification copy.
- Tests: most sharing and notification database tests assume one recipient and will be revised.
- No new dependencies or environment variables.
