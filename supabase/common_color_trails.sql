-- Common Color Trail collection
-- Safe to run more than once. Items remain inactive until the owner assigns
-- their exact prices (15–25 RC) and changes active to true.
insert into public.rp_shop_items
  (name,category,rarity,price,art_emoji,active,limited)
select v.name,'trail','common',15,v.art_emoji,false,false
from (values
  ('Red','🔴'),
  ('Orange','🟠'),
  ('Yellow','🟡'),
  ('Green','🟢'),
  ('Blue','🔵'),
  ('Indigo','🔷'),
  ('Violet','🟣')
) as v(name,art_emoji)
where not exists (
  select 1 from public.rp_shop_items i
  where i.category='trail' and lower(i.name)=lower(v.name)
);
