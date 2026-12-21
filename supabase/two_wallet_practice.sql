-- Rainbow Pong isolated two-wallet practice simulator.
-- No writes to rp_wallets or rp_inventory. Normal practice balance starts at 100 RC.
create table if not exists public.rp_sim_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  normal_balance bigint not null default 100 check (normal_balance >= 0),
  loan_balance bigint not null default 0 check (loan_balance >= 0),
  updated_at timestamptz not null default now()
);
create table if not exists public.rp_sim_inventory (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id uuid not null references public.rp_shop_items(id) on delete cascade,
  category text not null check(category in ('trail','background','paddle')),
  acquired_at timestamptz not null default now(),
  primary key(user_id,item_id)
);
alter table public.rp_sim_wallets enable row level security;
alter table public.rp_sim_inventory enable row level security;
drop policy if exists rp_sim_wallets_read_own on public.rp_sim_wallets;
create policy rp_sim_wallets_read_own on public.rp_sim_wallets for select to authenticated using(user_id=auth.uid());
drop policy if exists rp_sim_inventory_read_own on public.rp_sim_inventory;
create policy rp_sim_inventory_read_own on public.rp_sim_inventory for select to authenticated using(user_id=auth.uid());
revoke all on public.rp_sim_wallets, public.rp_sim_inventory from anon, authenticated;
grant select on public.rp_sim_wallets, public.rp_sim_inventory to authenticated;

create or replace function public.rp_sim_wallet_state()
returns jsonb language plpgsql security definer set search_path=public as $$
declare u uuid:=auth.uid(); w public.rp_sim_wallets%rowtype; debt numeric(18,2);
begin
 if u is null then raise exception 'Log in first'; end if;
 insert into rp_sim_wallets(user_id) values(u) on conflict(user_id) do nothing;
 select * into w from rp_sim_wallets where user_id=u;
 select coalesce(sum(outstanding_balance),0) into debt from rp_loan_simulations where user_id=u and status='active';
 return jsonb_build_object('normal_balance',w.normal_balance,'loan_balance',w.loan_balance,'debt',debt,'simulation_only',true);
end; $$;

create or replace function public.rp_sim_borrow(p_amount integer)
returns jsonb language plpgsql security definer set search_path=public as $$
declare u uuid:=auth.uid(); w public.rp_sim_wallets%rowtype; l public.rp_loan_simulations%rowtype;
begin
 if u is null then raise exception 'Log in first'; end if;
 if p_amount is null or p_amount<1 or p_amount>2500 then raise exception 'Borrow between 1 and 2,500 practice RC'; end if;
 insert into rp_sim_wallets(user_id) values(u) on conflict(user_id) do nothing;
 select * into w from rp_sim_wallets where user_id=u for update;
 insert into rp_loan_simulations(user_id,original_amount,outstanding_balance,due_at,last_interest_at)
 values(u,p_amount,p_amount,now()+interval '60 days',now()) returning * into l;
 update rp_sim_wallets set loan_balance=loan_balance+p_amount,updated_at=now() where user_id=u returning * into w;
 return jsonb_build_object('loan_id',l.id,'normal_balance',w.normal_balance,'loan_balance',w.loan_balance,'debt',l.outstanding_balance,'simulation_only',true);
end; $$;

create or replace function public.rp_sim_purchase_item(p_item_id uuid,p_from_normal integer,p_from_loan integer)
returns jsonb language plpgsql security definer set search_path=public as $$
declare u uuid:=auth.uid(); it public.rp_shop_items%rowtype; w public.rp_sim_wallets%rowtype;
begin
 if u is null then raise exception 'Log in first'; end if;
 if coalesce(p_from_normal,-1)<0 or coalesce(p_from_loan,-1)<0 then raise exception 'Payment amounts cannot be negative'; end if;
 select * into it from rp_shop_items where id=p_item_id and active for update;
 if not found then raise exception 'Item unavailable'; end if;
 if it.ends_at is not null and it.ends_at<=now() then raise exception 'This item has expired'; end if;
 if it.limited and coalesce(it.stock_remaining,0)<=0 then raise exception 'SOLD OUT'; end if;
 if p_from_normal+p_from_loan<>it.price then raise exception 'Payment amounts must add up to the item price'; end if;
 insert into rp_sim_wallets(user_id) values(u) on conflict(user_id) do nothing;
 select * into w from rp_sim_wallets where user_id=u for update;
 if w.normal_balance<p_from_normal then raise exception 'Not enough practice normal balance'; end if;
 if w.loan_balance<p_from_loan then raise exception 'Not enough practice loan balance'; end if;
 if exists(select 1 from rp_sim_inventory where user_id=u and item_id=p_item_id) then raise exception 'Already owned in practice inventory'; end if;
 update rp_sim_wallets set normal_balance=normal_balance-p_from_normal,loan_balance=loan_balance-p_from_loan,updated_at=now() where user_id=u returning * into w;
 insert into rp_sim_inventory(user_id,item_id,category) values(u,p_item_id,it.category);
 return jsonb_build_object('message','Practice purchase complete: '||it.name,'normal_balance',w.normal_balance,'loan_balance',w.loan_balance,'simulation_only',true);
end; $$;

create or replace function public.rp_sim_repay(p_loan_id uuid,p_amount integer)
returns jsonb language plpgsql security definer set search_path=public as $$
declare u uuid:=auth.uid(); w public.rp_sim_wallets%rowtype; l public.rp_loan_simulations%rowtype; v_balance numeric(18,2);
begin
 if u is null then raise exception 'Log in first'; end if;
 if p_amount is null or p_amount<1 then raise exception 'Enter a positive repayment amount'; end if;
 select * into l from rp_loan_simulations where id=p_loan_id and user_id=u and status='active' for update;
 if not found then raise exception 'Active simulated loan not found'; end if;
 insert into rp_sim_wallets(user_id) values(u) on conflict(user_id) do nothing;
 select * into w from rp_sim_wallets where user_id=u for update;
 if w.normal_balance<p_amount then raise exception 'Not enough practice normal balance to repay'; end if;
 v_balance:=l.outstanding_balance;
 if p_amount>v_balance then raise exception 'Repayment exceeds simulated debt'; end if;
 update rp_sim_wallets set normal_balance=normal_balance-p_amount,updated_at=now() where user_id=u returning * into w;
 insert into rp_loan_simulation_payments(loan_id,user_id,amount) values(p_loan_id,u,p_amount);
 v_balance:=v_balance-p_amount;
 update rp_loan_simulations set outstanding_balance=v_balance,status=case when v_balance=0 then 'repaid' else 'active' end,repaid_at=case when v_balance=0 then now() else null end where id=p_loan_id;
 return jsonb_build_object('normal_balance',w.normal_balance,'loan_balance',w.loan_balance,'outstanding_balance',v_balance,'simulation_only',true);
end; $$;

revoke all on function public.rp_sim_wallet_state() from public,anon;
revoke all on function public.rp_sim_borrow(integer) from public,anon;
revoke all on function public.rp_sim_purchase_item(uuid,integer,integer) from public,anon;
revoke all on function public.rp_sim_repay(uuid,integer) from public,anon;
grant execute on function public.rp_sim_wallet_state(),public.rp_sim_borrow(integer),public.rp_sim_purchase_item(uuid,integer,integer),public.rp_sim_repay(uuid,integer) to authenticated;
