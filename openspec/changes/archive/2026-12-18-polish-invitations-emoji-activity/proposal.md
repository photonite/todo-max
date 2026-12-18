# Proposal

## Why

Invitation responses need to be understandable and safe to decline, while activity should identify people without displaying their email addresses. Emoji should look consistent throughout the app and the picker should support common planning and everyday activities.

## What Changes

- Offer clear, accessible accept and decline actions for board and todo invitation notifications, with explicit failure feedback and the existing todo-decline confirmation.
- Let an eligible recipient decline a board email invitation or leave a reusable board link for now without preventing later use of that link.
- Show names and photos instead of email addresses in activity, while preserving invitation privacy for other members. Restore activity-type icons and place user images only next to the corresponding names.
- Render supported emoji with colored OpenMoji artwork in displayed content, including user-written text; retain native emoji in editable fields. Expand the localized picker with popular emoji and groups for planning, work, study, travel, parties and camping.
- Preserve existing stored text, sharing permissions, and behavior for emoji without OpenMoji artwork.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `boards`: Let eligible visitors decline a board email invitation or leave a reusable board invitation link without joining.
- `notifications`: Notify eligible existing accounts about board and todo invitations and provide clear response actions.
- `activity`: Replace invited addresses in activity with authorized names and photos, with safe fallbacks.
- `todo-sharing`: Permit the invited todo's owner to see a uniquely matched, verified invitee's profile for activity without exposing invitees to other members; retain confirmation for rejection.
- `ink-emoji`: Use colored OpenMoji for supported emoji throughout displayed content and expand the picker with useful categories.

## Impact

- Notification and invitation interfaces, server actions, localized messages, and board-invite pages.
- Supabase invitation and activity-profile functions, permissions, migrations, and database tests.
- Emoji rendering, picker, locally served OpenMoji assets, accessibility, and dependency licensing.
- Existing implementation is partially present in the worktree; it needs reconciliation and verification rather than being assumed complete.
