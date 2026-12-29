"use client";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import type { Chantier, PhotoChantier, StatutChantier } from "@/lib/types";
import { avancement, etatFacture, statutDevis, totalPaye } from "@/lib/calculs";
import { aujourdhui, correspond, dateFr, euros, eurosRond, nomClient } from "@/lib/format";
import { ETATS_FACTURE, STATUTS_CHANTIER, STATUTS_DEVIS } from "@/lib/libelles";
import { magasin } from "@/lib/store";
import { ZoneDepot } from "@/components/ui/fichiers";
import { Photo } from "@/components/ui/photo";
import { adresseClient } from "./actions";
import { usePro } from "./donnees";
import { ChoixClient, GestionDocuments } from "./partages";
import { BarreEnregistrer, Bloc, Champ, Choix, Etiquette, Fenetre, Filtres, Lien, Nombre, Recherche, Saisie, Tete, Texte, Vide } from "./ui";

const STATUTS = Object.entries(STATUTS_CHANTIER).map(([v, x]) => [v, x.label] as const);

function FenetreChantier({ initial, clientId, onFermer, onOk }: { initial?: Chantier; clientId?: string | null; onFermer: () => void; onOk?: (c: Chantier) => void }) {
  const { enregistrer, dire, db } = usePro();
  const [c, setC] = useState<Chantier>(() => initial ?? { id: crypto.randomUUID(), nom: "", client_id: clientId ?? null, adresse: adresseClient(db.clients.find((x) => x.id === clientId)), date_debut: aujourdhui(), date_fin: null, budget: 0, statut: "a_venir", taches: [], photos: [], notes: "", created_at: new Date().toISOString() });
  const m = <K extends keyof Chantier>(k: K, v: Chantier[K]) => setC((x) => ({ ...x, [k]: v }));
  return (
    <Fenetre titre={initial ? "Modifier le chantier" : "Nouveau chantier"} onFermer={onFermer}>
      <form className="grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={async (e) => {
        e.preventDefault();
        if (c.date_debut && c.date_fin && c.date_fin < c.date_debut) return dire("La date de fin doit suivre la date de début.", true);
        const r = await enregistrer("chantiers", c, initial ? "Chantier modifié." : "Chantier créé.");
        if (r) { onOk?.(r); onFermer(); }
      }}>
        <Champ label="Nom du chantier" className="sm:col-span-2"><Saisie required valeur={c.nom} onValeur={(v) => m("nom", v)} placeholder="Par exemple : cuisine de Mme Durand" /></Champ>
        <div className="sm:col-span-2"><ChoixClient valeur={c.client_id} onValeur={(id, cl) => setC((x) => ({ ...x, client_id: id, adresse: x.adresse || adresseClient(cl) }))} /></div>
        <Champ label="Adresse" className="sm:col-span-2"><Saisie valeur={c.adresse} onValeur={(v) => m("adresse", v)} /></Champ>
        <Champ label="Début"><Saisie type="date" valeur={c.date_debut ?? ""} onValeur={(v) => m("date_debut", v || null)} /></Champ>
        <Champ label="Fin prévue"><Saisie type="date" valeur={c.date_fin ?? ""} onValeur={(v) => m("date_fin", v || null)} /></Champ>
        <Champ label="Budget"><Nombre suffixe="€" valeur={c.budget} onValeur={(v) => m("budget", v)} /></Champ>
        <Champ label="Statut"><Choix valeur={c.statut} onValeur={(v) => m("statut", v as StatutChantier)} options={STATUTS} /></Champ>
        <button className="btn btn-orange sm:col-span-2">Enregistrer le chantier</button>
      </form>
    </Fenetre>
  );
}

const Barre = ({ v }: { v: number }) => <span className="block h-2.5 overflow-hidden rounded-full bg-gris-200" role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} aria-label="Avancement"><span className="block h-full rounded-full bg-orange-500 transition-all" style={{ width: `${v}%` }} /></span>;

export function ListeChantiers() {
  const { db } = usePro();
  const router = useRouter();
  const params = useSearchParams();
  const [filtre, setFiltre] = useState<"tous" | StatutChantier>((params.get("statut") as StatutChantier) ?? "tous");
  const [rech, setRech] = useState("");
  const [nouveau, setNouveau] = useState(false);
  useEffect(() => { if (params.get("nouveau")) setNouveau(true); }, [params]);
  const ordre = { en_cours: 0, a_venir: 1, en_pause: 2, termine: 3 };
  const vus = db.chantiers.filter((c) => (filtre === "tous" || c.statut === filtre) && correspond(rech, c.nom, c.adresse, nomClient(db.clients.find((x) => x.id === c.client_id)))).sort((a, b) => ordre[a.statut] - ordre[b.statut] || (a.date_debut ?? "").localeCompare(b.date_debut ?? ""));
  return (
    <>
      <Tete titre="Chantiers"><button className="btn btn-orange" onClick={() => setNouveau(true)}><Plus className="size-5" aria-hidden />Nouveau chantier</button></Tete>
      <Filtres label="Filtrer par statut" valeur={filtre} onValeur={setFiltre} options={[{ v: "tous", t: "Tous", n: db.chantiers.length }, ...(Object.keys(STATUTS_CHANTIER) as StatutChantier[]).map((s) => ({ v: s, t: STATUTS_CHANTIER[s].label, n: db.chantiers.filter((c) => c.statut === s).length }))]} />
      <div className="my-4 flex"><Recherche valeur={rech} onValeur={setRech} placeholder="Chantier, client ou adresse" /></div>
      {vus.length ? (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {vus.map((c) => { const a = avancement(c); const p = c.photos.findLast((x) => x.phase !== "avant") ?? c.photos[0]; return (
            <li key={c.id}><Lien href={`/pro/chantiers/${c.id}`} className="carte flex h-full overflow-hidden transition hover:border-nuit-900">
              {p && <span className="relative w-24 shrink-0 bg-gris-100 sm:w-32"><Photo seau="prive" src={p.path} alt="" /></span>}
              <span className="flex min-w-0 flex-1 flex-col p-4"><span className="mb-2 flex items-start justify-between gap-3"><strong className="titre text-lg leading-snug">{c.nom}</strong><Etiquette ton={STATUTS_CHANTIER[c.statut].ton}>{STATUTS_CHANTIER[c.statut].label}</Etiquette></span>
                <span className="text-gris-600">{c.adresse}</span><span className="chiffres mb-3 text-gris-600">{dateFr(c.date_debut)} au {dateFr(c.date_fin)}</span>
                <span className="chiffres mt-auto mb-1 flex justify-between text-[15px] font-semibold"><span>{c.taches.length ? `${c.taches.filter((t) => t.fait).length} sur ${c.taches.length} tâches faites` : "Aucune tâche"}</span><span>{a} %</span></span><Barre v={a} /></span>
            </Lien></li>); })}
        </ul>
      ) : <Vide titre={db.chantiers.length ? "Aucun chantier ne correspond" : "Pas encore de chantier"} texte={db.chantiers.length ? undefined : "Créez un chantier pour suivre ses tâches, ses photos et ses dates."} />}
      {nouveau && <FenetreChantier clientId={params.get("client")} onFermer={() => { setNouveau(false); if (params.get("nouveau")) router.replace("/pro/chantiers"); }} onOk={(c) => router.push(`/pro/chantiers/${c.id}`)} />}
    </>
  );
}

const PHASES = [["avant", "Avant"], ["pendant", "Pendant"], ["apres", "Après"]] as const;

export function FicheChantier() {
  const { id } = useParams<{ id: string }>();
  const { db, enregistrer, supprimer, demander, essayer } = usePro();
  const router = useRouter();
  const [edite, setEdite] = useState(false);
  const [tache, setTache] = useState("");
  const [vue, setVue] = useState<PhotoChantier | null>(null);
  const [envoi, setEnvoi] = useState("");
  const c = db.chantiers.find((x) => x.id === id);
  const [notes, setNotes] = useState(c?.notes ?? "");
  useEffect(() => setNotes(c?.notes ?? ""), [c?.notes]);
  if (!c) return <Vide titre="Ce chantier n'existe plus"><Lien href="/pro/chantiers" className="btn btn-nuit">Retour aux chantiers</Lien></Vide>;
  const client = db.clients.find((x) => x.id === c.client_id);
  const a = avancement(c);
  const devis = db.devis.filter((d) => d.chantier_id === id);
  const factures = db.factures.filter((f) => f.chantier_id === id);
  const facture = factures.filter((f) => f.statut === "emise").reduce((s, f) => s + f.total_ttc, 0);
  const maj = (x: Partial<Chantier>, msg?: string) => enregistrer("chantiers", { ...c, ...x }, msg);
  const relier = (genre: "devis" | "factures", v: string) => { const x = genre === "devis" ? db.devis.find((d) => d.id === v) : db.factures.find((d) => d.id === v); if (x) void enregistrer(genre, { ...x, chantier_id: c.id } as never, "Document associé au chantier."); };
  const libres = db.devis.filter((d) => !d.chantier_id && (!c.client_id || d.client_id === c.client_id));
  const facturesLibres = db.factures.filter((d) => !d.chantier_id && (!c.client_id || d.client_id === c.client_id));
  return (
    <>
      <Tete titre={c.nom} retour={["/pro/chantiers", "Tous les chantiers"]} etiquette={<Etiquette ton={STATUTS_CHANTIER[c.statut].ton}>{STATUTS_CHANTIER[c.statut].label}</Etiquette>}>
        <button className="btn btn-clair" onClick={() => setEdite(true)}><Pencil className="size-5" aria-hidden />Modifier</button>
        {c.adresse && <a className="btn btn-nuit" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(c.adresse)}`}><MapPin className="size-5" aria-hidden />Itinéraire</a>}
      </Tete>
      <Bloc className="mb-6">
        <div className="mb-2 flex items-end justify-between"><span className="font-semibold">Avancement</span><span className="titre chiffres text-3xl">{a} %</span></div><Barre v={a} />
        <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div><dt className="text-gris-600">Client</dt><dd className="font-semibold">{client ? <Lien className="underline" href={`/pro/clients/${client.id}`}>{nomClient(client)}</Lien> : "Aucun"}</dd></div>
          <div><dt className="text-gris-600">Dates</dt><dd className="chiffres font-semibold">{dateFr(c.date_debut)} au {dateFr(c.date_fin)}</dd></div>
          <div><dt className="text-gris-600">Budget</dt><dd className="chiffres font-semibold">{euros(c.budget)}</dd></div>
          <div><dt className="text-gris-600">Facturé / encaissé</dt><dd className="chiffres font-semibold">{eurosRond(facture)} / {eurosRond(factures.reduce((s, f) => s + totalPaye(db.paiements, f.id), 0))}</dd></div>
        </dl>
        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Changer le statut">{(Object.keys(STATUTS_CHANTIER) as StatutChantier[]).map((s) => <button key={s} aria-pressed={c.statut === s} className="btn btn-clair btn-petit aria-pressed:border-nuit-900 aria-pressed:bg-nuit-900 aria-pressed:text-white" onClick={() => void maj({ statut: s }, `Chantier : ${STATUTS_CHANTIER[s].label.toLowerCase()}.`)}>{STATUTS_CHANTIER[s].label}</button>)}</div>
      </Bloc>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Bloc titre="Tâches">
          <ul className="space-y-1">
            {c.taches.map((t) => (
              <li key={t.id} className="flex items-center rounded-lg hover:bg-gris-50">
                <label className="flex min-h-12 flex-1 cursor-pointer items-center gap-3 px-2"><input type="checkbox" checked={t.fait} className="size-6 shrink-0 accent-orange-600" onChange={() => void maj({ taches: c.taches.map((x) => (x.id === t.id ? { ...x, fait: !x.fait } : x)) })} /><span className={t.fait ? "text-gris-500 line-through" : ""}>{t.texte}</span></label>
                <button className="grid size-11 place-items-center rounded-lg text-gris-500 hover:text-[#96182a]" aria-label={`Supprimer la tâche ${t.texte}`} onClick={() => void maj({ taches: c.taches.filter((x) => x.id !== t.id) })}><Trash2 className="size-5" /></button>
              </li>
            ))}
          </ul>
          <form className="mt-3 flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (tache.trim() && (await maj({ taches: [...c.taches, { id: crypto.randomUUID(), texte: tache.trim(), fait: false }] }))) setTache(""); }}><Saisie aria-label="Nouvelle tâche" placeholder="Ajouter une tâche" valeur={tache} onValeur={setTache} /><button className="btn btn-nuit btn-petit"><Plus aria-hidden />Ajouter</button></form>
        </Bloc>
        <Bloc titre="Devis et factures" actions={<Lien className="font-semibold underline" href={`/pro/devis/nouveau?chantier=${c.id}${c.client_id ? `&client=${c.client_id}` : ""}`}>Nouveau devis</Lien>}>
          <ul className="divide-y divide-gris-200">
            {devis.map((d) => <li key={d.id}><Lien href={`/pro/devis/${d.id}`} className="flex flex-wrap items-center justify-between gap-2 py-3 hover:text-orange-700"><span><strong>Devis {d.numero}</strong><span className="chiffres ml-2 text-gris-600">{euros(d.total_ttc)}</span></span><Etiquette ton={STATUTS_DEVIS[statutDevis(d)].ton}>{STATUTS_DEVIS[statutDevis(d)].label}</Etiquette></Lien></li>)}
            {factures.map((f) => { const e = etatFacture(f, db.paiements); return <li key={f.id}><Lien href={`/pro/factures/${f.id}`} className="flex flex-wrap items-center justify-between gap-2 py-3 hover:text-orange-700"><span><strong>{f.numero ? `Facture ${f.numero}` : "Facture en brouillon"}</strong><span className="chiffres ml-2 text-gris-600">{euros(f.total_ttc)}</span></span><Etiquette ton={ETATS_FACTURE[e].ton}>{ETATS_FACTURE[e].label}</Etiquette></Lien></li>; })}
          </ul>
          {!devis.length && !factures.length && <p className="text-gris-600">Aucun devis ni facture pour ce chantier.</p>}
          {libres.length > 0 && <Champ label="Associer un devis existant" className="mt-4"><Choix valeur="" onValeur={(v) => relier("devis", v)} options={[["", "Choisir un devis"], ...libres.map((d) => [d.id, `${d.numero} – ${d.objet}`] as const)]} /></Champ>}
          {facturesLibres.length > 0 && <Champ label="Associer une facture existante" className="mt-4"><Choix valeur="" onValeur={(v) => relier("factures", v)} options={[["", "Choisir une facture"], ...facturesLibres.map((d) => [d.id, `${d.numero ?? "Brouillon"} – ${d.objet}`] as const)]} /></Champ>}
        </Bloc>
        <Bloc titre="Photos" className="xl:col-span-2">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {PHASES.map(([phase, nom]) => (
              <div key={phase}><h3 className="mb-3 text-lg">{nom} les travaux</h3>
                <ZoneDepot accept=".jpg,.jpeg,.png,.webp" titre="Ajouter des photos" aide="Depuis l'appareil photo ou la galerie" occupe={envoi === phase} onFichiers={async (fs) => {
                  setEnvoi(phase);
                  const ok: PhotoChantier[] = [];
                  for (const f of fs) { const j = await essayer(() => magasin.televerser("prive", "chantiers", f)); if (j) ok.push({ id: crypto.randomUUID(), path: j.path, phase, nom: j.nom }); }
                  if (ok.length) await maj({ photos: [...c.photos, ...ok] }, "Photos ajoutées.");
                  setEnvoi("");
                }} />
                <ul className="mt-3 grid grid-cols-3 gap-2">{c.photos.filter((p) => p.phase === phase).map((p) => <li key={p.id}><button className="relative block aspect-square w-full overflow-hidden rounded-lg bg-gris-100" aria-label={`Voir la photo ${p.nom}`} onClick={() => setVue(p)}><Photo seau="prive" src={p.path} alt="" /></button></li>)}</ul>
              </div>
            ))}
          </div>
        </Bloc>
        <Bloc titre="Notes"><Texte aria-label="Notes du chantier" rows={6} valeur={notes} onValeur={setNotes} /><BarreEnregistrer modifie={notes !== c.notes} onEnregistrer={() => void maj({ notes }, "Notes enregistrées.")} /></Bloc>
        <Bloc titre="Documents"><GestionDocuments documents={db.documents.filter((d) => d.chantier_id === id)} chantierId={id} clientId={c.client_id} /></Bloc>
      </div>
      <button className="btn mt-6 text-[#96182a] hover:bg-[#fde4e6]" onClick={async () => { if (await demander({ titre: "Supprimer ce chantier ?", texte: "Ses tâches et ses photos seront perdues. Les devis, factures et documents sont conservés.", oui: "Supprimer", danger: true }) && await supprimer("chantiers", c.id, "Chantier supprimé.")) { for (const p of c.photos) await magasin.effacerFichier("prive", p.path).catch(() => undefined); router.push("/pro/chantiers"); } }}><Trash2 className="size-5" aria-hidden />Supprimer le chantier</button>
      {edite && <FenetreChantier initial={c} onFermer={() => setEdite(false)} />}
      {vue && (
        <Fenetre titre={vue.nom} onFermer={() => setVue(null)}>
          <div className="relative h-[60dvh]"><Photo seau="prive" src={vue.path} alt={vue.nom} className="object-contain" /></div>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-3"><Champ label="Moment"><Choix valeur={vue.phase} onValeur={(v) => { const n = { ...vue, phase: v as PhotoChantier["phase"] }; setVue(n); void maj({ photos: c.photos.map((p) => (p.id === n.id ? n : p)) }, "Photo classée."); }} options={PHASES} /></Champ>
            <button className="btn btn-rouge" onClick={async () => { if (!(await demander({ titre: "Supprimer cette photo ?", oui: "Supprimer", danger: true }))) return; if (await maj({ photos: c.photos.filter((p) => p.id !== vue.id) }, "Photo supprimée.")) { await magasin.effacerFichier("prive", vue.path).catch(() => undefined); setVue(null); } }}><Trash2 className="size-5" aria-hidden />Supprimer</button></div>
        </Fenetre>
      )}
    </>
  );
}
