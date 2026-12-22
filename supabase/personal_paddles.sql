-- Rainbow Pong: Personal Paddle collection and cosmetic price update
-- Run in Supabase SQL Editor. Safe to rerun.
update public.rp_shop_items set price=50 where category='background';
insert into public.rp_shop_items(name,category,rarity,price,art_emoji,active)
select v.name,'paddle',v.rarity,75,v.emoji,true
from (values
 ('Inferno','rare','🔥'),('Frostbite','rare','❄️'),('Thunderstrike','epic','⚡'),
 ('Royal Gold','legendary','👑'),('Liquid Chrome','epic','💿'),('Obsidian','legendary','🖤'),
 ('Holo Shift','epic','🌈'),('Neon Circuit','rare','💚'),('Plasma Core','epic','🟣'),
 ('Andromeda','legendary','🌌'),('Supernova','legendary','💥'),('Black Hole','mythic','🌑')
) as v(name,rarity,emoji)
where not exists(select 1 from public.rp_shop_items s where s.category='paddle' and lower(s.name)=lower(v.name));
