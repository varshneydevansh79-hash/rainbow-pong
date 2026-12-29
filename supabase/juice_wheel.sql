-- Wheel of Juice WRLD (8 fixed sectors)
-- Cost: 125 RC
-- ONLY trails + backgrounds (never paddles)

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
  running numeric := 0;
  prize_item public.rp_shop_items%rowtype;
  already_owned boolean := false;
  refund bigint := 0;
  new_balance bigint;
  result jsonb;
  r record;
  chosen_id uuid;
  chosen_name text;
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

  -- Sum weights — trails/backgrounds only, never paddles
  select coalesce(sum(
    case
      when lower(s.name) in ('blue', 'orange', 'green') and s.category = 'trail' then 22
      when lower(s.name) in ('volcano', 'volcanoe', 'enchanted forest') and s.category = 'background' then 12
      when lower(s.name) = 'phoenix rebirth' and s.category = 'trail' then 4
      when lower(s.name) in ('neon metropolis', 'black hole') and s.category = 'background' then 3
      else 0
    end
  ), 0)
  into total_weight
  from rp_shop_items s
  where s.active = true
    and s.category in ('trail', 'background')
    and (s.ends_at is null or s.ends_at > now())
    and (not s.limited or coalesce(s.stock_remaining, 0) > 0)
    and (
      (lower(s.name) in ('blue', 'orange', 'green') and s.category = 'trail')
      or (lower(s.name) in ('volcano', 'volcanoe', 'enchanted forest') and s.category = 'background')
      or (lower(s.name) = 'phoenix rebirth' and s.category = 'trail')
      or (lower(s.name) in ('neon metropolis', 'black hole') and s.category = 'background')
    );

  if total_weight <= 0 then
    raise exception 'Wheel prizes are not set up in the shop yet';
  end if;

  roll := random() * total_weight;
  chosen_id := null;

  for r in
    select s.id, s.name, s.category,
      case
        when lower(s.name) in ('blue', 'orange', 'green') and s.category = 'trail' then 22
        when lower(s.name) in ('volcano', 'volcanoe', 'enchanted forest') and s.category = 'background' then 12
        when lower(s.name) = 'phoenix rebirth' and s.category = 'trail' then 4
        when lower(s.name) in ('neon metropolis', 'black hole') and s.category = 'background' then 3
        else 0
      end as weight
    from rp_shop_items s
    where s.active = true
      and s.category in ('trail', 'background')
      and (s.ends_at is null or s.ends_at > now())
      and (not s.limited or coalesce(s.stock_remaining, 0) > 0)
      and (
        (lower(s.name) in ('blue', 'orange', 'green') and s.category = 'trail')
        or (lower(s.name) in ('volcano', 'volcanoe', 'enchanted forest') and s.category = 'background')
        or (lower(s.name) = 'phoenix rebirth' and s.category = 'trail')
        or (lower(s.name) in ('neon metropolis', 'black hole') and s.category = 'background')
      )
    order by s.name, s.category
  loop
    if r.weight <= 0 then
      continue;
    end if;
    running := running + r.weight;
    if chosen_id is null and running >= roll then
      chosen_id := r.id;
      chosen_name := r.name;
    end if;
  end loop;

  if chosen_id is null then
    select s.id, s.name into chosen_id, chosen_name
    from rp_shop_items s
    where s.active = true
      and s.category in ('trail', 'background')
      and (
        (lower(s.name) in ('blue', 'orange', 'green') and s.category = 'trail')
        or (lower(s.name) in ('volcano', 'volcanoe', 'enchanted forest') and s.category = 'background')
        or (lower(s.name) = 'phoenix rebirth' and s.category = 'trail')
        or (lower(s.name) in ('neon metropolis', 'black hole') and s.category = 'background')
      )
    order by s.name
    limit 1;
  end if;

  if chosen_id is null then
    raise exception 'Wheel prizes are not set up in the shop yet';
  end if;

  update rp_wallets
  set balance = balance - spin_cost, updated_at = now()
  where user_id = u;

  select * into prize_item from rp_shop_items where id = chosen_id;

  -- Safety: never grant a paddle from the wheel
  if prize_item.category = 'paddle' then
    raise exception 'Wheel cannot award paddles';
  end if;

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
      update rp_shop_items
      set stock_remaining = stock_remaining - 1
      where id = prize_item.id
        and stock_remaining is not null;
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
