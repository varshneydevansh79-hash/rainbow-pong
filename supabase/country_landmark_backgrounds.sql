-- Rainbow Pong: Country landmark backgrounds
-- Run in Supabase SQL Editor. Safe to rerun.
-- All country backgrounds cost 50 RC.
-- England uses the England flag subdivision emoji sequence.

UPDATE public.rp_shop_items AS s
SET art_emoji = v.flag,
    collection = 'countries',
    price = 50,
    active = true
FROM (VALUES
  ('India', '🇮🇳'),
  ('UAE', '🇦🇪'),
  ('USA', '🇺🇸'),
  ('Japan', '🇯🇵'),
  ('Brazil', '🇧🇷'),
  ('Mexico', '🇲🇽'),
  ('Spain', '🇪🇸'),
  ('France', '🇫🇷'),
  ('Portugal', '🇵🇹'),
  ('Vatican City', '🇻🇦'),
  ('Canada', '🇨🇦'),
  ('England', U&'\+1F3F4\+E0067\+E0062\+E0065\+E006E\+E0067\+E007F')
) AS v(name, flag)
WHERE s.category = 'background'
  AND lower(s.name) = lower(v.name);

INSERT INTO public.rp_shop_items
  (name, category, collection, rarity, price, art_emoji, active)
SELECT v.name, 'background', 'countries', 'common', 50, v.flag, true
FROM (VALUES
  ('USA', '🇺🇸'),
  ('Japan', '🇯🇵'),
  ('Brazil', '🇧🇷'),
  ('Mexico', '🇲🇽'),
  ('Spain', '🇪🇸'),
  ('France', '🇫🇷'),
  ('Portugal', '🇵🇹'),
  ('Vatican City', '🇻🇦'),
  ('Canada', '🇨🇦'),
  ('England', U&'\+1F3F4\+E0067\+E0062\+E0065\+E006E\+E0067\+E007F')
) AS v(name, flag)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.rp_shop_items AS s
  WHERE s.category = 'background'
    AND lower(s.name) = lower(v.name)
);
