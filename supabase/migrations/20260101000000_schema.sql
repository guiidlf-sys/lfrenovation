-- Rénovation LF : schéma, calculs, verrous et règles de sécurité.
-- Principe : tout est fermé par défaut (RLS). Seul un compte présent dans
-- `profils` avec le rôle admin accède aux données de gestion.

-- ---------------------------------------------------------------- Accès
create table public.profils (
  id uuid primary key references auth.users (id) on delete cascade,
  nom text not null default '',
  role text not null default 'aucun' check (role in ('admin', 'aucun')),
  created_at timestamptz not null default now()
);

create function public.est_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profils where id = (select auth.uid()) and role = 'admin');
$$;
revoke all on function public.est_admin() from public;
grant execute on function public.est_admin() to anon, authenticated, service_role;

-- ---------------------------------------------------------------- Contenu du site
create table public.parametres (
  id text primary key check (id in ('site', 'facturation')),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table public.prestations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  titre text not null check (titre <> ''),
  icone text not null default 'maison',
  resume text not null default '',
  description text not null default '',
  points jsonb not null default '[]' check (jsonb_typeof(points) = 'array'),
  photo text not null default '',
  ordre int not null default 0,
  actif boolean not null default true
);

create table public.realisations (
  id uuid primary key default gen_random_uuid(),
  titre text not null check (titre <> ''),
  categorie text not null default '',
  ville text not null default '',
  annee text not null default '',
  description text not null default '',
  photos jsonb not null default '[]' check (jsonb_typeof(photos) = 'array'),
  avant text,
  apres text,
  illustratif boolean not null default false,
  publie boolean not null default true,
  ordre int not null default 0
);

-- ---------------------------------------------------------------- Gestion
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  type text not null default 'particulier' check (type in ('particulier', 'professionnel')),
  nom text not null default '',
  prenom text not null default '',
  societe text not null default '',
  siret text not null default '',
  telephone text not null default '',
  email text not null default '',
  adresse text not null default '',
  code_postal text not null default '',
  ville text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  check (nom <> '' or societe <> '')
);

create table public.demandes (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (length(nom) between 1 and 120),
  prenom text not null default '' check (length(prenom) <= 120),
  telephone text not null default '' check (length(telephone) <= 40),
  email text not null default '' check (length(email) <= 200),
  adresse text not null default '' check (length(adresse) <= 300),
  type_travaux text not null default '' check (length(type_travaux) <= 200),
  surface text not null default '' check (length(surface) <= 60),
  budget text not null default '' check (length(budget) <= 60),
  description text not null default '' check (length(description) <= 5000),
  date_souhaitee date,
  fichiers jsonb not null default '[]' check (jsonb_typeof(fichiers) = 'array'),
  statut text not null default 'nouvelle' check (statut in ('nouvelle', 'en_cours', 'traitee', 'archivee')),
  client_id uuid references public.clients (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.chantiers (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (nom <> ''),
  client_id uuid references public.clients (id) on delete set null,
  adresse text not null default '',
  date_debut date,
  date_fin date,
  budget numeric(12, 2) not null default 0 check (budget >= 0),
  statut text not null default 'a_venir' check (statut in ('a_venir', 'en_cours', 'en_pause', 'termine')),
  taches jsonb not null default '[]' check (jsonb_typeof(taches) = 'array'),
  photos jsonb not null default '[]' check (jsonb_typeof(photos) = 'array'),
  notes text not null default '',
  created_at timestamptz not null default now(),
  check (date_fin is null or date_debut is null or date_fin >= date_debut)
);

create table public.devis (
  id uuid primary key default gen_random_uuid(),
  numero text unique,
  source text not null default 'cree' check (source in ('cree', 'importe')),
  fichier jsonb,
  client_id uuid references public.clients (id) on delete set null,
  chantier_id uuid references public.chantiers (id) on delete set null,
  objet text not null default '',
  adresse_chantier text not null default '',
  date_emission date not null default current_date,
  date_validite date,
  date_travaux date,
  duree_travaux text not null default '',
  date_reponse date,
  statut text not null default 'brouillon'
    check (statut in ('brouillon', 'envoye', 'en_attente', 'accepte', 'refuse', 'expire')),
  lignes jsonb not null default '[]' check (jsonb_typeof(lignes) = 'array'),
  total_ht numeric(12, 2) not null default 0,
  total_tva numeric(12, 2) not null default 0,
  total_ttc numeric(12, 2) not null default 0,
  notes text not null default '',
  conditions text not null default '',
  created_at timestamptz not null default now()
);

create table public.factures (
  id uuid primary key default gen_random_uuid(),
  numero text unique,
  type text not null default 'facture' check (type in ('facture', 'acompte', 'solde', 'avoir')),
  client_id uuid references public.clients (id) on delete set null,
  devis_id uuid references public.devis (id) on delete set null,
  chantier_id uuid references public.chantiers (id) on delete set null,
  avoir_de uuid references public.factures (id),
  objet text not null default '',
  adresse_chantier text not null default '',
  date_emission date not null default current_date,
  date_echeance date not null default current_date + 30,
  date_prestation date,
  statut text not null default 'brouillon' check (statut in ('brouillon', 'emise', 'annulee')),
  lignes jsonb not null default '[]' check (jsonb_typeof(lignes) = 'array'),
  total_ht numeric(12, 2) not null default 0,
  total_tva numeric(12, 2) not null default 0,
  total_ttc numeric(12, 2) not null default 0,
  notes text not null default '',
  conditions text not null default '',
  client_fige jsonb,
  derniere_relance date,
  created_at timestamptz not null default now(),
  check ((statut = 'brouillon') = (numero is null)),
  check (type <> 'avoir' or avoir_de is not null)
);
-- Un seul avoir par facture.
create unique index un_avoir_par_facture on public.factures (avoir_de) where avoir_de is not null;

create table public.paiements (
  id uuid primary key default gen_random_uuid(),
  facture_id uuid not null references public.factures (id) on delete restrict,
  date date not null default current_date,
  montant numeric(12, 2) not null check (montant <> 0),
  moyen text not null default 'Virement',
  note text not null default '',
  created_at timestamptz not null default now()
);

create table public.evenements (
  id uuid primary key default gen_random_uuid(),
  titre text not null check (titre <> ''),
  type text not null default 'rappel'
    check (type in ('rdv_client', 'visite', 'travaux', 'echeance_devis', 'echeance_facture', 'rappel')),
  -- Heures locales françaises, au format AAAA-MM-JJ ou AAAA-MM-JJTHH:MM.
  debut text not null check (debut ~ '^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$'),
  fin text not null check (fin ~ '^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$'),
  journee boolean not null default false,
  client_id uuid references public.clients (id) on delete set null,
  chantier_id uuid references public.chantiers (id) on delete set null,
  lieu text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  check (fin >= debut)
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (nom <> ''),
  categorie text not null default 'Autres',
  path text not null unique,
  mime text not null default '',
  taille bigint not null default 0,
  client_id uuid references public.clients (id) on delete set null,
  chantier_id uuid references public.chantiers (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.compteurs (
  cle text primary key,
  valeur int not null check (valeur > 0)
);
-- Limite d'envois du formulaire public. L'adresse IP n'est conservée que hachée, 24 h.
create table public.envois_demandes (
  id bigint generated always as identity primary key,
  empreinte text not null,
  created_at timestamptz not null default now()
);

create index on public.devis (client_id);
create index on public.devis (chantier_id);
create index on public.factures (client_id);
create index on public.factures (devis_id);
create index on public.factures (chantier_id);
create index on public.paiements (facture_id);
create index on public.chantiers (client_id);
create index on public.evenements (debut);
create index on public.evenements (client_id);
create index on public.evenements (chantier_id);
create index on public.documents (client_id);
create index on public.documents (chantier_id);
create index on public.demandes (client_id);
create index on public.envois_demandes (empreinte, created_at);

-- ---------------------------------------------------------------- Calculs
-- La base recalcule toujours les montants : le navigateur ne peut pas les imposer.
create function public.calculer_totaux() returns trigger
language plpgsql set search_path = '' as $$
begin
  with l as (
    select coalesce((e ->> 'tva')::numeric, 0) as tva,
           round(round(coalesce((e ->> 'quantite')::numeric, 0), 3) * round(coalesce((e ->> 'prix')::numeric, 0), 2), 2) as ht
    from jsonb_array_elements(new.lignes) e
    where e ->> 'type' is distinct from 'titre'
  ), g as (
    select sum(ht) as base, round(sum(ht) * round(tva, 2) / 100, 2) as montant from l group by tva
  )
  select coalesce(sum(base), 0), coalesce(sum(montant), 0) into new.total_ht, new.total_tva from g;
  new.total_ttc := new.total_ht + new.total_tva;
  return new;
end $$;
create trigger a_totaux before insert or update of lignes, total_ht, total_tva, total_ttc on public.devis
  for each row execute function public.calculer_totaux();
create trigger a_totaux before insert or update of lignes, total_ht, total_tva, total_ttc on public.factures
  for each row execute function public.calculer_totaux();

-- ---------------------------------------------------------------- Verrous de facturation
create function public.proteger_facture() returns trigger
language plpgsql set search_path = '' as $$
declare emission boolean := coalesce(current_setting('lf.emission', true), '') = '1';
begin
  if tg_op = 'DELETE' then
    if old.statut <> 'brouillon' then
      raise exception 'Une facture émise ne peut pas être supprimée. Établissez un avoir.';
    end if;
    return old;
  end if;
  if emission then return new; end if;
  if tg_op = 'INSERT' then
    if new.statut <> 'brouillon' then raise exception 'Une facture commence toujours en brouillon.'; end if;
    return new;
  end if;
  if old.statut = 'brouillon' then
    if new.statut <> 'brouillon' then raise exception 'Utilisez « Émettre » pour valider la facture.'; end if;
  elsif (to_jsonb(new) - array['derniere_relance', 'chantier_id', 'devis_id'])
     is distinct from (to_jsonb(old) - array['derniere_relance', 'chantier_id', 'devis_id']) then
    raise exception 'Une facture émise ne peut plus être modifiée. Établissez un avoir.';
  end if;
  return new;
end $$;
create trigger b_proteger before insert or update or delete on public.factures
  for each row execute function public.proteger_facture();

create function public.verifier_paiement() returns trigger
language plpgsql set search_path = '' as $$
declare f public.factures; autres numeric; reste numeric;
begin
  -- Le verrou évite deux encaissements simultanés au-delà du montant dû.
  select * into f from public.factures where id = new.facture_id for update;
  if f.id is null or f.statut = 'brouillon' then
    raise exception 'Émettez la facture avant d''enregistrer un paiement.';
  end if;
  select coalesce(sum(montant), 0) into autres from public.paiements where facture_id = f.id and id <> new.id;
  reste := f.total_ttc - autres;
  if (f.total_ttc >= 0 and (new.montant < 0 or new.montant > reste))
     or (f.total_ttc < 0 and (new.montant > 0 or new.montant < reste)) then
    raise exception 'Le montant dépasse le reste à payer.';
  end if;
  return new;
end $$;
create trigger verifier before insert or update on public.paiements
  for each row execute function public.verifier_paiement();

create function public.proteger_client() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.factures where client_id = old.id and statut <> 'brouillon') then
    raise exception 'Ce client a des factures émises : elles doivent être conservées.';
  end if;
  return old;
end $$;
create trigger proteger before delete on public.clients
  for each row execute function public.proteger_client();

-- ---------------------------------------------------------------- Numérotation
create function public.prochain_numero(prefixe text, annee text) returns text
language plpgsql security definer set search_path = '' as $$
declare n int; c text := prefixe || '-' || annee;
begin
  insert into public.compteurs as k (cle, valeur) values (c, 1)
  on conflict (cle) do update set valeur = k.valeur + 1
  returning valeur into n;
  return c || '-' || lpad(n::text, greatest(4, length(n::text)), '0');
end $$;
revoke all on function public.prochain_numero(text, text) from public, anon, authenticated;

create function public.numero_devis(jour date) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if not public.est_admin() then raise exception 'Accès refusé.' using errcode = '42501'; end if;
  return public.prochain_numero(
    coalesce((select data ->> 'prefixe_devis' from public.parametres where id = 'facturation'), 'D'),
    to_char(jour, 'YYYY'));
end $$;

create function public.emettre_facture(facture uuid) returns public.factures
language plpgsql security definer set search_path = '' as $$
declare f public.factures; c public.clients; jour date := (now() at time zone 'Europe/Paris')::date;
begin
  if not public.est_admin() then raise exception 'Accès refusé.' using errcode = '42501'; end if;
  select * into f from public.factures where id = facture for update;
  if f.id is null or f.statut <> 'brouillon' then raise exception 'Cette facture est déjà émise.'; end if;
  select * into c from public.clients where id = f.client_id;
  if c.id is null then raise exception 'Choisissez un client avant d''émettre la facture.'; end if;
  if f.total_ttc = 0 then raise exception 'Le montant de la facture est nul.'; end if;
  perform set_config('lf.emission', '1', true);
  update public.factures set
    statut = 'emise',
    date_emission = jour,
    date_echeance = jour + greatest(0, f.date_echeance - f.date_emission),
    client_fige = to_jsonb(c) - array['id', 'notes', 'created_at'],
    numero = public.prochain_numero(
      coalesce((select data ->> 'prefixe_facture' from public.parametres where id = 'facturation'), 'F'),
      to_char(jour, 'YYYY'))
  where id = facture returning * into f;
  if f.type = 'avoir' then
    update public.factures set statut = 'annulee' where id = f.avoir_de and statut = 'emise';
    if not found then raise exception 'La facture d''origine est déjà annulée.'; end if;
  end if;
  perform set_config('lf.emission', '', true);
  return f;
end $$;
revoke all on function public.numero_devis(date), public.emettre_facture(uuid) from public, anon;
grant execute on function public.numero_devis(date), public.emettre_facture(uuid) to authenticated;

-- ---------------------------------------------------------------- Droits et RLS
revoke all on all tables in schema public from anon, authenticated;
grant select on public.prestations, public.realisations, public.parametres to anon;
grant select on public.profils to authenticated;
grant select, insert, update, delete on
  public.parametres, public.prestations, public.realisations, public.clients, public.demandes, public.chantiers,
  public.devis, public.factures, public.paiements, public.evenements, public.documents
  to authenticated;
grant all on all tables in schema public to service_role;
grant usage on all sequences in schema public to service_role;

do $$
declare t text;
begin
  foreach t in array array['profils', 'parametres', 'prestations', 'realisations', 'clients', 'demandes', 'chantiers',
    'devis', 'factures', 'paiements', 'evenements', 'documents', 'compteurs', 'envois_demandes'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
  foreach t in array array['parametres', 'prestations', 'realisations', 'clients', 'demandes', 'chantiers',
    'devis', 'factures', 'paiements', 'evenements', 'documents'] loop
    execute format('create policy admin_tout on public.%I for all to authenticated
      using ((select public.est_admin())) with check ((select public.est_admin()))', t);
  end loop;
end $$;
create policy lire_son_profil on public.profils for select to authenticated using (id = (select auth.uid()));
-- Le public ne voit que le contenu publié ; l'IBAN et les réglages de facturation restent privés.
create policy site_public on public.parametres for select to anon, authenticated using (id = 'site');
create policy prestations_publiques on public.prestations for select to anon, authenticated using (actif);
create policy realisations_publiques on public.realisations for select to anon, authenticated using (publie);

-- ---------------------------------------------------------------- Fichiers
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('prive', 'prive', false, 15728640, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic',
    'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']),
  ('public', 'public', true, 15728640, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
create policy lf_admin_fichiers on storage.objects for all to authenticated
  using (bucket_id in ('prive', 'public') and (select public.est_admin()))
  with check (bucket_id in ('prive', 'public') and (select public.est_admin()));

-- ---------------------------------------------------------------- Synchronisation entre appareils
do $$
declare t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['parametres', 'prestations', 'realisations', 'clients', 'demandes', 'chantiers',
      'devis', 'factures', 'paiements', 'evenements', 'documents'] loop
      execute format('alter publication supabase_realtime add table public.%I', t);
    end loop;
  end if;
end $$;
