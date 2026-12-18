/** Everything `toTodo` needs, for both the list and a todo's own screen. */
export const TODO_COLUMNS =
  "id, owner_id, kind, title, color, paper, description, description_version, due_date, status, created_at, todo_pins(user_id), todo_frames(frame), todo_sizes(size), todo_members(user_id, joined_at, ended_at), todo_invites!todo_invites_todo_id_fkey(id, invited_email, accepted_at, declined_at, revoked_at), todo_links(revoked_at), todo_assignees(user_id), todo_invite_assignees(invite_id), todo_attachments(id, name, url, added_by, created_at)";
