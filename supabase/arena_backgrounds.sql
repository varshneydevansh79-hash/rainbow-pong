-- Rainbow Pong: initial Arena Background collection
-- Run once in Supabase SQL Editor. All backgrounds cost 75 RC.
alter table public.rp_shop_items
  add column if not exists collection text not null default 'featured';

update public.rp_shop_items
set collection='featured'
where category='background' and (collection is null or collection='');

insert into public.rp_shop_items(name,category,collection,rarity,price,art_emoji,active)
select v.name,'background',v.collection,'common',75,v.emoji,true
from (values
  ('Galaxy','featured','🌌'),
  ('Volcano','featured','🌋'),
  ('Cyber City','featured','🌃'),
  ('Ocean','featured','🌊'),
  ('Enchanted Forest','featured','🌲'),
  ('Sunset','featured','🌅'),
  ('Desert','featured','🏜️'),
  ('Downtown','featured','🏙️'),
  ('India','countries','🇮🇳'),
  ('UAE','countries','🇦🇪')
) as v(name,collection,emoji)
where not exists (
  select 1 from public.rp_shop_items s
  where s.category='background' and lower(s.name)=lower(v.name)
);

