-- Étape 4 : limite de l'offre gratuite appliquée aussi côté serveur (10 scans par jour, heure de Paris).
create function public.enforce_scan_quota() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  is_premium boolean;
  today_count int;
begin
  select p.premium into is_premium from public.profiles p where p.id = new.user_id;
  if coalesce(is_premium, false) then
    return new;
  end if;
  select count(*) into today_count from public.scans s
    where s.user_id = new.user_id
      and s.scanned_at >= date_trunc('day', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris';
  if today_count >= 10 then
    raise exception 'quota_scans_atteint' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger scans_quota before insert on public.scans
  for each row execute function public.enforce_scan_quota();

revoke execute on function public.enforce_scan_quota() from public, anon, authenticated;

-- App sans compte (connexion anonyme) : e-mail facultatif, demandé après le quiz d'accueil pour la newsletter.
alter table public.profiles
  add column newsletter_email text check (newsletter_email is null or newsletter_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  add column newsletter_consent boolean not null default false,
  add column newsletter_consent_at timestamptz;
