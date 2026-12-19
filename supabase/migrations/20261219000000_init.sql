-- Étape 2 du MVP : schéma initial (voir docs/dossier.md, « Modèle de données »).
-- Chaque table utilisateur est protégée par RLS : on ne lit et n'écrit que ses propres lignes.

create extension if not exists "pgcrypto";

-- Types --------------------------------------------------------------------
create type public.diet as enum ('vegan', 'vegetarien', 'flexitarien');
create type public.recipe_source as enum ('catalogue', 'web', 'tiktok', 'manuel');
create type public.scan_verdict as enum ('vegan', 'vegetarien', 'non_vegan', 'inconnu');
create type public.import_status as enum ('en_attente', 'en_cours', 'termine', 'erreur');

-- Profils ------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text,
  diet public.diet not null default 'vegan',
  allergies text[] not null default '{}',
  budget_per_meal numeric(6, 2),
  household_size smallint not null default 1 check (household_size between 1 and 12),
  premium boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Crée le profil à l'inscription.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, first_name)
  values (new.id, new.raw_user_meta_data ->> 'first_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- « premium » n'est modifiable que côté serveur (webhook RevenueCat, rôle service).
create function public.protect_premium() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.premium is distinct from old.premium and (select auth.role()) <> 'service_role' then
    new.premium = old.premium;
  end if;
  return new;
end;
$$;

create trigger profiles_protect_premium before update on public.profiles
  for each row execute function public.protect_premium();

-- Recettes -----------------------------------------------------------------
create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  photo_url text,
  total_minutes smallint,
  servings smallint not null default 2,
  price_per_serving numeric(6, 2),
  protein_g numeric(5, 1),
  tags text[] not null default '{}',
  source public.recipe_source not null default 'manuel',
  source_url text,
  creator text,
  owner_id uuid references auth.users (id) on delete cascade, -- vide pour le catalogue
  created_at timestamptz not null default now(),
  check ((source = 'catalogue') = (owner_id is null))
);
create index recipes_owner_idx on public.recipes (owner_id);
create index recipes_tags_idx on public.recipes using gin (tags);

create table public.recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  position smallint not null,
  quantity numeric(8, 2),
  unit text,
  name text not null,
  aisle text,
  vegan_ok boolean not null default true,
  unique (recipe_id, position)
);

create table public.recipe_steps (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  position smallint not null,
  body text not null,
  timer_seconds integer,
  unique (recipe_id, position)
);

-- Carnet, menus, courses ---------------------------------------------------
create table public.saved_recipes (
  user_id uuid not null references auth.users (id) on delete cascade,
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  folder text,
  saved_at timestamptz not null default now(),
  primary key (user_id, recipe_id)
);

create table public.meal_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  week_start date not null, -- lundi de la semaine
  day smallint not null check (day between 0 and 6),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  servings smallint not null default 2
);
create index meal_plans_user_week_idx on public.meal_plans (user_id, week_start);

create table public.shopping_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  week_start date not null,
  name text not null,
  quantity text,
  aisle text,
  checked boolean not null default false,
  recipe_ids uuid[] not null default '{}'
);
create index shopping_items_user_week_idx on public.shopping_items (user_id, week_start);

-- Scans et imports ---------------------------------------------------------
create table public.scans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  ean text not null,
  product_name text,
  verdict public.scan_verdict not null default 'inconnu',
  scanned_at timestamptz not null default now()
);
create index scans_user_date_idx on public.scans (user_id, scanned_at desc);

create table public.imports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  url text not null,
  status public.import_status not null default 'en_attente',
  error text,
  recipe_id uuid references public.recipes (id) on delete set null,
  created_at timestamptz not null default now()
);
create index imports_user_date_idx on public.imports (user_id, created_at desc);

-- RLS ----------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.recipes enable row level security;
alter table public.recipe_ingredients enable row level security;
alter table public.recipe_steps enable row level security;
alter table public.saved_recipes enable row level security;
alter table public.meal_plans enable row level security;
alter table public.shopping_items enable row level security;
alter table public.scans enable row level security;
alter table public.imports enable row level security;

create policy "profil : lecture" on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy "profil : modification" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Catalogue lisible par tous, recettes perso par leur propriétaire.
create policy "recettes : lecture" on public.recipes for select to anon, authenticated
  using (owner_id is null or (select auth.uid()) = owner_id);
create policy "recettes : écriture" on public.recipes for all to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

create function public.can_read_recipe(rid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.recipes r
    where r.id = rid and (r.owner_id is null or r.owner_id = (select auth.uid()))
  );
$$;
create function public.owns_recipe(rid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.recipes r where r.id = rid and r.owner_id = (select auth.uid()));
$$;

create policy "ingrédients : lecture" on public.recipe_ingredients for select to anon, authenticated
  using (public.can_read_recipe(recipe_id));
create policy "ingrédients : écriture" on public.recipe_ingredients for all to authenticated
  using (public.owns_recipe(recipe_id)) with check (public.owns_recipe(recipe_id));
create policy "étapes : lecture" on public.recipe_steps for select to anon, authenticated
  using (public.can_read_recipe(recipe_id));
create policy "étapes : écriture" on public.recipe_steps for all to authenticated
  using (public.owns_recipe(recipe_id)) with check (public.owns_recipe(recipe_id));

create policy "carnet : les miennes" on public.saved_recipes for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id and public.can_read_recipe(recipe_id));
create policy "menus : les miens" on public.meal_plans for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id and public.can_read_recipe(recipe_id));
create policy "courses : les miennes" on public.shopping_items for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "scans : les miens" on public.scans for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
-- Les imports sont lus par l'utilisateur, et mis à jour par une Edge Function (rôle service).
create policy "imports : lecture" on public.imports for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "imports : création" on public.imports for insert to authenticated
  with check ((select auth.uid()) = user_id);

-- Quotas de l'offre gratuite (10 scans par jour, 3 imports par mois).
create function public.quota_status() returns table (scans_today int, imports_month int, premium boolean)
language sql stable security definer set search_path = '' as $$
  select
    (select count(*)::int from public.scans s
      where s.user_id = (select auth.uid()) and s.scanned_at >= date_trunc('day', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris'),
    (select count(*)::int from public.imports i
      where i.user_id = (select auth.uid()) and i.created_at >= date_trunc('month', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris'),
    coalesce((select p.premium from public.profiles p where p.id = (select auth.uid())), false);
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.quota_status() from public, anon;
grant execute on function public.quota_status() to authenticated;
