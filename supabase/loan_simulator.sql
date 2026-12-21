-- Rainbow Pong educational loan simulator
-- This migration stores simulated loan balances only. It never reads, credits,
-- or debits rp_wallets. Apply once in the Supabase SQL Editor.

create table if not exists public.rp_loan_simulations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  original_amount integer not null check (original_amount between 1 and 2500),
  outstanding_balance numeric(18,2) not null check (outstanding_balance >= 0),
  status text not null default 'active' check (status in ('active','repaid')),
  created_at timestamptz not null default now(),
  due_at timestamptz not null,
  repaid_at timestamptz,
  last_interest_at timestamptz not null default now(),
  interest_days integer not null default 0 check (interest_days between 0 and 60)
);

create index if not exists rp_loan_simulations_user_created_idx
  on public.rp_loan_simulations(user_id, created_at desc);

alter table public.rp_loan_simulations enable row level security;
drop policy if exists rp_loan_simulations_own_read on public.rp_loan_simulations;
create policy rp_loan_simulations_own_read
  on public.rp_loan_simulations for select to authenticated
  using (user_id = auth.uid());

revoke all on public.rp_loan_simulations from anon, authenticated;
grant select on public.rp_loan_simulations to authenticated;

create table if not exists public.rp_loan_simulation_payments (
  id uuid primary key default gen_random_uuid(),
  loan_id uuid not null references public.rp_loan_simulations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  amount integer not null check (amount > 0),
  created_at timestamptz not null default now()
);

create index if not exists rp_loan_simulation_payments_loan_idx
  on public.rp_loan_simulation_payments(loan_id, created_at asc);

alter table public.rp_loan_simulation_payments enable row level security;
drop policy if exists rp_loan_simulation_payments_own_read on public.rp_loan_simulation_payments;
create policy rp_loan_simulation_payments_own_read
  on public.rp_loan_simulation_payments for select to authenticated
  using (user_id = auth.uid());

revoke all on public.rp_loan_simulation_payments from anon, authenticated;
grant select on public.rp_loan_simulation_payments to authenticated;

create or replace function public.rp_accrue_loan_simulations()
returns integer
language plpgsql
security definer
set search_path = public
as $
declare
  u uuid := auth.uid();
  loan public.rp_loan_simulations%rowtype;
  v_days integer;
  v_i integer;
  v_balance numeric(18,2);
  v_count integer := 0;
begin
  if u is null then raise exception 'Log in first'; end if;
  for loan in
    select * from public.rp_loan_simulations
    where user_id = u and status = 'active'
    for update
  loop
    v_days := least(
      60 - loan.interest_days,
      greatest(0, floor(extract(epoch from (now() - loan.last_interest_at)) / 86400)::integer)
    );
    if v_days > 0 then
      v_balance := loan.outstanding_balance;
      for v_i in 1..v_days loop
        v_balance := round(v_balance * 1.0318);
      end loop;
      update public.rp_loan_simulations
        set outstanding_balance = v_balance,
            interest_days = loan.interest_days + v_days,
            last_interest_at = loan.last_interest_at + (v_days * interval '1 day')
        where id = loan.id;
      v_count := v_count + 1;
    end if;
  end loop;
  return v_count;
end;
$;

create or replace function public.rp_create_loan_simulation(p_amount integer)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  u uuid := auth.uid();
  new_loan public.rp_loan_simulations%rowtype;
begin
  if u is null then raise exception 'Log in first'; end if;
  if p_amount is null or p_amount < 1 or p_amount > 2500 then
    raise exception 'Loan amount must be between 1 and 2,500 RC';
  end if;

  insert into public.rp_loan_simulations
    (user_id, original_amount, outstanding_balance, due_at, last_interest_at)
  values
    (u, p_amount, p_amount, now() + interval '60 days', now())
  returning * into new_loan;

  return jsonb_build_object(
    'id', new_loan.id,
    'status', new_loan.status,
    'original_amount', new_loan.original_amount,
    'outstanding_balance', new_loan.outstanding_balance,
    'due_at', new_loan.due_at,
    'simulation_only', true
  );
end;
$$;

create or replace function public.rp_repay_loan_simulation(
  p_loan_id uuid,
  p_amount integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  u uuid := auth.uid();
  loan public.rp_loan_simulations%rowtype;
  v_days integer;
  v_i integer;
  v_balance numeric(18,2);
begin
  if u is null then raise exception 'Log in first'; end if;
  if p_amount is null or p_amount < 1 then
    raise exception 'Enter a repayment amount greater than zero';
  end if;

  select * into loan
    from public.rp_loan_simulations
    where id = p_loan_id and user_id = u
    for update;

  if not found then raise exception 'Loan not found'; end if;
  if loan.status <> 'active' then raise exception 'This loan has already been repaid'; end if;

  -- Apply any complete daily interest periods that have elapsed, up to day 60.
  v_days := least(
    60 - loan.interest_days,
    greatest(0, floor(extract(epoch from (now() - loan.last_interest_at)) / 86400)::integer)
  );
  v_balance := loan.outstanding_balance;
  if v_days > 0 then
    for v_i in 1..v_days loop
      v_balance := round(v_balance * 1.0318);
    end loop;
    loan.interest_days := loan.interest_days + v_days;
    loan.last_interest_at := loan.last_interest_at + (v_days * interval '1 day');
  end if;

  if p_amount > v_balance then
    raise exception 'Repayment cannot exceed the current simulated balance of % RC', v_balance;
  end if;

  insert into public.rp_loan_simulation_payments(loan_id, user_id, amount)
    values (p_loan_id, u, p_amount);

  v_balance := round(v_balance - p_amount, 2);
  update public.rp_loan_simulations
    set outstanding_balance = v_balance,
        interest_days = loan.interest_days,
        last_interest_at = loan.last_interest_at,
        status = case when v_balance = 0 then 'repaid' else 'active' end,
        repaid_at = case when v_balance = 0 then now() else null end
    where id = p_loan_id;

  return jsonb_build_object(
    'loan_id', p_loan_id,
    'payment_recorded', p_amount,
    'outstanding_balance', v_balance,
    'status', case when v_balance = 0 then 'repaid' else 'active' end,
    'interest_days', loan.interest_days,
    'simulation_only', true
  );
end;
$$;

revoke all on function public.rp_accrue_loan_simulations() from public, anon;
revoke all on function public.rp_create_loan_simulation(integer) from public, anon;
revoke all on function public.rp_repay_loan_simulation(uuid, integer) from public, anon;
grant execute on function public.rp_accrue_loan_simulations() to authenticated;
grant execute on function public.rp_create_loan_simulation(integer) to authenticated;
grant execute on function public.rp_repay_loan_simulation(uuid, integer) to authenticated;
