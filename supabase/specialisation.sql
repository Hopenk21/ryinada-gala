-- Field within the industry (applied to the live database on 2026-12-27).
alter table public.applications add column if not exists specialisation text check (char_length(specialisation) <= 100);
-- submit_application also takes p_specialisation (text, default '') and stores it in this column.
