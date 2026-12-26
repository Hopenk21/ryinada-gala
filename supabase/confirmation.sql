-- Confirmation email from the website. Already applied to the live database on 26 Dec 2026. Safe to run again.
alter table public.applications add column if not exists confirmation_sent_at timestamptz;
-- Email is now sent by api/confirm.js, so stop the Brevo trigger to avoid duplicates.
drop trigger if exists gala_confirmation on public.applications;
notify pgrst, 'reload schema';

create or replace function public.claim_confirmation(p_ref text, p_email text) returns text
language sql security definer set search_path = '' as $$
  update public.applications set confirmation_sent_at = now()
  where ref = p_ref and email = lower(btrim(p_email)) and confirmation_sent_at is null
  returning first_name
$$;
revoke all on function public.claim_confirmation(text, text) from public;
grant execute on function public.claim_confirmation(text, text) to anon;
notify pgrst, 'reload schema';
