-- Wheel of Juice WRLD (8 fixed sectors)
-- Cost: 125 RC
-- Prizes: Blue/Orange/Green trails (common),
--         Volcano + Enchanted Forest backgrounds (uncommon),
--         Phoenix Rebirth trail + Neon Metropolis + Black Hole backgrounds (rare)
-- Duplicates refund 80% of item price

create or replace function public.rp_spin_juice_wheel()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  u uuid := auth.uid();
  bal bigint;
  spin_cost constant bigint := 125;
  total_weight numeric := 0;
  roll numeric;
  chosen record;
  prize_item public.rp_shop_items%rowtype;
  already_owned boolean := false;
  refund bigint := 0;
  new_balance bigint;
  result jsonb;
begin
  if u is null then
    raise exception 'Log in first';
  end if;

  insert into rp_wallets(user_id, balance)
  values (u, 0)
  on conflict (user_id) do nothing;

  select balance into bal from rp_wallets where user_id = u for update;
  if bal < spin_cost then
    raise exception 'Not enough RC (need 125)';
  end if;

  create temporary table if not exists _wheel_pool (
    item_id uuid not null,
    weight numeric not null,
    label text not null
  ) on commit drop;

  delete from _wheel_pool;

  -- Fixed 8-item pool by name (case-insensitive). Weights match client wheel.
  insert into _wheel_pool (item_id, weight, label)
  select s.id,
    case
      when lower(s.name) in ('blue', 'orange', 'green') then 22
      when lower(s.name) in ('volcano', 'volcanoe', 'enchanted forest') then 12
      when lower(s.name) = 'phoenix rebirth' then 4
      when lower(s.name) in ('neon metropolis', 'black hole') then 3
      else 10
    end,
    s.name
  from rp_shop_items s
  where s.active = true
    and (s.ends_at is null or s.ends_at > now())
    and (not s.limited or coalesce(s.stock_remaining, 0) > 0)
    and lower(s.name) in (
      'blue', 'orange', 'green',
      'volcano', 'volcanoe', 'enchanted forest',
      'phoenix rebirth',
      'neon metropolis', 'black hole'
    );

  select coalesce(sum(weight), 0) into total_weight from _wheel_pool;
  if total_weight <= 0 then
    raise exception 'Wheel prizes are not set up in the shop yet';
  end if;

  roll := random() * total_weight;

  select * into chosen
  from (
    select *,
           sum(weight) over (order by item_id, label) as cum
    from _wheel_pool
  ) t
  where cum >= roll
  order by cum
  limit 1;

  if chosen is null then
    select * into chosen from _wheel_pool order by weight desc limit 1;
  end if;

  -- Charge 125 RC
  update rp_wallets
  set balance = balance - spin_cost, updated_at = now()
  where user_id = u;

  select * into prize_item from rp_shop_items where id = chosen.item_id;

  already_owned := exists (
    select 1 from rp_inventory where user_id = u and item_id = prize_item.id
  );

  if already_owned then
    refund := greatest(0, floor(prize_item.price * 0.8)::bigint);
    update rp_wallets
    set balance = balance + refund, updated_at = now()
    where user_id = u;

    select balance into new_balance from rp_wallets where user_id = u;

    result := jsonb_build_object(
      'ok', true,
      'type', 'duplicate',
      'item_id', prize_item.id,
      'item_name', prize_item.name,
      'category', prize_item.category,
      'rarity', prize_item.rarity,
      'art_emoji', prize_item.art_emoji,
      'duplicate', true,
      'refund', refund,
      'balance', new_balance,
      'message', 'Duplicate ' || prize_item.name || ' — refunded ' || refund || ' RC (80%)'
    );
  else
    if prize_item.limited then
      update rp_shop_items set stock_remaining = stock_remaining - 1 where id = prize_item.id;
    end if;
    insert into rp_inventory(user_id, item_id, category, equipped)
    values (u, prize_item.id, prize_item.category, false);

    select balance into new_balance from rp_wallets where user_id = u;

    result := jsonb_build_object(
      'ok', true,
      'type', 'item',
      'item_id', prize_item.id,
      'item_name', prize_item.name,
      'category', prize_item.category,
      'rarity', prize_item.rarity,
      'art_emoji', prize_item.art_emoji,
      'duplicate', false,
      'refund', 0,
      'balance', new_balance,
      'message', 'You won ' || prize_item.name || '!'
    );
  end if;

  return result;
end;
$$;

grant execute on function public.rp_spin_juice_wheel() to authenticated;
