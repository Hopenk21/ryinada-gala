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

-- Reference = <application date, South African time>-<applicant number from 0200>.
create table if not exists public.ref_counter (id boolean primary key default true check (id), last int not null);
alter table public.ref_counter enable row level security;
revoke all on public.ref_counter from anon, authenticated;
insert into public.ref_counter (last) select count(*) from public.applications on conflict (id) do nothing;

create or replace function public.set_application_ref() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  -- A repeat submission is not stored again, so it must not use up a number.
  if exists (select 1 from public.applications where email = new.email and whatsapp = new.whatsapp) then return new; end if;
  update public.ref_counter set last = last + 1 where id returning last into n;
  new.ref := to_char(new.created_at at time zone 'Africa/Johannesburg', 'YYYYMMDD') || '-'
    || case when n < 10000 then lpad(n::text, 4, '0') else n::text end;
  return new;
end $$;
revoke all on function public.set_application_ref() from public, anon, authenticated;
drop trigger if exists set_application_ref on public.applications;
create trigger set_application_ref before insert on public.applications for each row execute function public.set_application_ref();
update public.ref_counter set last = greatest(last, 199);
