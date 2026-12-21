-- Rainbow Pong Shop + Raincoins
-- Apply once in Supabase SQL Editor. Randomized wheel/chest rewards and wagering are intentionally not included.
create table if not exists public.rp_wallets(
 user_id uuid primary key references auth.users(id) on delete cascade,
 balance bigint not null default 0 check(balance>=0),
 updated_at timestamptz not null default now()
);
create table if not exists public.rp_shop_items(
 id uuid primary key default gen_random_uuid(),
 name text not null,
 category text not null check(category in ('trail','background','paddle')),
 rarity text not null default 'common' check(rarity in ('common','uncommon','rare','epic','legendary','mythic')),
 price bigint not null default 0 check(price>=0),
 art_emoji text not null default '🌈',
 active boolean not null default true,
 limited boolean not null default false,
 stock_total integer,
 stock_remaining integer,
 ends_at timestamptz,
 created_at timestamptz not null default now(),
 check(not limited or (stock_total is not null and stock_remaining is not null and stock_total>=0 and stock_remaining between 0 and stock_total))
);
create table if not exists public.rp_inventory(
 user_id uuid not null references auth.users(id) on delete cascade,
 item_id uuid not null references public.rp_shop_items(id) on delete cascade,
 category text not null check(category in ('trail','background','paddle')),
 acquired_at timestamptz not null default now(),
 equipped boolean not null default false,
 primary key(user_id,item_id)
);
create unique index if not exists rp_one_equipped_per_category on public.rp_inventory(user_id,category) where equipped;
create unique index if not exists rp_unique_global_paddle_owner on public.rp_inventory(item_id) where category='paddle';
create table if not exists public.rp_level_claims(
 user_id uuid not null references auth.users(id) on delete cascade,
 level integer not null,
 amount bigint not null,
 claimed_at timestamptz not null default now(),
 primary key(user_id,level)
);
alter table public.rp_wallets enable row level security;
alter table public.rp_shop_items enable row level security;
alter table public.rp_inventory enable row level security;
alter table public.rp_level_claims enable row level security;
drop policy if exists rp_shop_items_read on public.rp_shop_items;
create policy rp_shop_items_read on public.rp_shop_items for select to authenticated using(active);
drop policy if exists rp_wallet_own_read on public.rp_wallets;
create policy rp_wallet_own_read on public.rp_wallets for select to authenticated using(user_id=auth.uid());
drop policy if exists rp_inventory_own_read on public.rp_inventory;
create policy rp_inventory_own_read on public.rp_inventory for select to authenticated using(user_id=auth.uid());
drop policy if exists rp_claim_own_read on public.rp_level_claims;
create policy rp_claim_own_read on public.rp_level_claims for select to authenticated using(user_id=auth.uid());
revoke all on public.rp_wallets,public.rp_shop_items,public.rp_inventory,public.rp_level_claims from anon,authenticated;
grant select on public.rp_wallets,public.rp_shop_items,public.rp_inventory,public.rp_level_claims to authenticated;
create or replace function public.rp_level_reward(p_level integer) returns bigint language sql immutable as $$
 select greatest(1,round(25*ln(greatest(2,p_level+1))))::bigint;
$$;
create or replace function public.rp_purchase_item(p_item_id uuid) returns jsonb language plpgsql security definer set search_path=public as $$
declare u uuid:=auth.uid(); it public.rp_shop_items%rowtype; bal bigint;
begin
 if u is null then raise exception 'Log in first'; end if;
 select * into it from rp_shop_items where id=p_item_id and active for update;
 if not found then raise exception 'Item unavailable'; end if;
 if it.ends_at is not null and it.ends_at<=now() then raise exception 'This limited item has expired'; end if;
 if it.limited and coalesce(it.stock_remaining,0)<=0 then raise exception 'SOLD OUT'; end if;
 if exists(select 1 from rp_inventory where user_id=u and item_id=p_item_id) then raise exception 'Already owned'; end if;
 if it.category='paddle' and exists(select 1 from rp_inventory where item_id=p_item_id) then raise exception 'This Personal Paddle is already owned by another player'; end if;
 if it.category='paddle' and exists(select 1 from rp_inventory i join rp_shop_items x on x.id=i.item_id where i.user_id=u and x.category='paddle') then raise exception 'Surrender your current Personal Paddle first'; end if;
 insert into rp_wallets(user_id,balance) values(u,0) on conflict(user_id) do nothing;
 select balance into bal from rp_wallets where user_id=u for update;
 if bal<it.price then raise exception 'Not enough RC'; end if;
 update rp_wallets set balance=balance-it.price,updated_at=now() where user_id=u;
 if it.limited then update rp_shop_items set stock_remaining=stock_remaining-1 where id=p_item_id; end if;
 insert into rp_inventory(user_id,item_id,category,equipped) values(u,p_item_id,it.category,false);
 return jsonb_build_object('message','Purchased ' || it.name,'balance',bal-it.price);
end;$$;
create or replace function public.rp_equip_item(p_item_id uuid) returns jsonb language plpgsql security definer set search_path=public as $$
declare u uuid:=auth.uid(); cat text;
begin
 if u is null then raise exception 'Log in first'; end if;
 select category into cat from rp_shop_items where id=p_item_id and active;
 if not exists(select 1 from rp_inventory where user_id=u and item_id=p_item_id) then raise exception 'You do not own this item'; end if;
 if cat='paddle' then
   if exists(select 1 from rp_inventory i join rp_shop_items s on s.id=i.item_id where i.user_id=u and s.category='paddle' and i.item_id<>p_item_id) then raise exception 'Surrender your current Personal Paddle before equipping another'; end if;
   if exists(select 1 from rp_inventory where item_id=p_item_id and user_id<>u) then raise exception 'This Personal Paddle is owned by another player'; end if;
 end if;
 update rp_inventory i set equipped=false from rp_shop_items s where i.item_id=s.id and i.user_id=u and s.category=cat;
 update rp_inventory set equipped=true where user_id=u and item_id=p_item_id;
 return jsonb_build_object('equipped',true);
end;$$;
create or replace function public.rp_surrender_paddle() returns jsonb language plpgsql security definer set search_path=public as $$
declare u uuid:=auth.uid(); n integer;
begin
 if u is null then raise exception 'Log in first'; end if;
 delete from rp_inventory i using rp_shop_items s where i.item_id=s.id and i.user_id=u and s.category='paddle';
 get diagnostics n=row_count;
 if n=0 then raise exception 'You do not own a Personal Paddle'; end if;
 return jsonb_build_object('surrendered',true,'refund',0);
end;$$;
create or replace function public.rp_claim_level_reward(p_level integer) returns jsonb language plpgsql security definer set search_path=public as $$
declare u uuid:=auth.uid(); xp bigint; current_level integer; amount bigint;
begin
 if u is null then raise exception 'Log in first'; end if;
 select total_xp into xp from profiles where id=u;
 if not found then raise exception 'Profile not found'; end if;
 current_level:=rainbow_pong_level_for_xp(xp);
 if p_level<2 or p_level>current_level then raise exception 'Level reward is not available'; end if;
 amount:=rp_level_reward(p_level);
 insert into rp_level_claims(user_id,level,amount) values(u,p_level,amount);
 insert into rp_wallets(user_id,balance) values(u,amount) on conflict(user_id) do update set balance=rp_wallets.balance+excluded.balance,updated_at=now();
 return jsonb_build_object('claimed',true,'amount',amount);
end;$$;
grant execute on function public.rp_purchase_item(uuid),public.rp_equip_item(uuid),public.rp_surrender_paddle(),public.rp_claim_level_reward(integer) to authenticated;
