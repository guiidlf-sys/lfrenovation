"use client";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Download, Mail, MapPin, Pencil, Phone, Plus, Trash2 } from "lucide-react";
import { estDue, etatFacture, resteAPayer, statutDevis } from "@/lib/calculs";
import { aujourdhui, correspond, dateFr, euros, nomClient, telLien } from "@/lib/format";
import { blobCsv, csvClients } from "@/lib/csv";
import { ETATS_FACTURE, STATUTS_CHANTIER, STATUTS_DEVIS } from "@/lib/libelles";
import { magasin } from "@/lib/store";
import { NOMS_TABLES } from "@/lib/types";
import { telecharger } from "@/lib/telecharger";
import { adresseClient } from "./actions";
import { usePro } from "./donnees";
import { ChoixClient, FenetreClient, GestionDocuments } from "./partages";
import { BarreEnregistrer, Bloc, Etiquette, Fenetre, Lien, Recherche, Tete, Texte, Vide } from "./ui";

export function ListeClients() {
  const { db } = usePro();
  const router = useRouter();
  const params = useSearchParams();
  const [rech, setRech] = useState("");
  const [nouveau, setNouveau] = useState(false);
  useEffect(() => { if (params.get("nouveau")) setNouveau(true); }, [params]);
  const clients = useMemo(() => db.clients.map((c) => ({ c, devis: db.devis.filter((d) => d.client_id === c.id).length, du: db.factures.filter((f) => f.client_id === c.id && estDue(f, db.paiements)).reduce((s, f) => s + resteAPayer(f, db.paiements), 0) })).sort((a, b) => nomClient(a.c).localeCompare(nomClient(b.c), "fr")), [db]);
  const vus = clients.filter(({ c }) => correspond(rech, c.nom, c.prenom, c.societe, c.telephone, c.email, c.adresse, c.ville, c.code_postal));
  return (
    <>
      <Tete titre="Clients"><button className="btn btn-orange" onClick={() => setNouveau(true)}><Plus className="size-5" aria-hidden />Nouveau client</button></Tete>
      <div className="mb-4 flex flex-wrap gap-3"><Recherche valeur={rech} onValeur={setRech} placeholder="Nom, téléphone, e-mail ou ville" />
        <button className="btn btn-clair" onClick={() => void telecharger(blobCsv(csvClients(vus.map((x) => x.c))), `clients-${aujourdhui()}.csv`)}><Download className="size-5" aria-hidden />Exporter (CSV)</button></div>
      {vus.length ? (
        <ul className="carte divide-y divide-gris-200 overflow-hidden">
          {vus.map(({ c, devis, du }) => (
            <li key={c.id} className="flex items-center gap-2 pr-3 transition hover:bg-orange-50">
              <Lien href={`/pro/clients/${c.id}`} className="grid min-w-0 flex-1 gap-x-4 px-4 py-3.5 md:grid-cols-[1.3fr_1fr_1.2fr] md:items-center md:px-5">
                <strong className="truncate">{nomClient(c)}</strong><span className="truncate text-gris-700">{c.ville}</span>
                <span className="text-gris-600">{devis} devis{du > 0 && <strong className="chiffres text-[#96182a]">, doit {euros(du)}</strong>}</span>
              </Lien>
              {c.telephone && <a href={telLien(c.telephone)} className="btn btn-clair btn-petit" aria-label={`Appeler ${nomClient(c)}`}><Phone className="size-5" aria-hidden /><span className="chiffres hidden md:inline">{c.telephone}</span></a>}
            </li>
          ))}
        </ul>
      ) : <Vide titre={db.clients.length ? "Aucun client ne correspond" : "Votre fichier client est vide"} texte={db.clients.length ? "Vérifiez l'orthographe ou cherchez par téléphone." : "Ajoutez un client, ou créez-le directement depuis un devis."} />}
      {nouveau && <FenetreClient onFermer={() => { setNouveau(false); if (params.get("nouveau")) router.replace("/pro/clients"); }} onOk={(c) => router.push(`/pro/clients/${c.id}`)} />}
    </>
  );
}

/** Compte de connexion du client, messagerie, et réunion avec une fiche déjà existante. */
function CompteDuClient({ id }: { id: string }) {
  const { db, essayer, relire, demander } = usePro();
  const router = useRouter();
  const [vers, setVers] = useState<string | null>(null);
  const [ouvert, setOuvert] = useState(false);
  const compte = db.comptes_clients.find((k) => k.client_id === id);
  const messages = db.messages.filter((m) => m.client_id === id).length;
  return (
    <Bloc titre="Espace client">
      <p className="mb-4 text-gris-700">{compte ? `Compte créé le ${dateFr(compte.created_at)}. Ce client voit ses devis envoyés, ses factures, ses rendez-vous et vos messages.` : "Pas encore de compte. S'il en crée un avec l'adresse e-mail de cette fiche, il retrouvera ses documents."}</p>
      <div className="grid gap-2">
        <Lien href={`/pro/messages?client=${id}`} className="btn btn-clair">{messages ? `Messages (${messages})` : "Écrire un message"}</Lien>
        {compte && <button type="button" className="min-h-11 font-semibold underline" onClick={() => setOuvert(true)}>Relier à une fiche existante</button>}
      </div>
      {ouvert && (
        <Fenetre titre="Relier à une fiche existante" etroite onFermer={() => setOuvert(false)}>
          <p className="mb-4 text-gris-700">Utile si ce client s&apos;est inscrit avec une autre adresse e-mail que celle de sa fiche. Vérifiez bien qu&apos;il s&apos;agit de la même personne : elle verra les devis et factures de la fiche choisie.</p>
          <ChoixClient valeur={vers} onValeur={(v) => setVers(v)} />
          <button type="button" className="btn btn-orange mt-5 w-full" disabled={!vers || vers === id} onClick={async () => {
            if (!(await demander({ titre: "Réunir les deux fiches ?", texte: "Les messages et demandes passent sur la fiche choisie, puis cette fiche-ci est supprimée.", oui: "Réunir" }))) return;
            if (await essayer(async () => { await magasin.relierCompte(id, vers!); await relire(...NOMS_TABLES); return true; }, "Fiches réunies.")) router.push(`/pro/clients/${vers}`);
          }}>Réunir les fiches</button>
        </Fenetre>
      )}
    </Bloc>
  );
}

export function FicheClient() {
  const { id } = useParams<{ id: string }>();
  const { db, supprimer, demander, enregistrer } = usePro();
  const router = useRouter();
  const [edite, setEdite] = useState(false);
  const c = db.clients.find((x) => x.id === id);
  const [notes, setNotes] = useState(c?.notes ?? "");
  useEffect(() => setNotes(c?.notes ?? ""), [c?.notes]);
  if (!c) return <Vide titre="Ce client n'existe plus"><Lien href="/pro/clients" className="btn btn-nuit">Retour aux clients</Lien></Vide>;
  const devis = db.devis.filter((d) => d.client_id === id).sort((a, b) => b.date_emission.localeCompare(a.date_emission));
  const factures = db.factures.filter((f) => f.client_id === id).sort((a, b) => b.date_emission.localeCompare(a.date_emission));
  const chantiers = db.chantiers.filter((x) => x.client_id === id);
  const demandes = db.demandes.filter((x) => x.client_id === id);
  const messages = db.messages.filter((x) => x.client_id === id);
  const adresse = adresseClient(c);
  const ligne = (href: string, titre: string, detail: string, droite: React.ReactNode) => <li key={href}><Lien href={href} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 hover:text-orange-700"><span className="min-w-0"><strong className="block truncate">{titre}</strong><span className="chiffres text-[15px] text-gris-600">{detail}</span></span>{droite}</Lien></li>;
  return (
    <>
      <Tete titre={nomClient(c)} retour={["/pro/clients", "Tous les clients"]}>
        <button className="btn btn-clair" onClick={() => setEdite(true)}><Pencil className="size-5" aria-hidden />Modifier</button>
        <Lien href={`/pro/devis/nouveau?client=${c.id}`} className="btn btn-orange"><Plus className="size-5" aria-hidden />Nouveau devis</Lien>
      </Tete>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[20rem_1fr]">
        <div className="space-y-6">
          <Bloc titre="Coordonnées">
            <div className="grid gap-1">
              {c.societe && <p>{c.prenom} {c.nom}</p>}
              {c.telephone && <a className="flex min-h-11 items-center gap-3 font-semibold hover:text-orange-700" href={telLien(c.telephone)}><Phone className="size-5 text-orange-600" aria-hidden />{c.telephone}</a>}
              {c.email && <a className="flex min-h-11 items-center gap-3 font-semibold break-all hover:text-orange-700" href={`mailto:${c.email}`}><Mail className="size-5 shrink-0 text-orange-600" aria-hidden />{c.email}</a>}
              {adresse && <a className="flex min-h-11 items-center gap-3 font-semibold hover:text-orange-700" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(adresse)}`}><MapPin className="size-5 shrink-0 text-orange-600" aria-hidden />{adresse}</a>}
            </div>
          </Bloc>
          <CompteDuClient id={c.id} />
          <Bloc titre="Notes personnelles"><Texte aria-label="Notes personnelles" rows={5} valeur={notes} onValeur={setNotes} placeholder="Code d'entrée, préférences, choses à ne pas oublier" />
            <BarreEnregistrer modifie={notes !== c.notes} onEnregistrer={() => void enregistrer("clients", { ...c, notes }, "Notes enregistrées.")} /></Bloc>
          <button className="btn text-[#96182a] hover:bg-[#fde4e6]" onClick={async () => { if (await demander({ titre: `Supprimer ${nomClient(c)} ?`, texte: "Ses devis, chantiers et documents restent, mais ne seront plus reliés à un client. Ses messages sont effacés.", oui: "Supprimer", danger: true }) && await supprimer("clients", c.id, "Client supprimé.")) {
            for (const f of messages.flatMap((m) => m.fichiers)) await magasin.effacerFichier("prive", f.path).catch(() => undefined);
            router.push("/pro/clients");
          } }}><Trash2 className="size-5" aria-hidden />Supprimer le client</button>
        </div>
        <div className="min-w-0 space-y-6">
          <Bloc titre={`Devis (${devis.length})`}>{devis.length ? <ul className="divide-y divide-gris-200">{devis.map((d) => ligne(`/pro/devis/${d.id}`, d.objet || "Sans objet", `${d.numero}, ${dateFr(d.date_emission)}, ${euros(d.total_ttc)}`, <Etiquette ton={STATUTS_DEVIS[statutDevis(d)].ton}>{STATUTS_DEVIS[statutDevis(d)].label}</Etiquette>))}</ul> : <p className="text-gris-600">Aucun devis.</p>}</Bloc>
          <Bloc titre={`Factures (${factures.length})`}>{factures.length ? <ul className="divide-y divide-gris-200">{factures.map((f) => { const e = etatFacture(f, db.paiements); return ligne(`/pro/factures/${f.id}`, f.objet || "Sans objet", `${f.numero ?? "Brouillon"}, ${dateFr(f.date_emission)}, ${euros(f.total_ttc)}`, <Etiquette ton={ETATS_FACTURE[e].ton}>{ETATS_FACTURE[e].label}</Etiquette>); })}</ul> : <p className="text-gris-600">Aucune facture.</p>}</Bloc>
          <Bloc titre={`Chantiers (${chantiers.length})`} actions={<Lien href={`/pro/chantiers?nouveau=1&client=${c.id}`} className="font-semibold underline">Ajouter</Lien>}>{chantiers.length ? <ul className="divide-y divide-gris-200">{chantiers.map((x) => ligne(`/pro/chantiers/${x.id}`, x.nom, `${dateFr(x.date_debut)} au ${dateFr(x.date_fin)}`, <Etiquette ton={STATUTS_CHANTIER[x.statut].ton}>{STATUTS_CHANTIER[x.statut].label}</Etiquette>))}</ul> : <p className="text-gris-600">Aucun chantier.</p>}</Bloc>
          {demandes.length > 0 && <Bloc titre="Demandes reçues"><ul className="divide-y divide-gris-200">{demandes.map((d) => ligne(`/pro/demandes?id=${d.id}`, d.type_travaux, dateFr(d.created_at), null))}</ul></Bloc>}
          <Bloc titre="Documents"><GestionDocuments documents={db.documents.filter((d) => d.client_id === id)} clientId={id} /></Bloc>
        </div>
      </div>
      {edite && <FenetreClient initial={c} onFermer={() => setEdite(false)} />}
    </>
  );
}
