-- Confirmation email from the website. Already applied to the live database on 26 Dec 2026. Safe to run again.
alter table public.applications add column if not exists confirmation_sent_at timestamptz;
-- Email is now sent by api/confirm.js, so stop the Brevo trigger to avoid duplicates.
drop trigger if exists gala_confirmation on public.applications;
notify pgrst, 'reload schema';
