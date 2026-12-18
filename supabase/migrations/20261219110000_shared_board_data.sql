alter table public.boards
  add column is_shared boolean not null default false,
  add column share_order boolean not null default false,
  add column share_styling boolean not null default false;

create table public.board_members (
  board_id uuid not null references public.boards (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('member', 'admin')),
  joined_at timestamptz not null default now(),
  ended_at timestamptz,
  end_reason text check (end_reason in ('left', 'removed')),
  primary key (board_id, user_id),
  check ((ended_at is null) = (end_reason is null))
);
create index board_members_user_idx on public.board_members (user_id);

create table public.board_invites (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.boards (id) on delete cascade,
  invited_email text not null,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  accepted_by uuid references auth.users (id) on delete set null,
  accepted_at timestamptz,
  declined_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index board_invites_one_pending
  on public.board_invites (board_id, private.canonical_email(invited_email))
  where accepted_at is null and declined_at is null and revoked_at is null;
create index board_invites_board_idx on public.board_invites (board_id);

create table public.board_links (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.boards (id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index board_links_one_active on public.board_links (board_id) where revoked_at is null;

create table public.board_cards (
  board_id uuid not null references public.boards (id) on delete cascade,
  todo_id uuid not null references public.todos (id) on delete cascade,
  shared_pinned boolean not null default false,
  shared_position double precision,
  shared_frame text check (shared_frame in (
    'marker', 'dashed', 'tape', 'double', 'stars', 'flowers', 'glitter',
    'paperclip', 'washi', 'fire', 'heart', 'corners', 'seal', 'pushpin',
    'binder', 'stitched', 'stamp', 'rainbow', 'polaroid', 'ribbon', 'moon', 'sun',
    'butterfly', 'sunflower', 'vacation', 'flight', 'trip', 'wedding', 'sport',
    'shopping', 'gift', 'birthday', 'party', 'school', 'work'
  )),
  shared_size text check (shared_size in ('small', 'large')),
  created_at timestamptz not null default now(),
  primary key (board_id, todo_id)
);
create index board_cards_todo_idx on public.board_cards (todo_id);

create table public.board_member_sorts (
  board_id uuid not null references public.boards (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  sort text not null default 'newest' check (sort in ('newest', 'oldest', 'due', 'title', 'custom')),
  primary key (board_id, user_id)
);
create index board_member_sorts_user_idx on public.board_member_sorts (user_id);

alter table public.board_members enable row level security;
alter table public.board_invites enable row level security;
alter table public.board_links enable row level security;
alter table public.board_cards enable row level security;
alter table public.board_member_sorts enable row level security;

revoke all on public.board_members, public.board_invites, public.board_links,
  public.board_cards, public.board_member_sorts from public, anon, authenticated;
