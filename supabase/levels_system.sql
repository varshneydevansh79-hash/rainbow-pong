-- Rainbow Pong Levels / XP system
-- The room match_id is shared with both online clients so a result is settled once.
alter table public.rooms add column if not exists match_id uuid;
-- Apply this entire file once in Supabase SQL Editor.
-- XP is stored as lifetime total_xp; level is derived from the quadratic thresholds.

alter table public.profiles
  add column if not exists total_xp bigint not null default 0;

create table if not exists public.xp_match_results (
  match_id uuid primary key,
  winner_id uuid references public.profiles(id) on delete cascade,
  loser_id uuid references public.profiles(id) on delete cascade,
  mode text not null,
  winner_delta bigint not null default 0,
  loser_delta bigint not null default 0,
  created_at timestamptz not null default now(),
  constraint xp_match_results_distinct_players
    check (winner_id is null or loser_id is null or winner_id <> loser_id)
);

alter table public.xp_match_results enable row level security;
revoke all on public.xp_match_results from anon, authenticated;

-- A player level is 1 + the number of complete quadratic level thresholds passed.
create or replace function public.rainbow_pong_level_for_xp(p_total_xp bigint)
returns integer
language plpgsql
immutable
as $$
declare
  v_level integer := 1;
  v_remaining numeric := greatest(0, coalesce(p_total_xp, 0));
  v_cost numeric;
begin
  loop
    v_cost := 100 + 25 * power(v_level - 1, 2);
    if v_remaining < v_cost then
      exit;
    end if;
    v_remaining := v_remaining - v_cost;
    v_level := v_level + 1;
  end loop;
  return v_level;
end;
$$;

-- Prevent direct client edits to XP. SECURITY DEFINER settlement functions below
-- run with their owner's privileges and can update total_xp.
create or replace function public.rainbow_pong_guard_xp()
returns trigger
language plpgsql
as $$
begin
  if new.total_xp is distinct from old.total_xp
     and current_user not in ('postgres', 'supabase_admin') then
    raise exception 'XP can only be changed by the Rainbow Pong settlement functions';
  end if;
  return new;
end;
$$;

drop trigger if exists rainbow_pong_guard_xp_trigger on public.profiles;
create trigger rainbow_pong_guard_xp_trigger
before update of total_xp on public.profiles
for each row execute function public.rainbow_pong_guard_xp();

-- Online human-vs-human result. A unique match_id makes settlement idempotent:
-- retries cannot award or deduct XP twice.
-- Online human-vs-human result. The host is the only game simulator,
-- and the room row is locked/closed in the same transaction as XP settlement.
create or replace function public.rainbow_pong_settle_pvp(
  p_match_id uuid,
  p_winner_id uuid,
  p_loser_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room_id uuid;
  v_host_id uuid;
  v_player_count integer;
  v_winner_xp bigint;
  v_loser_xp bigint;
  v_expected_winner numeric;
  v_delta bigint;
  v_new_winner_xp bigint;
  v_new_loser_xp bigint;
begin
  if auth.uid() is null or p_match_id is null or p_winner_id is null
     or p_loser_id is null or p_winner_id = p_loser_id then
    raise exception 'Invalid match result';
  end if;

  select id, host_id into v_room_id, v_host_id
  from public.rooms
  where match_id = p_match_id and status = 'playing'
  for update;
  if not found then
    return jsonb_build_object('already_settled', true);
  end if;
  if auth.uid() <> v_host_id then
    raise exception 'Only the match host can submit the completed game result';
  end if;

  select count(*) into v_player_count
  from public.room_players
  where room_id = v_room_id
    and player_id in (p_winner_id, p_loser_id);
  if v_player_count <> 2
     or not exists (select 1 from public.room_players where room_id = v_room_id and player_id = auth.uid()) then
    raise exception 'The result players do not match this room';
  end if;

  select total_xp into v_winner_xp from public.profiles where id = p_winner_id for update;
  if not found then raise exception 'Winner profile not found'; end if;
  select total_xp into v_loser_xp from public.profiles where id = p_loser_id for update;
  if not found then raise exception 'Loser profile not found'; end if;

  -- Elo expected-score calculation, using lifetime XP as the rating.
  -- Standard 400-point scale and K=32; the winner's gain equals the
  -- loser's loss before the zero-XP floor is applied.
  v_expected_winner := 1 / (1 + power(10::numeric, (v_loser_xp - v_winner_xp)::numeric / 400));
  v_delta := greatest(1, round(32 * (1 - v_expected_winner)));
  v_new_winner_xp := v_winner_xp + v_delta;
  v_new_loser_xp := greatest(0, v_loser_xp - v_delta);

  insert into public.xp_match_results
    (match_id, winner_id, loser_id, mode, winner_delta, loser_delta)
  values
    (p_match_id, p_winner_id, p_loser_id, 'online', v_delta,
     v_new_loser_xp - v_loser_xp);

  update public.profiles set total_xp = v_new_winner_xp where id = p_winner_id;
  update public.profiles set total_xp = v_new_loser_xp where id = p_loser_id;
  update public.rooms set status = 'finished' where id = v_room_id;

  return jsonb_build_object(
    'winner_xp', v_new_winner_xp,
    'loser_xp', v_new_loser_xp,
    'winner_level', public.rainbow_pong_level_for_xp(v_new_winner_xp),
    'loser_level', public.rainbow_pong_level_for_xp(v_new_loser_xp),
    'winner_id', p_winner_id,
    'loser_id', p_loser_id,
    'winner_delta', v_delta,
    'loser_delta', v_new_loser_xp - v_loser_xp,
    'xp_change', case when auth.uid() = p_winner_id then v_delta else v_new_loser_xp - v_loser_xp end
  );
exception
  when unique_violation then
    return jsonb_build_object('already_settled', true);
end;
$$;

-- A disconnect forfeit is claimed by the player who remained connected.
-- The authenticated caller becomes the winner; the other room member loses.
-- Locking and closing the room ensures only one client can win the race.
create or replace function public.rainbow_pong_forfeit_pvp(p_match_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room_id uuid;
  v_host_id uuid;
  v_winner_id uuid := auth.uid();
  v_loser_id uuid;
  v_winner_xp bigint;
  v_loser_xp bigint;
  v_expected_winner numeric;
  v_delta bigint;
  v_new_winner_xp bigint;
  v_new_loser_xp bigint;
begin
  if v_winner_id is null or p_match_id is null then
    raise exception 'Invalid forfeit claim';
  end if;

  select id, host_id into v_room_id, v_host_id
  from public.rooms
  where match_id = p_match_id and status = 'playing'
  for update;
  if not found then
    return jsonb_build_object('already_settled', true);
  end if;

  if not exists (
    select 1 from public.room_players
    where room_id = v_room_id and player_id = v_winner_id
  ) then
    raise exception 'You are not a player in this match';
  end if;

  select player_id into v_loser_id
  from public.room_players
  where room_id = v_room_id and player_id <> v_winner_id
  limit 1;
  if v_loser_id is null then raise exception 'Opponent not found'; end if;

  select total_xp into v_winner_xp from public.profiles where id = v_winner_id for update;
  if not found then raise exception 'Winner profile not found'; end if;
  select total_xp into v_loser_xp from public.profiles where id = v_loser_id for update;
  if not found then raise exception 'Loser profile not found'; end if;

  v_expected_winner := 1 / (1 + power(10::numeric, (v_loser_xp - v_winner_xp)::numeric / 400));
  v_delta := greatest(1, round(32 * (1 - v_expected_winner)));
  v_new_winner_xp := v_winner_xp + v_delta;
  v_new_loser_xp := greatest(0, v_loser_xp - v_delta);

  insert into public.xp_match_results
    (match_id, winner_id, loser_id, mode, winner_delta, loser_delta)
  values
    (p_match_id, v_winner_id, v_loser_id, 'disconnect-forfeit', v_delta,
     v_new_loser_xp - v_loser_xp);

  update public.profiles set total_xp = v_new_winner_xp where id = v_winner_id;
  update public.profiles set total_xp = v_new_loser_xp where id = v_loser_id;
  update public.rooms set status = 'finished' where id = v_room_id;

  return jsonb_build_object(
    'winner_id', v_winner_id,
    'loser_id', v_loser_id,
    'winner_delta', v_delta,
    'loser_delta', v_new_loser_xp - v_loser_xp,
    'xp_change', v_delta
  );
exception
  when unique_violation then
    return jsonb_build_object('already_settled', true);
end;
$$;

-- Single-player bot result. XP schedule is the one agreed in the design.
create or replace function public.rainbow_pong_settle_bot(
  p_match_id uuid,
  p_won boolean,
  p_difficulty text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_award bigint;
  v_delta bigint;
  v_old_xp bigint;
  v_new_xp bigint;
  v_difficulty text := upper(coalesce(p_difficulty, ''));
begin
  if auth.uid() is null or p_match_id is null or p_won is null then
    raise exception 'Invalid bot match result';
  end if;

  v_award := case v_difficulty
    when 'BEGINNER' then 10
    when 'NOVICE' then 20
    when 'INTERMEDIATE' then 35
    when 'ADVANCED' then 50
    when 'ELITE' then 75
    else null
  end;
  if v_award is null then raise exception 'Unknown bot difficulty'; end if;

  v_delta := case when p_won then v_award else case v_difficulty when 'BEGINNER' then -5 when 'NOVICE' then -10 when 'INTERMEDIATE' then -17 when 'ADVANCED' then -25 when 'ELITE' then -38 end end;

  select total_xp into v_old_xp
  from public.profiles where id = auth.uid() for update;
  if not found then raise exception 'Player profile not found'; end if;

  v_new_xp := greatest(0, v_old_xp + v_delta);

  insert into public.xp_match_results
    (match_id, winner_id, loser_id, mode, winner_delta, loser_delta)
  values
    (p_match_id,
     case when p_won then auth.uid() else null end,
     case when p_won then null else auth.uid() end,
     'bot:' || v_difficulty,
     case when p_won then v_new_xp - v_old_xp else 0 end,
     case when p_won then 0 else v_new_xp - v_old_xp end);

  update public.profiles set total_xp = v_new_xp where id = auth.uid();

  return jsonb_build_object(
    'total_xp', v_new_xp,
    'level', public.rainbow_pong_level_for_xp(v_new_xp),
    'xp_change', v_new_xp - v_old_xp
  );
exception
  when unique_violation then
    return jsonb_build_object('already_settled', true);
end;
$$;

-- Public top-ten leaderboard exposes usernames and progression only.
create or replace function public.rainbow_pong_top_levels()
returns table(username text, total_xp bigint, level integer, rank bigint)
language sql
security definer
set search_path = public
as $$
  select p.username::text,
         p.total_xp,
         public.rainbow_pong_level_for_xp(p.total_xp),
         row_number() over (
           order by public.rainbow_pong_level_for_xp(p.total_xp) desc,
                    p.total_xp desc,
                    p.username asc
         )
  from public.profiles p
  order by public.rainbow_pong_level_for_xp(p.total_xp) desc,
           p.total_xp desc,
           p.username asc
  limit 10;
$$;

grant execute on function public.rainbow_pong_level_for_xp(bigint) to anon, authenticated;
grant execute on function public.rainbow_pong_settle_pvp(uuid, uuid, uuid) to authenticated;
grant execute on function public.rainbow_pong_forfeit_pvp(uuid) to authenticated;
grant execute on function public.rainbow_pong_settle_bot(uuid, boolean, text) to authenticated;
grant execute on function public.rainbow_pong_top_levels() to anon, authenticated;

-- A signed-in player can see their global rank even when outside the top ten.
create or replace function public.rainbow_pong_my_level_rank()
returns bigint
language sql
security definer
set search_path = public
as $$
  select count(*) + 1
  from public.profiles me
  join public.profiles p on p.id <> me.id
  where me.id = auth.uid()
    and (
      public.rainbow_pong_level_for_xp(p.total_xp) > public.rainbow_pong_level_for_xp(me.total_xp)
      or (
        public.rainbow_pong_level_for_xp(p.total_xp) = public.rainbow_pong_level_for_xp(me.total_xp)
        and p.total_xp > me.total_xp
      )
      or (p.total_xp = me.total_xp and p.username < me.username)
    );
$$;
grant execute on function public.rainbow_pong_my_level_rank() to authenticated;
