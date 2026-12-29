-- La demande de devis part du compte du client, comme un message : le site n'a plus besoin
-- d'aucune clé secrète. Le nom du compte, les fichiers et le nombre d'envois sont vérifiés ici.

create or replace function public.peut_deposer(chemin text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.mon_client_id() is not null
    and (chemin like 'messages/' || public.mon_client_id() || '/%' or chemin like 'demandes/' || public.mon_client_id() || '/%')
    and (select count(*) from storage.objects where bucket_id = 'prive'
      and (name like 'messages/' || public.mon_client_id() || '/%' or name like 'demandes/' || public.mon_client_id() || '/%')
      and created_at > now() - interval '1 day') < 60;
$$;

create function public.envoyer_demande(demande jsonb, fichiers jsonb default '[]') returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  c uuid := public.ouvrir_compte(); adr text := left(trim(coalesce(demande ->> 'adresse', '')), 300);
  tel text := left(trim(coalesce(demande ->> 'telephone', '')), 40); joints jsonb; morceaux text[]; d uuid; courriel text;
begin
  if c is null then raise exception 'Connectez-vous à votre compte client pour envoyer une demande.' using errcode = '42501'; end if;
  if trim(coalesce(demande ->> 'nom', '')) = '' or trim(coalesce(demande ->> 'type_travaux', '')) = ''
    or tel !~ '^[0-9[:space:]+().-]{10,20}$' or length(adr) < 3 or length(trim(coalesce(demande ->> 'description', ''))) < 10 then
    raise exception 'Formulaire incomplet.'; end if;
  if jsonb_typeof(coalesce(fichiers, '[]')) <> 'array' or jsonb_array_length(coalesce(fichiers, '[]')) > 8 then
    raise exception 'Huit fichiers au maximum par demande.'; end if;
  perform pg_advisory_xact_lock(hashtext('lf-demande:' || c::text));
  if (select count(*) from public.demandes x where x.client_id = c and x.created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Trop d''envois. Réessayez dans une heure ou appelez-nous.'; end if;
  -- Seuls les fichiers réellement déposés dans le dossier du client sont acceptés.
  select coalesce(jsonb_agg(jsonb_build_object('path', o.name, 'nom', left(f ->> 'nom', 200),
      'taille', coalesce((o.metadata ->> 'size')::bigint, 0), 'mime', coalesce(o.metadata ->> 'mimetype', ''))), '[]')
    into joints
    from jsonb_array_elements(coalesce(fichiers, '[]')) f
    join storage.objects o on o.bucket_id = 'prive' and o.name = f ->> 'path' and o.name like 'demandes/' || c || '/%';
  select email into courriel from auth.users where id = auth.uid();
  insert into public.demandes (nom, prenom, telephone, email, adresse, type_travaux, surface, budget, description, date_souhaitee, fichiers, client_id)
  values (left(trim(demande ->> 'nom'), 120), left(trim(coalesce(demande ->> 'prenom', '')), 120), tel, coalesce(courriel, ''), adr,
    left(trim(demande ->> 'type_travaux'), 200), left(trim(coalesce(demande ->> 'surface', '')), 60), left(trim(coalesce(demande ->> 'budget', '')), 60),
    left(trim(demande ->> 'description'), 5000), nullif(demande ->> 'date_souhaitee', '')::date, joints, c)
  returning id into d;
  -- La fiche client se complète avec la première demande, sans jamais écraser ce qui existe.
  update public.clients set telephone = tel where id = c and telephone = '';
  morceaux := regexp_match(adr, '^(.*?)[,[:space:]]*\y([0-9]{5})[[:space:]]+(.+)$');
  update public.clients set adresse = trim(coalesce(morceaux[1], adr)), code_postal = coalesce(morceaux[2], ''), ville = trim(coalesce(morceaux[3], ''))
    where id = c and adresse = '' and ville = '';
  return d;
end $$;
revoke all on function public.envoyer_demande(jsonb, jsonb) from public, anon;
grant execute on function public.envoyer_demande(jsonb, jsonb) to authenticated;
