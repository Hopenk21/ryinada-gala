-- One application per person: one per email address and one per WhatsApp number.
create or replace function public.canonical_email(e text) returns text
language sql immutable set search_path = '' as $$
  select case when d in ('gmail.com','googlemail.com') then replace(l, '.', '') || '@gmail.com' else l || '@' || d end
  from (select split_part(split_part(lower(btrim(e)), '@', 1), '+', 1) as l, split_part(lower(btrim(e)), '@', 2) as d) p
$$;
revoke all on function public.canonical_email(text) from public, anon, authenticated;

create unique index if not exists applications_one_per_email on public.applications (public.canonical_email(email));
create unique index if not exists applications_one_per_whatsapp on public.applications (whatsapp);

create or replace function public.person_key(p_first text, p_surname text, p_age text, p_institution text) returns text
language sql immutable set search_path = '' as $$
  select least(f, s) || '|' || greatest(f, s) || '|' || p_age || '|' || regexp_replace(lower(p_institution), '[^[:alnum:]]', '', 'g')
  from (select regexp_replace(lower(p_first), '[^[:alpha:]]', '', 'g') as f, regexp_replace(lower(p_surname), '[^[:alpha:]]', '', 'g') as s) n
$$;
revoke all on function public.person_key(text, text, text, text) from public, anon, authenticated;
create unique index if not exists applications_one_per_person on public.applications (public.person_key(first_name, surname, age_bracket, institution));

-- Returns 'DUPLICATE' (not an error) so the attempt still counts towards the rate limit.
create or replace function public.submit_application(p_first_name text, p_surname text, p_gender text, p_age_bracket text, p_qualification text, p_institution text, p_employment text, p_industry text, p_whatsapp text, p_email text, p_consent boolean, p_website text default ''::text)
returns text language plpgsql security definer set search_path = '' as $function$
declare v_ip text; v_ref text;
begin
  if coalesce(p_website, '') <> '' then return null; end if;
  if p_consent is not true then raise exception 'Consent is required.'; end if;
  if p_industry is null then raise exception 'Please choose an industry.'; end if;

  v_ip := md5(coalesce(split_part(nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for', ',', 1), 'unknown'));
  delete from public.submission_log where at < now() - interval '1 hour';
  if (select count(*) from public.submission_log where ip_hash = v_ip) >= 30
     or (select count(*) from public.submission_log) >= 500 then
    raise exception 'Too many applications right now. Please try again in an hour.';
  end if;
  insert into public.submission_log (ip_hash) values (v_ip);

  if exists (select 1 from public.applications
             where whatsapp = p_whatsapp or public.canonical_email(email) = public.canonical_email(p_email)
                or public.person_key(first_name, surname, age_bracket, institution) = public.person_key(p_first_name, p_surname, p_age_bracket, p_institution)) then
    return 'DUPLICATE';
  end if;

  begin
    insert into public.applications (first_name, surname, gender, age_bracket, qualification, institution, employment, industry, whatsapp, email)
    values (btrim(p_first_name), btrim(p_surname), p_gender, p_age_bracket, p_qualification, btrim(p_institution), p_employment, p_industry, p_whatsapp, lower(btrim(p_email)))
    returning ref into v_ref;
  exception
    when unique_violation then return 'DUPLICATE';
    when check_violation or not_null_violation then
      raise exception 'Some details are not valid. Please check the form and try again.';
  end;
  return v_ref;
end $function$;
