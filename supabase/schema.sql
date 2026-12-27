-- RYINADA Gala applications. Run once in Supabase > SQL Editor. Safe to run again.
create table if not exists public.applications (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  first_name    text not null check (char_length(first_name) between 1 and 60),
  surname       text not null check (char_length(surname) between 1 and 60),
  gender        text not null check (gender in ('Female','Male','Other')),
  age_bracket   text not null check (age_bracket in ('18-24','25-29','30-35','36-45','46-59','60+')),
  qualification text not null check (qualification in ('Below Matric','Matric / NSC','Higher Certificate','TVET / N Certificate','Diploma','Advanced Diploma','Bachelor''s Degree','Honours / Postgraduate Diploma','Master''s Degree','Doctorate (PhD)')),
  institution   text not null check (char_length(institution) between 1 and 100),
  employment    text not null check (employment in ('Unemployed','Employed','Self-employed','Retired')),
  whatsapp      text not null check (whatsapp ~ '^0[6-8][0-9]{8}$'),
  email         text not null check (char_length(email) <= 120 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  consent_at    timestamptz not null default now(),
  unique (email, whatsapp)
);
-- Added later, so existing databases get it too (older rows stay empty).
alter table public.applications add column if not exists industry text
  check (industry in ('Agriculture and agro-processing','Arts, media and entertainment','Construction and property','Education and training','Energy and utilities','Engineering','Financial services and accounting','Government and public service','Health and social services','Information technology','Legal','Legislature','Local government','Manufacturing','Mining','Non-profit and community work','Parliamentarian','Retail and wholesale','Tourism and hospitality','Transport and logistics','Other'));
create table if not exists public.admins (user_id uuid primary key references auth.users(id) on delete cascade);
-- Used for rate limiting. Stores a hash, never the raw IP address.
create table if not exists public.submission_log (ip_hash text not null, at timestamptz not null default now());

alter table public.applications   enable row level security;
alter table public.admins         enable row level security;
alter table public.submission_log enable row level security;
revoke all on public.applications, public.admins, public.submission_log from anon, authenticated;
grant select, delete on public.applications to authenticated;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

drop policy if exists "organisers read" on public.applications;
create policy "organisers read" on public.applications for select to authenticated using (public.is_admin());
drop policy if exists "organisers delete" on public.applications;
create policy "organisers delete" on public.applications for delete to authenticated using (public.is_admin());

-- Remove the earlier version of the function, which had no industry.
drop function if exists public.submit_application(text,text,text,text,text,text,text,text,text,boolean,text);

-- The only way the public can write.
create or replace function public.submit_application(
  p_first_name text, p_surname text, p_gender text, p_age_bracket text, p_qualification text,
  p_institution text, p_employment text, p_industry text, p_whatsapp text, p_email text, p_consent boolean, p_website text default ''
) returns void language plpgsql security definer set search_path = '' as $$
declare v_ip text;
begin
  if coalesce(p_website, '') <> '' then return; end if;  -- bot trap
  if p_consent is not true then raise exception 'Consent is required.'; end if;

  if p_industry is null then raise exception 'Please choose an industry.'; end if;

  v_ip := md5(coalesce(split_part(nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for', ',', 1), 'unknown'));
  delete from public.submission_log where at < now() - interval '1 hour';
  -- Generous per-network limit, because many phones share one mobile-network address.
  if (select count(*) from public.submission_log where ip_hash = v_ip) >= 30
     or (select count(*) from public.submission_log) >= 500 then
    raise exception 'Too many applications right now. Please try again in an hour.';
  end if;
  insert into public.submission_log (ip_hash) values (v_ip);

  begin
    insert into public.applications (first_name, surname, gender, age_bracket, qualification, institution, employment, industry, whatsapp, email)
    values (btrim(p_first_name), btrim(p_surname), p_gender, p_age_bracket, p_qualification, btrim(p_institution), p_employment, p_industry, p_whatsapp, lower(btrim(p_email)))
    on conflict (email, whatsapp) do nothing;  -- repeat submissions are not stored twice
  exception when check_violation or not_null_violation then
    raise exception 'Some details are not valid. Please check the form and try again.';
  end;
end $$;

revoke all on function public.submit_application(text,text,text,text,text,text,text,text,text,text,boolean,text) from public;
grant execute on function public.submit_application(text,text,text,text,text,text,text,text,text,text,boolean,text) to anon, authenticated;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated, anon;
