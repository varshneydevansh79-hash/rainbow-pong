-- Wheel of Juice WRLD
-- Cost: 125 RC per spin
-- Prizes: raincoins, trails, backgrounds, unowned paddles
-- Weighted toward common items; duplicates refund 80% of item price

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
  chosen record;
  prize_type text;
  prize_item public.rp_shop_items%rowtype;
  coin_amount bigint;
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

  -- Build weighted prize pool from active items + coin prizes
  -- Weights: common 50, uncommon 25, rare 12, epic 6, legendary 3, mythic 2
  -- Coin prizes share a collective weight of ~30
  create temporary table if not exists _wheel_pool (
    kind text not null,           -- 'item' or 'coins'
    item_id uuid,
    coin_amount bigint,
    weight numeric not null,
    label text not null
  ) on commit drop;

  delete from _wheel_pool;

  -- Item prizes (skip paddles already owned by anyone; skip items this user already owns for weighting fairness is handled later)
  insert into _wheel_pool (kind, item_id, coin_amount, weight, label)
  select
    'item',
    s.id,
    null,
    case lower(s.rarity)
      when 'common' then 50
      when 'uncommon' then 25
      when 'rare' then 12
      when 'epic' then 6
      when 'legendary' then 3
      when 'mythic' then 2
      else 20
    end,
    s.name
  from rp_shop_items s
  where s.active = true
    and (s.ends_at is null or s.ends_at > now())
    and (not s.limited or coalesce(s.stock_remaining, 0) > 0)
    and (
      s.category <> 'paddle'
      or not exists (
        select 1 from rp_inventory i where i.item_id = s.id
      )
    );

  -- Pure raincoin prizes
  insert into _wheel_pool (kind, item_id, coin_amount, weight, label) values
    ('coins', null, 25,  10, '25 RC'),
    ('coins', null, 50,   8, '50 RC'),
    ('coins', null, 75,   6, '75 RC'),
    ('coins', null, 100,  4, '100 RC'),
    ('coins', null, 150,  2, '150 RC');

  select coalesce(sum(weight), 0) into total_weight from _wheel_pool;
  if total_weight <= 0 then
    raise exception 'Wheel has no prizes available right now';
  end if;

  -- Weighted random roll
  roll := random() * total_weight;

  select * into chosen
  from (
    select *,
           sum(weight) over (order by item_id nulls last, coin_amount nulls last, label) as cum
    from _wheel_pool
  ) t
  where cum >= roll
  order by cum
  limit 1;

  if chosen is null then
    -- Fallback (should not happen)
    select * into chosen from _wheel_pool order by weight desc limit 1;
  end if;

  -- Charge the spin
  update rp_wallets
  set balance = balance - spin_cost, updated_at = now()
  where user_id = u;

  if chosen.kind = 'coins' then
    coin_amount := chosen.coin_amount;
    update rp_wallets
    set balance = balance + coin_amount, updated_at = now()
    where user_id = u;

    select balance into new_balance from rp_wallets where user_id = u;

    result := jsonb_build_object(
      'ok', true,
      'type', 'coins',
      'amount', coin_amount,
      'label', chosen.label,
      'duplicate', false,
      'refund', 0,
      'balance', new_balance,
      'message', 'You won ' || coin_amount || ' RC!'
    );
  else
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
        'duplicate', true,
        'refund', refund,
        'balance', new_balance,
        'message', 'Duplicate ' || prize_item.name || ' — refunded ' || refund || ' RC (80%)'
      );
    else
      -- Paddle uniqueness + one-paddle-per-user rules
      if prize_item.category = 'paddle' then
        if exists (select 1 from rp_inventory where item_id = prize_item.id) then
          -- Race: someone else got it; convert to 80% refund of listed price
          refund := greatest(0, floor(prize_item.price * 0.8)::bigint);
          update rp_wallets set balance = balance + refund, updated_at = now() where user_id = u;
          select balance into new_balance from rp_wallets where user_id = u;
          result := jsonb_build_object(
            'ok', true,
            'type', 'duplicate',
            'item_id', prize_item.id,
            'item_name', prize_item.name,
            'category', prize_item.category,
            'rarity', prize_item.rarity,
            'duplicate', true,
            'refund', refund,
            'balance', new_balance,
            'message', prize_item.name || ' was taken — refunded ' || refund || ' RC'
          );
        elsif exists (
          select 1 from rp_inventory i
          join rp_shop_items s on s.id = i.item_id
          where i.user_id = u and s.category = 'paddle'
        ) then
          -- User already has a paddle; treat as duplicate refund instead of forcing surrender
          refund := greatest(0, floor(prize_item.price * 0.8)::bigint);
          update rp_wallets set balance = balance + refund, updated_at = now() where user_id = u;
          select balance into new_balance from rp_wallets where user_id = u;
          result := jsonb_build_object(
            'ok', true,
            'type', 'duplicate',
            'item_id', prize_item.id,
            'item_name', prize_item.name,
            'category', prize_item.category,
            'rarity', prize_item.rarity,
            'duplicate', true,
            'refund', refund,
            'balance', new_balance,
            'message', 'You already own a Personal Paddle — refunded ' || refund || ' RC for ' || prize_item.name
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
    end if;
  end if;

  return result;
end;
$$;

grant execute on function public.rp_spin_juice_wheel() to authenticated;
