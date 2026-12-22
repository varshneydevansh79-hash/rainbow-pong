-- Uncommon Trail collection for Rainbow Pong
-- Idempotent: updates matching entries and inserts missing entries.
-- Prices (28-34 RC) sit above the existing Common trails (15-24 RC).

with trail_items(name, price, art_emoji) as (
  values
    ('Arctic Mist',28,'🌫️'),
    ('Aqua Ribbon',28,'〰️'),
    ('Starlight',29,'✨'),
    ('Nature''s Path',29,'🍃'),
    ('Crystal Shards',30,'💎'),
    ('Ember Rush',30,'🔥'),
    ('Silverline',31,'⚪'),
    ('Bubble Pop',31,'🫧'),
    ('Sunset Flow',32,'🌅'),
    ('Purple Haze',32,'💜'),
    ('Emerald Flow',33,'💚'),
    ('Static Pulse',33,'⚡'),
    ('Rose Stardust',34,'🌸'),
    ('Aqua Splash',34,'💦'),
    ('Prism Flow',34,'🌈')
)
update public.rp_shop_items i
set price=p.price, rarity='uncommon', active=true, limited=false, art_emoji=p.art_emoji
from trail_items p
where i.category='trail' and lower(i.name)=lower(p.name);

with trail_items(name, price, art_emoji) as (
  values
    ('Arctic Mist',28,'🌫️'),
    ('Aqua Ribbon',28,'〰️'),
    ('Starlight',29,'✨'),
    ('Nature''s Path',29,'🍃'),
    ('Crystal Shards',30,'💎'),
    ('Ember Rush',30,'🔥'),
    ('Silverline',31,'⚪'),
    ('Bubble Pop',31,'🫧'),
    ('Sunset Flow',32,'🌅'),
    ('Purple Haze',32,'💜'),
    ('Emerald Flow',33,'💚'),
    ('Static Pulse',33,'⚡'),
    ('Rose Stardust',34,'🌸'),
    ('Aqua Splash',34,'💦'),
    ('Prism Flow',34,'🌈')
)
insert into public.rp_shop_items(name,category,rarity,price,art_emoji,active,limited)
select p.name,'trail','uncommon',p.price,p.art_emoji,true,false
from trail_items p
where not exists (
  select 1 from public.rp_shop_items i
  where i.category='trail' and lower(i.name)=lower(p.name)
);
