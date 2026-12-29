-- The 1200x630 card a Satahan entry shows when its link is shared. The CMS draws it when an
-- entry is published, saved or pulled from Notion, and stores it in the media bucket at
-- case-studies/{slug}/share/{hash}.png; the portfolio puts this path in og:image.
-- Null until the CMS has drawn one, and the portfolio then falls back to the site card.
alter table public.case_studies
  add column if not exists share_image_path text;
