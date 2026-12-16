# Proposal

## Why

A shared todo like "trip to Rome" is really several jobs, some of them made of smaller jobs, and often each one is somebody's. Today there is no way to break a todo down, to bring someone in for one part only, or to say who is doing what.

## What Changes

- A todo can have subtasks, and a subtask can have subtasks of its own, up to 10 levels. A subtask is a todo with a parent: description, due date, comments, activity, emoji, invites, pinning, starting and finishing work as on any todo.
- Subtasks appear as lines with a checkbox inside their parent, one level at a time, and not as notes on the board unless the viewer has pinned them. The parent's note and line show how many of its direct subtasks are done.
- A person is on a todo if they were invited to it or are on its parent. Someone invited to a subtask gets that subtask and everything under it, and nothing above it. For them it is an ordinary shared todo on their board.
- A person learns nothing about what is above the highest todo they can see: not that there is a parent, its title, its identifier or its other subtasks. This holds for API responses, not only for what is drawn.
- A subtask is managed (renamed, due date, deleted, invited to) by its creator and by the owner of any todo above it.
- Any todo, subtask or not, can be assigned to no one, one person or several, out of the people already on it. Anyone on it can assign it. Being assigned by someone else notifies in the app and by email.
- Adding, finishing and reopening a subtask shows in its parent's activity and notifies in the app. Finishing one also emails its creator and the owner of its parent.
- Deleting a todo deletes everything under it, and the confirmation says how many.
- How a subtask differs from a top-level todo, in full: who is on it, who manages it, where it is shown, it takes its color and paper from above, and it has no `accepted` state.

Not in this change: reordering subtasks, moving a todo into or out of a parent, subtasks hidden from people on the parent, requiring every assignee to finish, polls.

## Capabilities

### New Capabilities

- `subtasks`: Todos that live inside another todo: how they are created and shown, who can see and manage them, guests, and what happens to them when the todos above or their people change.
- `assignment`: Saying who a todo is for: assigning and unassigning, how assignees are shown, and telling them.

### Modified Capabilities

- `todos`: Subtasks are left off the board unless pinned, and access to a todo can come from a todo above it.
- `todo-sharing`: A subtask has no accepted state, an assigned owner can start their own shared todo, and owners above a subtask can invite to it and manage its link.
- `activity`: A parent records what happens to its direct subtasks.
- `notifications`: Adding a subtask notifies, and finishing one emails its creator and its parent's owner.

## Impact

- One migration: `parent_id` on `todos`, a table of assignees, access helpers that walk up to the top, and every place that today reads `todo_members` directly to decide who is on a todo (notification recipients, email eligibility, profile visibility, status rules).
- UI: a subtasks section and an assign control on the todo screen, the board note, Back and close behavior, delete confirmation, sharing controls on a subtask.
- Privacy policy and README.
- The risk is concentrated in access control. A mistake shows someone a todo that is not theirs, so database tests for each kind of viewer come before the UI.
