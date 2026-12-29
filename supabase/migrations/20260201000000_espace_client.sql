-- Rénovation LF : comptes clients, messagerie et rendez-vous demandés en ligne.
-- Un client ne lit aucune table de gestion : il passe par `mon_espace()`, qui ne renvoie
-- que ses propres données, sans les notes internes ni les brouillons.

-- ---------------------------------------------------------------- Tables
create table public.comptes_clients (
  id uuid primary key references auth.users (id) on delete cascade,
  client_id uuid not null unique references public.clients (id) on delete cascade,
  visite_vue_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  auteur text not null check (auteur in ('client', 'entreprise')),
  texte text not null default '' check (length(texte) <= 4000),
  fichiers jsonb not null default '[]' check (jsonb_typeof(fichiers) = 'array'),
  lu_at timestamptz,
  created_at timestamptz not null default now(),
  check (texte <> '' or jsonb_array_length(fichiers) > 0)
);
create index on public.messages (client_id, created_at);

-- Un rendez-vous demandé par un client attend la réponse de l'entreprise.
alter table public.evenements
  add column statut text not null default 'confirme' check (statut in ('confirme', 'demande', 'refuse')),
  add column motif text not null default '' check (length(motif) <= 500);

-- ---------------------------------------------------------------- Un message envoyé ne se réécrit pas
create function public.proteger_message() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.created_at := now();
    if public.est_admin() then new.auteur := 'entreprise'; end if;
  else
    new.auteur := old.auteur; new.texte := old.texte; new.fichiers := old.fichiers; new.created_at := old.created_at;
  end if;
  return new;
end $$;
create trigger proteger before insert or update on public.messages
  for each row execute function public.proteger_message();

-- ---------------------------------------------------------------- Compte client
create function public.mon_client_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select client_id from public.comptes_clients where id = (select auth.uid());
$$;

-- À la première connexion, le compte est relié à la fiche client qui porte la même adresse e-mail,
-- mais seulement si cette adresse a été prouvée par le lien reçu. Sinon une fiche est créée.
create function public.ouvrir_compte() returns uuid
language plpgsql security definer set search_path = '' as $$
declare u auth.users; c uuid; prouvee boolean; memes uuid[]; m jsonb;
begin
  if auth.uid() is null then raise exception 'Connectez-vous.' using errcode = '42501'; end if;
  if public.est_admin() then return null; end if;
  -- Deux appareils connectés en même temps ne créent pas deux fiches.
  perform pg_advisory_xact_lock(hashtext('lf-compte:' || auth.uid()::text));
  c := public.mon_client_id();
  if c is not null then return c; end if;
  select * into u from auth.users where id = auth.uid();
  m := coalesce(u.raw_user_meta_data, '{}');
  prouvee := u.email_confirmed_at is not null and u.confirmation_sent_at is not null;
  if prouvee then
    select array_agg(x.id) into memes from public.clients x
    where lower(trim(x.email)) = lower(u.email)
      and not exists (select 1 from public.comptes_clients k where k.client_id = x.id);
    if array_length(memes, 1) = 1 then c := memes[1]; end if;
  end if;
  if c is null then
    insert into public.clients (nom, prenom, telephone, email) values (
      coalesce(nullif(left(trim(m ->> 'nom'), 120), ''), split_part(u.email, '@', 1)),
      coalesce(left(trim(m ->> 'prenom'), 120), ''), coalesce(left(trim(m ->> 'telephone'), 40), ''), u.email)
    returning id into c;
  end if;
  insert into public.comptes_clients (id, client_id) values (auth.uid(), c);
  return c;
end $$;

create function public.mon_espace() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c uuid := public.ouvrir_compte(); devis jsonb; factures jsonb; reglages jsonb;
begin
  if c is null then return null; end if;
  select coalesce(jsonb_agg(to_jsonb(d) - array['chantier_id', 'created_at'] order by d.date_emission desc), '[]') into devis
    from public.devis d where d.client_id = c and d.statut <> 'brouillon';
  select coalesce(jsonb_agg(to_jsonb(f) - array['chantier_id', 'derniere_relance', 'created_at'] order by f.date_emission desc), '[]') into factures
    from public.factures f where f.client_id = c and f.statut <> 'brouillon';
  -- Les mentions imprimées sur les PDF ne partent qu'aux clients qui en ont un ; l'IBAN, avec une facture.
  if jsonb_array_length(devis) + jsonb_array_length(factures) > 0 then
    select data into reglages from public.parametres where id = 'facturation';
    if jsonb_array_length(factures) = 0 then reglages := reglages - array['iban', 'bic']; end if;
  end if;
  return jsonb_build_object(
    'client', (select to_jsonb(x) - array['notes', 'created_at'] from public.clients x where x.id = c),
    'visite_vue', (select visite_vue_at is not null from public.comptes_clients where id = auth.uid()),
    'demandes', (select coalesce(jsonb_agg(to_jsonb(d) order by d.created_at desc), '[]') from public.demandes d where d.client_id = c),
    'devis', devis, 'factures', factures, 'facturation', coalesce(reglages, '{}'),
    'paiements', (select coalesce(jsonb_agg(to_jsonb(p) - 'note' order by p.date), '[]')
      from public.paiements p join public.factures f on f.id = p.facture_id where f.client_id = c),
    'messages', (select coalesce(jsonb_agg(to_jsonb(m) order by m.created_at), '[]') from public.messages m where m.client_id = c),
    -- Ni le titre ni les notes : l'entreprise les écrit pour elle-même.
    'rdv', (select coalesce(jsonb_agg(r order by r ->> 'debut'), '[]') from (
      select jsonb_build_object('id', e.id, 'type', e.type, 'debut', e.debut, 'fin', e.fin, 'journee', e.journee,
        'lieu', e.lieu, 'statut', e.statut, 'motif', e.motif) r
      from public.evenements e where e.client_id = c and e.type in ('rdv_client', 'visite', 'travaux')
      union all
      select jsonb_build_object('id', h.id, 'type', 'travaux', 'debut', h.date_debut, 'fin', coalesce(h.date_fin, h.date_debut), 'journee', true,
        'lieu', h.adresse, 'statut', 'confirme', 'motif', '')
      from public.chantiers h where h.client_id = c and h.date_debut is not null) s));
end $$;

create function public.envoyer_message(texte text, fichiers jsonb default '[]') returns public.messages
language plpgsql security definer set search_path = '' as $$
declare c uuid := public.mon_client_id(); m public.messages; joints jsonb;
begin
  if c is null then raise exception 'Connectez-vous pour écrire un message.' using errcode = '42501'; end if;
  if jsonb_typeof(coalesce(fichiers, '[]')) <> 'array' or jsonb_array_length(coalesce(fichiers, '[]')) > 8 then
    raise exception 'Huit fichiers au maximum par message.'; end if;
  if (select count(*) from public.messages x where x.client_id = c and x.auteur = 'client' and x.created_at > now() - interval '1 hour') >= 40 then
    raise exception 'Beaucoup de messages en peu de temps. Réessayez dans une heure ou appelez-nous.'; end if;
  -- Seuls les fichiers réellement déposés dans le dossier du client sont acceptés.
  select coalesce(jsonb_agg(jsonb_build_object('path', o.name, 'nom', left(f ->> 'nom', 200),
      'taille', coalesce((o.metadata ->> 'size')::bigint, 0), 'mime', coalesce(o.metadata ->> 'mimetype', ''))), '[]')
    into joints
    from jsonb_array_elements(coalesce(fichiers, '[]')) f
    join storage.objects o on o.bucket_id = 'prive' and o.name = f ->> 'path' and o.name like 'messages/' || c || '/%';
  insert into public.messages (client_id, auteur, texte, fichiers)
    values (c, 'client', left(trim(coalesce(texte, '')), 4000), joints) returning * into m;
  return m;
end $$;

create function public.marquer_messages_lus() returns void
language sql security definer set search_path = '' as $$
  update public.messages set lu_at = now()
  where client_id = public.mon_client_id() and auteur = 'entreprise' and lu_at is null;
$$;

create function public.demander_rdv(debut text, fin text, motif text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare c public.clients; e uuid; demain text := to_char((now() at time zone 'Europe/Paris')::date + 1, 'YYYY-MM-DD');
begin
  select * into c from public.clients where id = public.mon_client_id();
  if c.id is null then raise exception 'Connectez-vous pour demander un rendez-vous.' using errcode = '42501'; end if;
  if debut !~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$' or fin !~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$' or fin <= debut
    or left(debut, 10) <> left(fin, 10) then raise exception 'Date de rendez-vous incorrecte.'; end if;
  if debut < demain or debut > to_char(current_date + 370, 'YYYY-MM-DD') then raise exception 'Choisissez un jour à partir de demain.'; end if;
  perform pg_advisory_xact_lock(hashtext('lf-rdv:' || c.id::text));
  if (select count(*) from public.evenements x where x.client_id = c.id and x.statut = 'demande') >= 3 then
    raise exception 'Vous avez déjà trois demandes en attente. Nous revenons vers vous très vite.'; end if;
  insert into public.evenements (titre, type, debut, fin, client_id, lieu, statut, motif) values (
    'Rendez-vous avec ' || coalesce(nullif(c.societe, ''), trim(c.prenom || ' ' || c.nom)), 'rdv_client', debut, fin, c.id,
    concat_ws(', ', nullif(c.adresse, ''), nullif(trim(c.code_postal || ' ' || c.ville), '')), 'demande', left(trim(coalesce(motif, '')), 500))
  returning id into e;
  return e;
end $$;

create function public.annuler_demande_rdv(rdv uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.evenements where id = rdv and client_id = public.mon_client_id() and statut = 'demande';
$$;

create function public.terminer_visite() returns void
language sql security definer set search_path = '' as $$
  update public.comptes_clients set visite_vue_at = coalesce(visite_vue_at, now()) where id = (select auth.uid());
$$;

-- Le client s'est inscrit avec une autre adresse que celle de sa fiche : on réunit les deux fiches.
create function public.relier_compte(depuis uuid, vers uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare t text;
begin
  if not public.est_admin() then raise exception 'Accès refusé.' using errcode = '42501'; end if;
  if depuis = vers or not exists (select 1 from public.comptes_clients where client_id = depuis) then
    raise exception 'Cette fiche n''a pas de compte client.'; end if;
  if exists (select 1 from public.comptes_clients where client_id = vers) then
    raise exception 'La fiche choisie a déjà un compte client.'; end if;
  if exists (select 1 from public.factures where client_id = depuis and statut <> 'brouillon') then
    raise exception 'Cette fiche a des factures émises : elle ne peut pas être réunie à une autre.'; end if;
  update public.comptes_clients set client_id = vers where client_id = depuis;
  foreach t in array array['messages', 'demandes', 'evenements', 'chantiers', 'devis', 'factures', 'documents'] loop
    execute format('update public.%I set client_id = $1 where client_id = $2', t) using vers, depuis;
  end loop;
  delete from public.clients where id = depuis;
end $$;

-- ---------------------------------------------------------------- Droits
revoke all on public.comptes_clients, public.messages from anon, authenticated;
grant select on public.comptes_clients to authenticated;
grant select, insert, update, delete on public.messages to authenticated;
grant all on public.comptes_clients, public.messages to service_role;
alter table public.comptes_clients enable row level security;
alter table public.messages enable row level security;
create policy admin_lit on public.comptes_clients for select to authenticated using ((select public.est_admin()));
create policy admin_tout on public.messages for all to authenticated
  using ((select public.est_admin())) with check ((select public.est_admin()));
-- Lecture directe de ses messages, nécessaire à la réception instantanée.
create policy mes_messages on public.messages for select to authenticated using (client_id = (select public.mon_client_id()));

revoke all on function public.mon_client_id(), public.ouvrir_compte(), public.mon_espace(), public.envoyer_message(text, jsonb),
  public.marquer_messages_lus(), public.demander_rdv(text, text, text), public.annuler_demande_rdv(uuid),
  public.terminer_visite(), public.relier_compte(uuid, uuid), public.proteger_message() from public, anon;
grant execute on function public.mon_client_id(), public.ouvrir_compte(), public.mon_espace(), public.envoyer_message(text, jsonb),
  public.marquer_messages_lus(), public.demander_rdv(text, text, text), public.annuler_demande_rdv(uuid),
  public.terminer_visite(), public.relier_compte(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------- Fichiers
create function public.fichier_de_mon_espace(chemin text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.messages where client_id = public.mon_client_id() and fichiers @> jsonb_build_array(jsonb_build_object('path', chemin)))
    or exists (select 1 from public.demandes where client_id = public.mon_client_id() and fichiers @> jsonb_build_array(jsonb_build_object('path', chemin)))
    or exists (select 1 from public.devis where client_id = public.mon_client_id() and statut <> 'brouillon' and fichier ->> 'path' = chemin);
$$;
create function public.peut_deposer(chemin text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.mon_client_id() is not null
    and chemin like 'messages/' || public.mon_client_id() || '/%'
    and (select count(*) from storage.objects where bucket_id = 'prive' and name like 'messages/' || public.mon_client_id() || '/%'
      and created_at > now() - interval '1 day') < 60;
$$;
revoke all on function public.fichier_de_mon_espace(text), public.peut_deposer(text) from public, anon;
grant execute on function public.fichier_de_mon_espace(text), public.peut_deposer(text) to authenticated;
create policy lf_client_lit on storage.objects for select to authenticated
  using (bucket_id = 'prive' and (select public.fichier_de_mon_espace(name)));
create policy lf_client_depose on storage.objects for insert to authenticated
  with check (bucket_id = 'prive' and public.peut_deposer(name));

-- ---------------------------------------------------------------- Synchronisation
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.messages, public.comptes_clients;
  end if;
end $$;
