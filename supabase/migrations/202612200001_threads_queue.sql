begin;
create table public.thales_connections (
  account_id text primary key,
  username text not null,
  credential text not null,
  expires_at timestamptz not null,
  generation uuid not null default gen_random_uuid(),
  updated_at timestamptz not null default now()
);
create table public.thales_publications (
  id uuid primary key default gen_random_uuid(),
  account_id text not null,
  generation uuid not null,
  request_id text not null,
  parts jsonb not null check (jsonb_array_length(parts) between 1 and 25),
  scheduled_at timestamptz not null,
  due_at timestamptz not null,
  state text not null default 'queued' check (state in
    ('queued','processing','publishing','sent','review','failed','cancelled')),
  published jsonb not null default '[]',
  attempts int not null default 0,
  issue text,
  container_id text,
  revision int not null default 0,
  updated_at timestamptz not null default now(),
  unique (account_id,request_id)
);
create index thales_due on public.thales_publications(due_at) where state = 'queued';
create index thales_recent on public.thales_publications(account_id,scheduled_at desc);
create table public.thales_scheduler (
  id int primary key check (id = 1),
  seen_at timestamptz not null
);
alter table public.thales_connections enable row level security;
alter table public.thales_publications enable row level security;
alter table public.thales_scheduler enable row level security;
revoke all on public.thales_connections, public.thales_publications, public.thales_scheduler from public, anon, authenticated;
grant select,insert,update,delete on public.thales_connections, public.thales_publications, public.thales_scheduler to service_role;
commit;
