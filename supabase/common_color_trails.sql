-- Common Color Trail collection
-- Idempotent: updates existing entries and inserts any missing entries.
-- All seven trails are now active at the exact owner-approved prices.

with trail_prices(name, price, art_emoji) as (
  values
    ('Red',15,'🔴'),
    ('Orange',15,'🟠'),
    ('Yellow',16,'🟡'),
    ('Green',17,'🟢'),
    ('Blue',20,'🔵'),
    ('Indigo',21,'🔷'),
    ('Violet',24,'🟣')
)
update public.rp_shop_items i
set price = p.price,
    active = true,
    rarity = 'common',
    limited = false,
    art_emoji = p.art_emoji
from trail_prices p
where i.category = 'trail'
  and lower(i.name) = lower(p.name);

insert into public.rp_shop_items
  (name, category, rarity, price, art_emoji, active, limited)
select p.name, 'trail', 'common', p.price, p.art_emoji, true, false
from (
  values
    ('Red',15,'🔴'),
    ('Orange',15,'🟠'),
    ('Yellow',16,'🟡'),
    ('Green',17,'🟢'),
    ('Blue',20,'🔵'),
    ('Indigo',21,'🔷'),
    ('Violet',24,'🟣')
) as p(name,price,art_emoji)
where not exists (
  select 1
  from public.rp_shop_items i
  where i.category = 'trail'
    and lower(i.name) = lower(p.name)
);
