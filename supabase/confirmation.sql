-- Reference numbers and confirmation emails. Run after schema.sql. Safe to run again.
begin;

alter table public.applications add column if not exists ref text;
alter table public.applications add column if not exists confirmation_sent_at timestamptz;
alter table public.applications alter column ref set default 'RYG-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
update public.applications set ref = 'RYG-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)) where ref is null;
create unique index if not exists applications_ref_key on public.applications (ref);

-- Same checks as before, but it now returns the reference number.
drop function if exists public.submit_application(text,text,text,text,text,text,text,text,text,text,boolean,text);
create or replace function public.submit_application(
  p_first_name text, p_surname text, p_gender text, p_age_bracket text, p_qualification text,
  p_institution text, p_employment text, p_industry text, p_whatsapp text, p_email text, p_consent boolean, p_website text default ''
) returns text language plpgsql security definer set search_path = '' as $$
declare v_ip text; v_ref text;
begin
  if coalesce(p_website, '') <> '' then return null; end if;  -- bot trap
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
    select ref into v_ref from public.applications where email = lower(btrim(p_email)) and whatsapp = p_whatsapp;
  exception when check_violation or not_null_violation then
    raise exception 'Some details are not valid. Please check the form and try again.';
  end;
  return v_ref;
end $$;

revoke all on function public.submit_application(text,text,text,text,text,text,text,text,text,text,boolean,text) from public;
grant execute on function public.submit_application(text,text,text,text,text,text,text,text,text,text,boolean,text) to anon, authenticated;
notify pgrst, 'reload schema';
commit;
