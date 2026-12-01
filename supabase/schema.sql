-- Ejecuta esto en Supabase: Dashboard -> SQL Editor -> New query -> pegar y Run

create table routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  color text not null default '#3b82f6',
  created_at timestamptz not null default now()
);

create table routine_exercises (
  id uuid primary key default gen_random_uuid(),
  routine_id uuid not null references routines(id) on delete cascade,
  name text not null,
  target_sets int not null default 3,
  rest_seconds int not null default 120,
  position int not null default 0
);

create table workout_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  routine_id uuid references routines(id) on delete set null,
  date date not null default current_date,
  created_at timestamptz not null default now(),
  duration_seconds integer
);

create table workout_sets (
  id uuid primary key default gen_random_uuid(),
  log_id uuid not null references workout_logs(id) on delete cascade,
  exercise_name text not null,
  set_number int not null,
  kg numeric,
  reps int,
  failed boolean not null default false,
  completed boolean not null default false,
  unique (log_id, exercise_name, set_number)
);

alter table routines enable row level security;
alter table routine_exercises enable row level security;
alter table workout_logs enable row level security;
alter table workout_sets enable row level security;

create policy "own routines" on routines
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own routine exercises" on routine_exercises
  for all using (routine_id in (select id from routines where user_id = auth.uid()))
  with check (routine_id in (select id from routines where user_id = auth.uid()));

create policy "own workout logs" on workout_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own workout sets" on workout_sets
  for all using (log_id in (select id from workout_logs where user_id = auth.uid()))
  with check (log_id in (select id from workout_logs where user_id = auth.uid()));
