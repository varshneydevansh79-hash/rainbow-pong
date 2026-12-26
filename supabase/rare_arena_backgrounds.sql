-- Rainbow Pong: Rare animated Arena Backgrounds
-- Safe to rerun. Adds/updates the five Rare backgrounds at 100 RC each.
-- Their procedural canvas scenes and animations are implemented in game.js.

ALTER TABLE public.rp_shop_items
  ADD COLUMN IF NOT EXISTS collection text NOT NULL DEFAULT 'featured';

UPDATE public.rp_shop_items AS s
SET rarity = 'rare',
    price = 100,
    collection = 'rare',
    art_emoji = v.emoji,
    active = true
FROM (VALUES
  ('Aurora Borealis', '🌌'),
  ('Black Hole', '🕳️'),
  ('Neon Metropolis', '🌃'),
  ('Celestial Realm', '✨'),
  ('Dragon''s Lair', '🐉')
) AS v(name, emoji)
WHERE s.category = 'background'
  AND lower(s.name) = lower(v.name);

INSERT INTO public.rp_shop_items
  (name, category, collection, rarity, price, art_emoji, active)
SELECT v.name, 'background', 'rare', 'rare', 100, v.emoji, true
FROM (VALUES
  ('Aurora Borealis', '🌌'),
  ('Black Hole', '🕳️'),
  ('Neon Metropolis', '🌃'),
  ('Celestial Realm', '✨'),
  ('Dragon''s Lair', '🐉')
) AS v(name, emoji)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.rp_shop_items AS s
  WHERE s.category = 'background'
    AND lower(s.name) = lower(v.name)
);
